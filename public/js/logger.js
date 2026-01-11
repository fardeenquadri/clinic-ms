import { rtdb } from "./firebase.js";
import { ref, push, set, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

export async function logAction({ actorUid, action, entityType, entityId, meta = {} }) {
  try {
    const logRef = push(ref(rtdb, "logs"));
    await set(logRef, {
      actorUid,
      action,
      entityType,
      entityId: entityId || null,
      meta,
      timestamp: serverTimestamp()
    });
  } catch (e) {
    console.warn("Log failed:", e);
  }
}
