import {initializeApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getAuth,signInWithEmailAndPassword,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {getFirestore,collection,getDocs,doc,getDoc,updateDoc,query,orderBy,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {firebaseConfig} from "./firebase-config.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=id=>document.getElementById(id);
$("login").onclick=async()=>{try{await signInWithEmailAndPassword(auth,$("email").value,$("password").value);$("authMsg").textContent="";}catch(e){$("authMsg").textContent="Login failed. Email/password ও Firebase Auth যাচাই করুন।";}};
$("logout").onclick=()=>signOut(auth);$("refresh").onclick=load;
onAuthStateChanged(auth,async user=>{
 if(!user){$("authBox").hidden=false;$("dashboard").hidden=true;$("logout").hidden=true;return;}
 const a=await getDoc(doc(db,"admins",user.uid));
 if(!a.exists()||a.data().active!==true||a.data().role!=="admin"){await signOut(auth);$("authMsg").textContent="এই অ্যাকাউন্ট Admin হিসেবে অনুমোদিত নয়।";return;}
 $("authBox").hidden=true;$("dashboard").hidden=false;$("logout").hidden=false;load();
});
async function load(){
 const snap=await getDocs(query(collection(db,"orders"),orderBy("createdAt","desc")));
 $("orders").innerHTML="";
 if(snap.empty){$("orders").innerHTML="<p>এখনো কোনো অর্ডার নেই।</p>";return;}
 snap.forEach(d=>{const o=d.data(),el=document.createElement("article");el.className="pack";
 const title=document.createElement("h3");title.textContent=o.packageName+" · "+o.status;
 const details=document.createElement("p");details.textContent=`Order: ${d.id}\nUID: ${o.playerUid}\nCountry: ${o.country}\nPrice: ${o.price} ${o.currency}\nPayment: ${o.paymentMethod}\nTxn: ${o.transactionRef}\nContact: ${o.customerContact}`;
 details.style.whiteSpace="pre-line";
 const select=document.createElement("select");["pending","paid","processing","completed","rejected"].forEach(s=>{const op=document.createElement("option");op.value=s;op.textContent=s;select.append(op)});select.value=o.status;
 const note=document.createElement("input");note.placeholder="Admin note / fulfillment reference";note.maxLength=300;
 const save=document.createElement("button");save.className="btn";save.textContent="Save status";
 save.onclick=async()=>{if(select.value==="completed"&&!note.value.trim()){alert("Completed করার আগে fulfillment note/reference দিন।");return;}await updateDoc(doc(db,"orders",d.id),{status:select.value,adminNote:note.value.trim(),updatedAt:serverTimestamp()});save.textContent="Saved";};
 el.append(title,details,select,note,save);$("orders").append(el);
 });
}
