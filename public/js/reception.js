import { auth, rtdb } from "./firebase.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  ref, set, get, update, push, query, orderByChild, startAt, limitToLast,
  runTransaction, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { logAction } from "./logger.js";

function $(id) { return document.getElementById(id); }

let currentPatientId = null;

function todayKey() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function startOfTodayMs() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function addItemRow(prefill = {}) {
  const wrap = document.createElement("div");
  wrap.className = "card grid2";
  wrap.innerHTML = `
    <div>
      <label>Item name</label>
      <input class="iname" value="${prefill.name || ""}" required />
    </div>
    <div>
      <label>Qty</label>
      <input class="iqty" type="number" min="1" value="${prefill.qty || 1}" required />
    </div>
    <div>
      <label>Unit price</label>
      <input class="iprice" type="number" min="0" value="${prefill.unitPrice || 0}" required />
    </div>
    <div style="display:flex; align-items:end;">
      <button type="button" class="removeBtn">Remove</button>
    </div>
  `;
  wrap.querySelector(".removeBtn").onclick = () => wrap.remove();
  $("items").appendChild(wrap);
}

async function getUserRole(uid) {
  const snap = await get(ref(rtdb, `users/${uid}`));
  return snap.exists() ? snap.val().role : null;
}

async function ensureReceptionist(uid) {
  const role = await getUserRole(uid);
  if (role !== "receptionist") throw new Error("Access denied (not receptionist).");
}

async function loadTodayVisits() {
  const box = $("todayVisits");
  box.textContent = "Loading...";

  const q = query(
    ref(rtdb, "visits"),
    orderByChild("createdAt"),
    startAt(startOfTodayMs()),
    limitToLast(25)
  );

  const snap = await get(q);
  box.innerHTML = "";

  if (!snap.exists()) {
    box.textContent = "No visits today.";
    return;
  }

  // RTDB returns object map -> convert to array and sort newest first
  const data = snap.val();
  const arr = Object.entries(data).map(([id, v]) => ({ id, ...v }));
  arr.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  for (const v of arr) {
    const el = document.createElement("div");
    el.className = "card";
    el.innerHTML = `
      <div><b>Token:</b> ${v.tokenNo} <span class="small">(${v.status})</span></div>
      <div class="small">Visit ID: ${v.id}</div>
      <div class="small">Patient ID: ${v.patientId}</div>
    `;
    box.appendChild(el);
  }
}

// UI init
$("addItemBtn")?.addEventListener("click", () => addItemRow());
if ($("items") && $("items").children.length === 0) addItemRow({ name: "Consultation", qty: 1, unitPrice: 200 });

// LOGOUT (make sure your button is type="button")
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

// Save patient
$("patientForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  $("tokenMsg").textContent = "";

  const phone = $("phone").value.trim();
  const name = $("pname").value.trim();
  const age = Number($("age").value);
  const address = $("address").value.trim();

  try {
    const uid = auth.currentUser.uid;
    await ensureReceptionist(uid);

    const patientId = phone.replace(/\D/g, "");
    if (!patientId) throw new Error("Phone is required.");
    currentPatientId = patientId;

    const now = Date.now();
    await update(ref(rtdb, `patients/${patientId}`), {
      phone, name, age, address,
      updatedAt: now,
      createdAt: now
    });

    await logAction({ actorUid: uid, action: "UPSERT_PATIENT", entityType: "patient", entityId: patientId });
    $("tokenMsg").textContent = `Patient saved. Patient ID: ${patientId}`;
  } catch (err) {
    $("tokenMsg").textContent = err.message;
  }
});

// Generate token + visit (RTDB transaction)
$("tokenBtn")?.addEventListener("click", async () => {
  try {
    const uid = auth.currentUser.uid;
    await ensureReceptionist(uid);
    if (!currentPatientId) throw new Error("Save/select a patient first.");

    const day = todayKey();
    const counterRef = ref(rtdb, `counters/${day}/lastToken`);

    const tx = await runTransaction(counterRef, (current) => (current || 0) + 1);
    const tokenNo = tx.snapshot.val();

    const visitRef = push(ref(rtdb, "visits"));
    const visitId = visitRef.key;

    await set(visitRef, {
      patientId: currentPatientId,
      tokenNo,
      status: "waiting",
      createdBy: uid,
      createdAt: Date.now(),
      day
    });

    await logAction({
      actorUid: uid,
      action: "CREATE_VISIT_TOKEN",
      entityType: "visit",
      entityId: visitId,
      meta: { tokenNo, patientId: currentPatientId, day }
    });

    $("tokenMsg").textContent = `Token generated: ${tokenNo} | Visit ID: ${visitId}`;
    $("visitId").value = visitId;

    await loadTodayVisits();
  } catch (err) {
    $("tokenMsg").textContent = err.message;
  }
});

// Save bill
$("billForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  $("billMsg").textContent = "";

  try {
    const uid = auth.currentUser.uid;
    await ensureReceptionist(uid);

    const visitId = $("visitId").value.trim();
    if (!visitId) throw new Error("Visit ID is required.");

    const rows = Array.from($("items").querySelectorAll(".card"));
    const items = rows.map((row) => {
      const name = row.querySelector(".iname").value.trim();
      const qty = Number(row.querySelector(".iqty").value);
      const unitPrice = Number(row.querySelector(".iprice").value);
      if (!name || qty <= 0 || unitPrice < 0) throw new Error("Invalid billing item.");
      const lineTotal = qty * unitPrice;
      return { name, qty, unitPrice, lineTotal };
    });

    const subtotal = items.reduce((s, it) => s + it.lineTotal, 0);
    const tax = Number($("tax").value || 0);
    const discount = Number($("discount").value || 0);
    const grandTotal = Math.max(0, subtotal + tax - discount);

    await set(ref(rtdb, `bills/${visitId}`), {
      visitId,
      items,
      subtotal,
      tax,
      discount,
      grandTotal,
      createdBy: uid,
      createdAt: Date.now()
    });

    await logAction({
      actorUid: uid,
      action: "SAVE_BILL",
      entityType: "bill",
      entityId: visitId,
      meta: { subtotal, tax, discount, grandTotal, itemsCount: items.length }
    });

    $("billMsg").textContent = `Bill saved. Grand total: ${grandTotal}`;
  } catch (err) {
    $("billMsg").textContent = err.message;
  }
});

onAuthStateChanged(auth, async (user) => {
  // Give Firebase a moment to restore auth state
  if (!user) {
    setTimeout(() => {
      if (!auth.currentUser) window.location.href = "./login.html";
    }, 800);
    return;
  }

  try {
    await ensureReceptionist(user.uid);
    await loadTodayVisits();
  } catch (e) {
    console.error(e);
    alert("Reception access error: " + e.message);
    // window.location.href = "./login.html"; // enable later after fixing role/rules
  }
});

