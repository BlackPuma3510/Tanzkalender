/*
 * Team-Bereich: „Wer kommt?“
 * ------------------------------------------------------------
 * Alle kommenden eigenen Termine (Salsa Abend, Fiesta Latina, Tanzkurs) mit den anonymen
 * Zahlen „Bin dabei“ und „Interessiert“. Das Team sieht sie immer – Besucher erst ab der
 * Mindestzahl (einstellbar in assets/teilnahme.js).
 *
 * Termine und Zahlen werden live beobachtet: Tippt jemand auf der Seite oder trägt ein
 * Teammitglied einen Termin ein, ändert sich die Übersicht von selbst.
 * Beobachtet wird erst, wenn der Reiter „Wer kommt?“ zum ersten Mal geöffnet wird.
 */
import { app } from "./firebase.js?v=4";
import { ausFirestore } from "./daten.js?v=4";
import { beobachteZahlen, mindestzahl } from "./teilnahme.js?v=3";
import { getFirestore, collection, onSnapshot } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const db = getFirestore(app);

const EIGENE_ARTEN = { salsa: "Salsa Abend", fiesta: "Fiesta Latina", kurs: "Tanzkurs" };
const ERSTE = 8; // so viele Termine stehen sofort da – der Rest auf Knopfdruck

const TAGE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const MONATE = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
const pad = (n) => String(n).padStart(2, "0");
const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const heuteISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- Zustand ----------
let bereich = null;        // <section id="wer-kommt">
let neuerTermin = null;    // Rückruf: zum Formular wechseln
let stoppTermine = null;   // beendet das Beobachten der Termine
let stoppZahlen = null;    // beendet das Beobachten der Zahlen
let zahlenFuer = "";       // für welche Termine die Zahlen gerade beobachtet werden
let alleTermine = null;    // eigene Termine aus Firestore (null = lädt noch)
let zahlen = new Map();    // Termin-ID → { interessiert, dabei }
let zahlenDa = false;      // Zahlen sind mindestens einmal angekommen
const angezeigt = new Map(); // was gerade zu sehen ist – damit Änderungen hochzählen können
let alleZeigen = false;
let fehler = null;         // { text, nochmal } oder null
let uhr = null;            // alle 60 s: „heute“, „läuft gerade“ usw. aktualisieren

const $ = (sel) => bereich.querySelector(sel);

// ---------- Von außen (admin.js) ----------
export function einrichten(el, opts = {}) {
  bereich = el;
  neuerTermin = opts.neuerTermin || null;
  $("#wk-mehr").addEventListener("click", () => { alleZeigen = !alleZeigen; rendern(); });
  $("#wk-neu").addEventListener("click", () => { if (neuerTermin) neuerTermin(); });
  $("#wk-meldung").addEventListener("click", (ev) => { if (ev.target.closest("[data-wk-nochmal]")) { stoppen(); zeigen(); } });
  window.addEventListener("online", rendern);
  window.addEventListener("offline", rendern);
  infoText();
}

// Reiter geöffnet: beim ersten Mal mit dem Beobachten anfangen
export function zeigen() {
  if (!bereich) return;
  if (!stoppTermine) {
    fehler = null;
    stoppTermine = onSnapshot(collection(db, "termine"), (snap) => {
      alleTermine = snap.docs.map((d) => ausFirestore(d.id, d.data()))
        .filter((t) => EIGENE_ARTEN[t.art] && /^\d{4}-\d{2}-\d{2}$/.test(t.datum || ""))
        .sort((a, b) => (a.datum + (a.beginn || "")).localeCompare(b.datum + (b.beginn || "")));
      aktualisieren();
    }, (e) => zeigeFehler(e, "termine"));
  }
  if (!uhr) uhr = setInterval(aktualisieren, 60000);
  rendern();
}

// Abmelden: nichts mehr beobachten, alles vergessen
export function stoppen() {
  if (stoppTermine) stoppTermine();
  if (stoppZahlen) stoppZahlen();
  if (uhr) clearInterval(uhr);
  stoppTermine = stoppZahlen = uhr = null;
  zahlenFuer = "";
  alleTermine = null;
  zahlen = new Map();
  zahlenDa = false;
  angezeigt.clear();
  alleZeigen = false;
  fehler = null;
  if (bereich) $("#wk-liste").innerHTML = "";
}

// ---------- Daten ----------
const kommende = () => (alleTermine || []).filter((t) => t.datum >= heuteISO());

// Wechselt die Liste der kommenden Termine (neuer Termin, Mitternacht …),
// werden die Zahlen für die neue Liste beobachtet.
function aktualisieren() {
  const ids = kommende().map((t) => t.id);
  const schluessel = ids.join(",");
  if (alleTermine && schluessel !== zahlenFuer) {
    zahlenFuer = schluessel;
    if (stoppZahlen) stoppZahlen();
    stoppZahlen = beobachteZahlen(ids, (neu) => {
      zahlen = neu;
      zahlenDa = true;
      if (fehler && fehler.quelle === "teilnahme") fehler = null;
      rendern();
    }, (e) => zeigeFehler(e, "teilnahme"));
  }
  rendern();
}

function zeigeFehler(e, quelle) {
  console.error(e);
  const keineRechte = e && e.code === "permission-denied";
  fehler = {
    quelle,
    text: keineRechte && quelle === "teilnahme"
      ? "Die Zahlen dürfen noch nicht gelesen werden. Sind die neuen Sicherheitsregeln aus firestore.rules in der Firebase-Konsole veröffentlicht?"
      : keineRechte
        ? "Keine Berechtigung – sind die Sicherheitsregeln in Firebase eingetragen?"
        : "Die Verbindung zur Datenbank ist unterbrochen."
  };
  // Nach einem Fehler meldet Firestore nichts mehr – „Nochmal versuchen“ startet neu
  if (quelle === "termine") { stoppTermine = null; } else { stoppZahlen = null; zahlenFuer = ""; }
  rendern();
}

// ---------- Anzeige ----------
function infoText() {
  const werte = [...new Set(Object.keys(EIGENE_ARTEN).map(mindestzahl))];
  $("#wk-info").textContent = "Anonyme Klicks auf „Bin dabei“ und „Interessiert“. Ihr seht die Zahlen immer – Besucher "
    + (werte.length === 1 && werte[0] === 1 ? "ab der ersten Rückmeldung."
      : werte.length === 1 ? `ab ${werte[0]} Rückmeldungen („Bin dabei“ oder „Interessiert“).` : "ab der Mindestzahl (je Art verschieden).");
}

function wann(t) {
  const tage = Math.round((parse(t.datum) - parse(heuteISO())) / 86400000);
  if (tage === 0) {
    const [h, m] = (t.beginn || "00:00").split(":").map(Number);
    const beginn = parse(t.datum); beginn.setHours(h || 0, m || 0, 0, 0);
    return new Date() >= beginn ? { text: "läuft gerade", klasse: "laeuft" } : { text: "heute", klasse: "bald" };
  }
  if (tage === 1) return { text: "morgen", klasse: "bald" };
  return { text: `in ${tage} Tagen`, klasse: "" };
}

function zahlenHtml(z, geaendert) {
  if (!z.dabei && !z.interessiert) return '<span class="wk-keine">Noch keine Rückmeldungen</span>';
  const n = (wert, feld) => `<strong class="wk-n${geaendert.includes(feld) ? " wk-neu" : ""}">${wert}</strong>`;
  return `<span class="wk-dabei"><span class="tn-gruppe" aria-hidden="true"><i></i><i></i><i></i></span>`
    + `<span>${n(z.dabei, "dabei")} dabei</span></span>`
    + `<span class="wk-int"><svg class="wk-stern" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.8l2.4 5 5.5.7-4 3.8 1 5.4L12 16.1l-4.9 2.6 1-5.4-4-3.8 5.5-.7z"/></svg>`
    + `<span>${n(z.interessiert, "interessiert")} interessiert</span></span>`;
}

// Was Besucher auf der Seite sehen – damit das Team weiß, ob die Zahl schon öffentlich ist
function sichtText(t, z, begonnen) {
  // Gleiche Regel wie auf der Seite (assets/teilnahme-knoepfe.js): ab der Mindestzahl
  // „Bin dabei“ ODER „Interessiert“; nach Beginn zählt nur noch „Bin dabei“.
  const m = mindestzahl(t.art);
  const sichtbar = begonnen ? z.dabei >= m : (z.dabei >= m || z.interessiert >= m);
  if (sichtbar) {
    const teile = begonnen ? [`${z.dabei} waren dabei`]
      : [z.dabei ? `${z.dabei} sind dabei` : "", z.interessiert ? `${z.interessiert} interessiert` : ""].filter(Boolean);
    return { text: `👀 Auf der Seite steht: „${teile.join(" · ")}“`, offen: true };
  }
  if (!z.dabei && !z.interessiert && m === 1) return { text: "🔒 Für Besucher sichtbar ab der ersten Rückmeldung", offen: false };
  const fehlen = m - Math.max(begonnen ? z.dabei : Math.max(z.dabei, z.interessiert), 0);
  return { text: `🔒 Für Besucher noch verborgen – sichtbar ab ${m} Rückmeldungen (${fehlen === 1 ? "noch 1" : `noch ${fehlen}`})`, offen: false };
}

function zeileBauen(id) {
  const li = document.createElement("li");
  li.dataset.id = id;
  li.innerHTML = `
    <div class="event-date"><span class="d"></span><span class="m"></span></div>
    <div class="wk-inhalt">
      <div class="wk-kopf"><span class="badge"></span><span class="wk-wann"></span></div>
      <h4 class="wk-titel"></h4>
      <div class="event-meta"></div>
      <p class="wk-zahlen"></p>
      <div class="wk-balken" aria-hidden="true"><span class="wk-spur"><i class="wk-b-int"></i><i class="wk-b-dabei"></i></span><b class="wk-marke"></b></div>
      <p class="wk-sicht"></p>
    </div>`;
  return li;
}

function zeileFuellen(li, t, massstab, naechster) {
  const z = zahlen.get(t.id) || { interessiert: 0, dabei: 0 };
  const d = parse(t.datum);
  const w = wann(t);
  li.className = `wk-termin type-${t.art}` + (naechster ? " wk-naechster" : "");
  li.querySelector(".d").textContent = d.getDate();
  li.querySelector(".m").textContent = MONATE[d.getMonth()];
  li.querySelector(".badge").textContent = (naechster ? "Als Nächstes · " : "") + EIGENE_ARTEN[t.art];
  const wannEl = li.querySelector(".wk-wann");
  wannEl.textContent = w.text;
  wannEl.className = "wk-wann" + (w.klasse ? " " + w.klasse : "");
  li.querySelector(".wk-titel").textContent = t.titel;
  li.querySelector(".event-meta").textContent = `${TAGE[d.getDay()]} ${pad(d.getDate())}.${pad(d.getMonth() + 1)}. · `
    + (t.ende ? `${t.beginn}–${t.ende} Uhr` : `ab ${t.beginn} Uhr`) + (t.ort ? ` · ${t.ort.split(",")[0]}` : "");

  // Zahlen nur neu schreiben, wenn sie sich geändert haben – dann zählen sie sichtbar hoch
  const alt = angezeigt.get(t.id);
  if (!alt || alt.dabei !== z.dabei || alt.interessiert !== z.interessiert) {
    const geaendert = alt ? ["dabei", "interessiert"].filter((f) => alt[f] !== z[f]) : [];
    li.querySelector(".wk-zahlen").innerHTML = zahlenHtml(z, geaendert);
    angezeigt.set(t.id, { ...z });
    if (geaendert.length) { li.classList.remove("wk-blitz"); void li.offsetWidth; li.classList.add("wk-blitz"); }
  }

  // Balken: kräftig = dabei, hell = interessiert; der Strich zeigt die Mindestzahl
  li.style.setProperty("--wk-d", (z.dabei / massstab).toFixed(4));
  li.style.setProperty("--wk-i", ((z.dabei + z.interessiert) / massstab).toFixed(4));
  li.style.setProperty("--wk-m", Math.min(1, mindestzahl(t.art) / massstab).toFixed(4));
  li.querySelector(".wk-marke").title = `Ab ${mindestzahl(t.art)} Rückmeldung(en) sehen Besucher die Zahlen`;

  const sicht = sichtText(t, z, w.klasse === "laeuft");
  const sichtEl = li.querySelector(".wk-sicht");
  sichtEl.textContent = sicht.text;
  sichtEl.classList.toggle("wk-oeffentlich", sicht.offen);
  // Noch gar keine Rückmeldung: Balken und Hinweis weglassen, damit die Liste ruhig bleibt
  li.classList.toggle("wk-still", !z.dabei && !z.interessiert);
}

function skelett() {
  const liste = $("#wk-liste");
  if (liste.querySelector(".wk-skelett")) return;
  liste.innerHTML = [1, 2, 3].map(() =>
    '<li class="wk-skelett" aria-hidden="true"><span></span><span><b></b><b></b><b></b></span></li>').join("");
}

function liveAnzeige(zustand) {
  const live = $("#wk-live");
  live.dataset.zustand = zustand;
  live.querySelector("span").textContent =
    { live: "Live", verbinde: "Verbinde …", offline: "Offline", fehler: "Unterbrochen" }[zustand];
  live.title = {
    live: "Neue Klicks erscheinen sofort.",
    verbinde: "Die Zahlen werden geladen.",
    offline: "Keine Internetverbindung – die Zahlen sind vielleicht nicht aktuell.",
    fehler: "Die Zahlen werden gerade nicht aktualisiert."
  }[zustand];
}

function rendern() {
  if (!bereich) return;
  const liste = $("#wk-liste");
  const mehr = $("#wk-mehr");
  const leer = $("#wk-leer");
  const meldung = $("#wk-meldung");

  meldung.hidden = !fehler;
  meldung.innerHTML = fehler
    ? `⚠️ ${esc(fehler.text)} <button type="button" class="link" data-wk-nochmal>Nochmal versuchen</button>` : "";

  const alle = kommende();
  const laedt = alleTermine === null || (alle.length > 0 && !zahlenDa);
  liveAnzeige(fehler ? "fehler" : laedt ? "verbinde" : navigator.onLine === false ? "offline" : "live");

  if (laedt) {
    leer.hidden = true; mehr.hidden = true;
    if (fehler) liste.innerHTML = ""; else skelett();
    return;
  }

  leer.hidden = alle.length > 0;
  mehr.hidden = alle.length <= ERSTE;
  mehr.textContent = alleZeigen ? "Weniger zeigen" : `Alle ${alle.length} Termine zeigen`;
  mehr.setAttribute("aria-expanded", String(alleZeigen));

  // Ein Maßstab für alle Balken, damit man Termine vergleichen kann.
  // Die Mindestzahl liegt bei höchstens 2/3 der Breite, damit der Strich gut zu sehen ist.
  const groesste = Math.max(0, ...alle.map((t) => { const z = zahlen.get(t.id); return z ? z.dabei + z.interessiert : 0; }));
  const massstab = Math.max(groesste, ...alle.map((t) => Math.ceil(mindestzahl(t.art) * 1.5)), 6);

  const sichtbar = alleZeigen ? alle : alle.slice(0, ERSTE);
  const vorhanden = new Map([...liste.querySelectorAll("li[data-id]")].map((li) => [li.dataset.id, li]));
  liste.querySelectorAll(".wk-skelett").forEach((li) => li.remove());
  const zeilen = sichtbar.map((t, i) => {
    const li = vorhanden.get(t.id) || zeileBauen(t.id);
    vorhanden.delete(t.id);
    zeileFuellen(li, t, massstab, i === 0);
    return li;
  });
  vorhanden.forEach((li, id) => { li.remove(); angezeigt.delete(id); });
  // Reihenfolge nur anfassen, wenn nötig – sonst würden Animationen neu starten
  const reihenfolge = [...liste.children].map((li) => li.dataset.id).join(",");
  if (reihenfolge !== sichtbar.map((t) => t.id).join(",")) zeilen.forEach((li) => liste.appendChild(li));
}
