// Lädt die Termine für den öffentlichen Kalender aus Firestore.
import { app } from "./firebase.js?v=4";
import { getFirestore, collection, getDocs } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const db = getFirestore(app);

// Firestore kann keine verschachtelten Listen speichern, daher ist der Ablauf
// dort als [{ zeit, was }] abgelegt – die Seite arbeitet mit [zeit, was].
export function ausFirestore(id, d) {
  return {
    ...d,
    id,
    ablauf: Array.isArray(d.ablauf) ? d.ablauf.map((p) => [p.zeit || "", p.was || ""]) : undefined
  };
}

export async function ladeTermine() {
  const snap = await getDocs(collection(db, "termine"));
  return snap.docs.map((doc) => ausFirestore(doc.id, doc.data()));
}
