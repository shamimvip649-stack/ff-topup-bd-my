
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getFirestore, collection, addDoc, serverTimestamp,
  getDocs, query, where
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

import {
  getAuth, signInAnonymously
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

const PACKAGES = [
  {id:"p100",name:"100 Diamonds",diamonds:100,BDT:95,MYR:4.5},
  {id:"p210",name:"210 Diamonds",diamonds:210,BDT:190,MYR:9},
  {id:"p520",name:"520 Diamonds",diamonds:520,BDT:465,MYR:22},
  {id:"p1080",name:"1080 Diamonds",diamonds:1080,BDT:930,MYR:44},
  {id:"p2180",name:"2180 Diamonds",diamonds:2180,BDT:1850,MYR:88},
  {id:"p5600",name:"5600 Diamonds",diamonds:5600,BDT:4650,MYR:220}
];

const PAYMENT_DETAILS = {
  BD: `<strong>বাংলাদেশ পেমেন্ট</strong><br><br>
  bKash: +8801931408351<br>
  Nagad: +8801931408351<br>
  Payment Type: Send Money<br><br>
  পেমেন্ট করার পর Transaction ID দিন।`,
  MY: `<strong>Malaysia TNG eWallet</strong><br><br>
  Account Name: MIA MD SHAMIM<br>
  Account Number: 161659099438<br>
  Bank Name: TNG eWallet<br><br>
  পেমেন্ট করার পর Reference দিন।`
};

let country = "BD";
const $ = id => document.getElementById(id);

function price(p) {
  return country === "BD" ? `৳${p.BDT}` : `RM ${p.MYR.toFixed(2)}`;
}

function render() {
  $("packageGrid").innerHTML = PACKAGES.map(p => `
    <article class="pack">
      <div class="diamond">💎</div>
      <h3>${p.name}</h3>
      <p>${p.diamonds.toLocaleString()} Diamonds</p>
      <div class="price">${price(p)}</div>
      <button type="button" data-pick="${p.id}">এই প্যাকেজ নিন</button>
    </article>
  `).join("");

  $("package").innerHTML = PACKAGES.map(p => `
    <option value="${p.id}">${p.name} — ${price(p)}</option>
  `).join("");

  $("method").innerHTML = (
    country === "BD" ? ["bKash","Nagad"] : ["TNG eWallet"]
  ).map(x => `<option value="${x}">${x}</option>`).join("");

  $("paymentInfo").innerHTML = PAYMENT_DETAILS[country];
  $("country").value = country;

  document.querySelectorAll(".switch button").forEach(b => {
    b.classList.toggle("active",
      b.id === (country === "BD" ? "bdBtn" : "myBtn"));
  });
}

$("bdBtn").onclick = () => { country = "BD"; render(); };
$("myBtn").onclick = () => { country = "MY"; render(); };
$("country").onchange = e => { country = e.target.value; render(); };

$("packageGrid").addEventListener("click", e => {
  const button = e.target.closest("[data-pick]");
  if (!button) return;
  $("package").value = button.dataset.pick;
  $("order").scrollIntoView({behavior:"smooth"});
});

// Automatic Banner Slider
async function loadBanners() {
  const slider = document.querySelector(".promo-slider");
  if (!slider) return;

  const link = slider.querySelector("a");
  const img = slider.querySelector("img");
  if (!link || !img) return;

  const fallbackImage = img.src;
  let banners = [];
  let current = 0;

  try {
    const q = query(
      collection(db, "banners"),
      where("active", "==", true)
    );
    const snap = await getDocs(q);

    banners = snap.docs.map(d => d.data())
      .filter(b => typeof b.imageUrl === "string" &&
        b.imageUrl.startsWith("https://"));
  } catch (error) {
    console.error("Banner load error:", error);
  }

  function showBanner(index) {
    if (!banners.length) {
      img.src = fallbackImage;
      img.alt = "FF TopUp Diamond Promotion";
      link.href = "#packages";
      return;
    }

    const banner = banners[index];
    img.src = banner.imageUrl;
    img.alt = banner.name || "Diamond Promotion";

    const destination = banner.linkUrl || "#packages";
    link.href = /^(https:\/\/|#)/i.test(destination)
      ? destination : "#packages";
  }

  if (banners.length) {
    showBanner(0);
    if (banners.length > 1) {
      setInterval(() => {
        current = (current + 1) % banners.length;
        showBanner(current);
      }, 5000);
    }
  } else {
    showBanner(0);
  }
}

// Submit Order
$("orderForm").addEventListener("submit", async e => {
  e.preventDefault();

  const p = PACKAGES.find(x => x.id === $("package").value);
  if (!p) return;

  const uid = $("uid").value.trim();
  const trx = $("trx").value.trim();
  const contact = $("contact").value.trim();
  const msg = $("formMsg");

  if (uid.length < 5 || uid.length > 24) {
    msg.textContent = "সঠিক Free Fire Player UID দিন।";
    return;
  }

  if (!trx || !contact) {
    msg.textContent = "সব তথ্য পূরণ করুন।";
    return;
  }

  msg.textContent = "অর্ডার জমা হচ্ছে...";

  try {
    let user = auth.currentUser;
    if (!user) {
      const credential = await signInAnonymously(auth);
      user = credential.user;
    }

    const data = {
      uid: user.uid,
      playerUid: uid,
      packageId: p.id,
      packageName: p.name,
      diamonds: p.diamonds,
      price: country === "BD" ? p.BDT : p.MYR,
      currency: country === "BD" ? "BDT" : "MYR",
      country,
      paymentMethod: $("method").value,
      transactionRef: trx,
      customerContact: contact,
      status: "pending",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    const ref = await addDoc(collection(db, "orders"), data);
    msg.textContent =
      `অর্ডার সফল হয়েছে! Order ID: ${ref.id}। Admin পেমেন্ট যাচাই করবেন।`;

    $("orderForm").reset();
    country = "BD";
    render();

  } catch (err) {
    console.error("Order error:", err);
    msg.textContent =
      "অর্ডার জমা হয়নি। Firebase Authentication ও Firestore Rules পরীক্ষা করুন।";
  }
});

$("year").textContent = new Date().getFullYear();

render();
loadBanners();
