
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getAuth,signInWithEmailAndPassword,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {getFirestore,collection,getDocs,doc,getDoc,updateDoc,query,orderBy,serverTimestamp,addDoc,deleteDoc} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {firebaseConfig} from "./firebase-config.js";

const app=initializeApp(firebaseConfig);
const auth=getAuth(app);
const db=getFirestore(app);
const $=id=>document.getElementById(id);
let editingBannerId=null;

$("login").onclick=async()=>{
 try{await signInWithEmailAndPassword(auth,$("email").value,$("password").value);$("authMsg").textContent="";}
 catch(e){$("authMsg").textContent="Login failed. Email/password ও Firebase Auth যাচাই করুন।";}
};
$("logout").onclick=()=>signOut(auth);
$("refresh").onclick=load;
$("bannerCancel").onclick=resetBannerForm;

onAuthStateChanged(auth,async user=>{
 if(!user){$("authBox").hidden=false;$("dashboard").hidden=true;$("logout").hidden=true;return;}
 try{
  const a=await getDoc(doc(db,"admins",user.uid));
  if(!a.exists()||a.data().active!==true||a.data().role!=="admin"){
   await signOut(auth);$("authMsg").textContent="এই অ্যাকাউন্ট Admin হিসেবে অনুমোদিত নয়।";return;
  }
  $("authBox").hidden=true;$("dashboard").hidden=false;$("logout").hidden=false;
  load();loadBanners();
 }catch(e){$("authMsg").textContent="Admin যাচাই করা যায়নি। Firestore Rules পরীক্ষা করুন।";}
});

async function load(){
 try{
  const snap=await getDocs(query(collection(db,"orders"),orderBy("createdAt","desc")));
  $("orders").innerHTML="";
  if(snap.empty){$("orders").innerHTML="<p>এখনো কোনো অর্ডার নেই।</p>";return;}
  snap.forEach(d=>{
   const o=d.data(),el=document.createElement("article");el.className="pack";
   const title=document.createElement("h3");title.textContent=o.packageName+" · "+o.status;
   const details=document.createElement("p");
   details.textContent="Order: "+d.id+"\nUID: "+o.playerUid+"\nCountry: "+o.country+"\nPrice: "+o.price+" "+o.currency+"\nPayment: "+o.paymentMethod+"\nTxn: "+o.transactionRef+"\nContact: "+o.customerContact;
   details.style.whiteSpace="pre-line";
   const select=document.createElement("select");
   ["pending","paid","processing","completed","rejected"].forEach(s=>{const op=document.createElement("option");op.value=s;op.textContent=s;select.append(op)});
   select.value=o.status;
   const note=document.createElement("input");note.placeholder="Admin note / fulfillment reference";note.maxLength=300;
   const save=document.createElement("button");save.className="btn";save.textContent="Save status";
   save.onclick=async()=>{
    if(select.value==="completed"&&!note.value.trim()){alert("Completed করার আগে fulfillment note/reference দিন।");return;}
    try{await updateDoc(doc(db,"orders",d.id),{status:select.value,adminNote:note.value.trim(),updatedAt:serverTimestamp()});save.textContent="Saved";}
    catch(e){alert("Order update হয়নি। Firestore Rules পরীক্ষা করুন।");}
   };
   el.append(title,details,select,note,save);$("orders").append(el);
  });
 }catch(e){$("orders").textContent="অর্ডার লোড হয়নি। Firestore Rules পরীক্ষা করুন।";}
}

async function loadBanners(){
 const host=$("banners");host.textContent="ব্যানার লোড হচ্ছে...";
 try{
  const snap=await getDocs(collection(db,"banners"));
  host.innerHTML="";
  if(snap.empty){host.textContent="এখনো কোনো ব্যানার যোগ করা হয়নি।";return;}
  snap.forEach(d=>{
   const b=d.data(),card=document.createElement("article");card.className="banner-item";
   const img=document.createElement("img");img.src=b.imageUrl||"";img.alt=b.name||"Banner";
   img.onerror=()=>{img.alt="ছবি লোড হয়নি";};
   const body=document.createElement("div"),name=document.createElement("strong"),status=document.createElement("p"),actions=document.createElement("div");
   name.textContent=b.name||"নামহীন ব্যানার";status.textContent=b.active?"চালু":"বন্ধ";actions.className="banner-actions";
   const edit=document.createElement("button");edit.type="button";edit.textContent="Edit";
   edit.onclick=()=>{
    editingBannerId=d.id;
    $("bannerName").value=b.name||"";
    $("bannerImage").value=b.imageUrl||"";
    $("bannerLink").value=b.linkUrl||"";
    $("bannerActive").checked=b.active!==false;
    $("bannerSave").textContent="Save Changes";
    $("bannerCancel").hidden=false;
    $("bannerMsg").textContent="এখন তথ্য পরিবর্তন করে Save Changes চাপুন।";
    $("bannerForm").scrollIntoView({behavior:"smooth"});
   };
   const del=document.createElement("button");del.type="button";del.textContent="Delete";
   del.onclick=async()=>{
    if(!confirm("এই ব্যানারটি মুছে ফেলবেন?"))return;
    try{await deleteDoc(doc(db,"banners",d.id));loadBanners();}
    catch(e){alert("Delete হয়নি। Firestore Rules পরীক্ষা করুন।");}
   };
   actions.append(edit,del);body.append(name,status,actions);card.append(img,body);host.append(card);
  });
 }catch(e){host.textContent="ব্যানার লোড হয়নি। Firestore Rules-এ banners read অনুমতি পরীক্ষা করুন।";}
}

$("bannerForm").addEventListener("submit",async e=>{
 e.preventDefault();
 const name=$("bannerName").value.trim();
 const imageUrl=$("bannerImage").value.trim();
 const linkUrl=$("bannerLink").value.trim();
 const active=$("bannerActive").checked;
 if(!/^https:\/\/.+/i.test(imageUrl)){
  $("bannerMsg").textContent="Image URL অবশ্যই https:// দিয়ে শুরু হতে হবে।";return;
 }
 $("bannerMsg").textContent="সংরক্ষণ হচ্ছে...";
 try{
  const data={name,imageUrl,linkUrl,active,updatedAt:serverTimestamp()};
  if(editingBannerId){await updateDoc(doc(db,"banners",editingBannerId),data);}
  else{data.createdAt=serverTimestamp();data.sortOrder=Date.now();await addDoc(collection(db,"banners"),data);}
  resetBannerForm();$("bannerMsg").textContent="ব্যানার সংরক্ষণ হয়েছে।";loadBanners();
 }catch(err){$("bannerMsg").textContent="সংরক্ষণ হয়নি। Firestore Rules-এ admin-এর banners write অনুমতি লাগবে।";}
});

function resetBannerForm(){
 editingBannerId=null;$("bannerForm").reset();$("bannerActive").checked=true;
 $("bannerSave").textContent="Add Banner";$("bannerCancel").hidden=true;
}
