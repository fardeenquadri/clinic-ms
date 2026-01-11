import { auth, rtdb } from "./firebase.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  setPersistence,
  browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { ref, set, get } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

function $(id) { return document.getElementById(id); }

async function routeByRole(uid) {
  const snap = await get(ref(rtdb, `users/${uid}`));
  const role = snap.exists() ? snap.val().role : null;

  if (role === "doctor") window.location.href = "./doctor.html";
  else if (role === "receptionist") window.location.href = "./reception.html";
  else throw new Error("Role missing in RTDB users/" + uid);
}

// SIGNUP
$("signupForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  $("msg").textContent = "";

  const name = String($("name")?.value ?? "").trim();
  const email = String($("email")?.value ?? "").trim();
  const password = String($("password")?.value ?? "");
  const role = String($("role")?.value ?? "");

  try {
    await setPersistence(auth, browserLocalPersistence); // keep login after navigation [web:220]
    const cred = await createUserWithEmailAndPassword(auth, email, password); // [web:4]
    await set(ref(rtdb, `users/${cred.user.uid}`), { name, email, role, createdAt: Date.now() });
    await routeByRole(cred.user.uid);
  } catch (err) {
    console.error(err);
    $("msg").textContent = err.message;
  }
});

// LOGIN
$("loginForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  $("msg").textContent = "";

  const email = String($("email")?.value ?? "").trim();
  const password = String($("password")?.value ?? "");

  try {
    await setPersistence(auth, browserLocalPersistence); // keep login after navigation [web:220]
    const cred = await signInWithEmailAndPassword(auth, email, password); // [web:4]
    await routeByRole(cred.user.uid);
  } catch (err) {
    console.error(err);
    $("msg").textContent = err.message;
  }
});

// LOGOUT
$("logoutBtn")?.addEventListener("click", async () => {
  try {
    await signOut(auth);
    window.location.href = "./login.html";
  } catch (e) {
    console.error(e);
    alert(e.message);
  }
});
