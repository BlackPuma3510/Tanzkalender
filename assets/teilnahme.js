// „Interessiert“ und „Bin dabei“ – anonyme Zählung pro Termin.
// ------------------------------------------------------------
// - Firestore-Sammlung „teilnahme“: ein Dokument pro Termin (Dokument-ID = Termin-ID)
//   mit genau zwei Zahlen: { interessiert, dabei }. Keine Namen, keine E-Mail-Adressen.
// - Geschrieben wird nur mit increment(+1 / -1); die Sicherheitsregeln (firestore.rules)
//   lassen nichts anderes zu.
// - Im Browser (localStorage „tk-teilnahme“) steht nur, welche Wahl DIESES Gerät pro Termin
//   getroffen hat – damit sie angezeigt und nicht doppelt gezählt wird.
import { app } from "./firebase.js?v=4";
import {
  getFirestore, collection, doc, getDocs, setDoc, increment, query, where, documentId, onSnapshot
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// Ab wie vielen Rückmeldungen („Bin dabei“ oder „Interessiert“) sehen Besucher die Zahlen?
// (Das Team sieht sie immer.) Hier je Art ändern; 1 = sichtbar ab der ersten Person.
export const MINDESTZAHL = { salsa: 1, fiesta: 1, kurs: 1 };
export const mindestzahl = (art) => MINDESTZAHL[art] ?? 1;

const db = getFirestore(app);
const SAMMLUNG = "teilnahme";
const SPEICHER = "tk-teilnahme";
const WAHLEN = ["interessiert", "dabei"];

const zahl = (w) => (typeof w === "number" && w > 0 ? Math.floor(w) : 0);

// Zahlen für mehrere Termine auf einmal laden (Firestore erlaubt max. 30 IDs pro Abfrage).
// Termine ohne Dokument haben einfach noch 0 Stimmen.
export async function ladeZahlen(ids) {
  const liste = [...new Set(ids)].filter(Boolean);
  const ergebnis = new Map(liste.map((id) => [id, { interessiert: 0, dabei: 0 }]));
  const pakete = [];
  for (let i = 0; i < liste.length; i += 30) pakete.push(liste.slice(i, i + 30));
  const antworten = await Promise.all(pakete.map((teil) =>
    getDocs(query(collection(db, SAMMLUNG), where(documentId(), "in", teil)))));
  antworten.forEach((snap) => snap.forEach((d) => {
    const daten = d.data() || {};
    ergebnis.set(d.id, { interessiert: zahl(daten.interessiert), dabei: zahl(daten.dabei) });
  }));
  return ergebnis;
}

// Für den Team-Bereich: Zahlen laufend beobachten. Tippt jemand auf der Seite,
// wird melde(zahlen) sofort mit dem neuen Stand aufgerufen (zahlen: Map Termin-ID → Zahlen).
// Gibt eine Funktion zurück, die das Beobachten beendet.
export function beobachteZahlen(ids, melde, fehler) {
  const liste = [...new Set(ids)].filter(Boolean);
  const ergebnis = new Map(liste.map((id) => [id, { interessiert: 0, dabei: 0 }]));
  const pakete = [];
  for (let i = 0; i < liste.length; i += 30) pakete.push(liste.slice(i, i + 30));
  if (!pakete.length) { melde(new Map()); return () => {}; }
  const angekommen = new Set(); // erst melden, wenn alle Pakete einmal da waren
  const stopps = pakete.map((teil, nr) => onSnapshot(
    query(collection(db, SAMMLUNG), where(documentId(), "in", teil)),
    (snap) => {
      teil.forEach((id) => ergebnis.set(id, { interessiert: 0, dabei: 0 })); // gelöscht = wieder 0
      snap.forEach((d) => {
        const daten = d.data() || {};
        ergebnis.set(d.id, { interessiert: zahl(daten.interessiert), dabei: zahl(daten.dabei) });
      });
      angekommen.add(nr);
      if (angekommen.size === pakete.length) melde(new Map(ergebnis));
    },
    (e) => { if (fehler) fehler(e); }
  ));
  return () => stopps.forEach((stopp) => stopp());
}

// Zähler ändern, z. B. { interessiert: -1, dabei: 1 } beim Wechseln.
// Beide Felder werden immer mitgeschickt (increment(0) ändert nichts), damit beim
// ersten Tipp ein vollständiges Dokument entsteht.
export function speichern(id, aenderung) {
  return setDoc(doc(db, SAMMLUNG, id), {
    interessiert: increment(aenderung.interessiert || 0),
    dabei: increment(aenderung.dabei || 0)
  }, { merge: true });
}

// ---------- Eigene Wahl im Browser ----------
function lesen() {
  try {
    const o = JSON.parse(localStorage.getItem(SPEICHER) || "{}");
    return o && typeof o === "object" && !Array.isArray(o) ? o : {};
  } catch (e) { return {}; }
}

export function wahl(id) {
  const w = lesen()[id];
  return WAHLEN.includes(w) ? w : null;
}

export function merke(id, w) {
  try {
    const o = lesen();
    if (WAHLEN.includes(w)) o[id] = w; else delete o[id];
    if (Object.keys(o).length) localStorage.setItem(SPEICHER, JSON.stringify(o));
    else localStorage.removeItem(SPEICHER);
  } catch (e) { /* z. B. privater Modus: Wahl wird dann nur nicht gemerkt */ }
}
