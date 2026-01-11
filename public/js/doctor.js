import { auth, rtdb } from "./firebase.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  ref, get, set, update, query, orderByChild, equalTo, limitToFirst
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { logAction } from "./logger.js";

function $(id) { return document.getElementById(id); }

let selectedVisitId = null;

async function ensureDoctor(uid) {
  const snap = await get(ref(rtdb, `users/${uid}`));
  if (!snap.exists() || snap.val().role !== "doctor") {
    throw new Error("Access denied (not doctor).");
  }
}

async function loadWaitingVisits() {
  const box = $("visits");
  box.textContent = "Loading...";

  // Query visits where status == "waiting"
  const q = query(
    ref(rtdb, "visits"),
    orderByChild("status"),
    equalTo("waiting"),
    limitToFirst(25)
  );

  const snap = await get(q);
  box.innerHTML = "";

  if (!snap.exists()) {
    box.textContent = "No waiting visits.";
    return;
  }

  // Convert map -> array and sort by createdAt asc (token order)
  const data = snap.val();
  const arr = Object.entries(data).map(([id, v]) => ({ id, ...v }));
  arr.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

  for (const v of arr) {
    const el = document.createElement("div");
    el.className = "card";
    el.innerHTML = `
      <div><b>Token:</b> ${v.tokenNo}</div>
      <div class="small">Visit ID: ${v.id}</div>
      <div class="small">Patient ID: ${v.patientId}</div>
      <button type="button" class="btn-ghost">Select</button>
    `;

    el.querySelector("button").onclick = async () => {
      selectedVisitId = v.id;
      $("selectedVisit").textContent = `Selected Visit: ${selectedVisitId} (Token ${v.tokenNo})`;
      $("msg").textContent = "";

      // mark in_progress
      await update(ref(rtdb, `visits/${selectedVisitId}`), { status: "in_progress" });
    };

    box.appendChild(el);
  }
}

// LOGOUT
$("logoutBtn")?.addEventListener("click", async () => {
  try {
    const uid = auth.currentUser?.uid;
    if (uid) await logAction({ actorUid: uid, action: "LOGOUT", entityType: "user", entityId: uid });
    await signOut(auth);
    window.location.href = "./login.html";
  } catch (e) {
    console.error(e);
    alert(e.message);
  }
});

// SAVE PRESCRIPTION
$("prescForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  $("msg").textContent = "";

  try {
    const uid = auth.currentUser.uid;
    await ensureDoctor(uid);

    if (!selectedVisitId) throw new Error("Select a visit first.");

    const diagnosis = $("diagnosis").value.trim();
    const medicines = $("medicines").value.split(",").map(s => s.trim()).filter(Boolean);
    const notes = $("notes").value.trim();

    await set(ref(rtdb, `prescriptions/${selectedVisitId}`), {
      visitId: selectedVisitId,
      doctorId: uid,
      diagnosis,
      medicines,
      notes,
      createdAt: Date.now()
    });

    await update(ref(rtdb, `visits/${selectedVisitId}`), { status: "done" });

    await logAction({
      actorUid: uid,
      action: "SAVE_PRESCRIPTION",
      entityType: "prescription",
      entityId: selectedVisitId,
      meta: { medicinesCount: medicines.length }
    });

    $("msg").textContent = "Prescription saved and visit marked done.";
    await loadWaitingVisits();
  } catch (err) {
    $("msg").textContent = err.message;
  }
});

onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.href = "./login.html"; return; }

  try {
    await ensureDoctor(user.uid);
    await loadWaitingVisits();
  } catch (e) {
    console.error(e);
    alert("Doctor access error: " + e.message);
    window.location.href = "./login.html";
  }
});
