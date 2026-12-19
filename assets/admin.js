/*
 * Team-Bereich: Termin-Assistent
 * ------------------------------------------------------------
 * Anmeldung über Firebase Authentication (E-Mail + Passwort).
 * Termine werden in Firestore gespeichert und sind sofort online.
 * Wer Termine bearbeiten darf, steht in der Firestore-Sammlung "team"
 * (Dokument-ID = Nutzer-UID, Feld "name").
 */
import { app } from "./firebase.js?v=4";
import { ausFirestore } from "./daten.js?v=4";
import * as werKommt from "./wer-kommt.js?v=1";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  getFirestore, collection, doc, getDoc, getDocs, addDoc, setDoc, writeBatch, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// Ohne diese Zeile zeigt Safari auf dem iPhone beim Antippen keine :active-Zustände
document.addEventListener("touchstart", () => {}, { passive: true });

const auth = getAuth(app);
const db = getFirestore(app);

const ARTEN = {
  salsa:  { name: "Salsa Abend",           beginn: "21:00", standardAblauf: true },
  fiesta: { name: "Fiesta Latina",         beginn: "21:00", standardAblauf: true },
  kurs:   { name: "Tanzkurs",              beginn: "19:00", standardAblauf: false },
  extern: { name: "Externe Veranstaltung", beginn: "20:00", standardAblauf: false }
};

// Standard-Ablaufplan für Salsa Abende und Fiestas
const ABLAUF_STANDARD = [
  ["21:00", "Einlass"],
  ["21:15", "Kostenloser Workshop – ohne Vorkenntnisse"],
  ["22:00–24:00", "Freies Tanzen (Salsa, Bachata, Merengue)"],
  ["ab 24:00", "Zeit für Songwünsche & Latin Party"]
];

const TAGE_KURZ = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

// Tanzkurse: Vorschläge fürs Niveau (diese werden auf der Seite auch übersetzt – EN/ES)
const NIVEAUS = ["Einsteiger", "Mittelstufe", "Fortgeschrittene", "Alle Niveaus"];
const MAX_ABENDE = 60;
const abendeOk = (n) => Number.isInteger(n) && n >= 1 && n <= MAX_ABENDE;

// ---------- Hilfsfunktionen ----------
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, "0");
const heuteISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const datumLang = (s) => { const d = parse(s); return `${TAGE_KURZ[d.getDay()]}, ${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; };
const datumKurz = (s) => { const d = parse(s); return `${TAGE_KURZ[d.getDay()]} ${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let name = null;

// ---------- Wiederholungen ----------
const WOCHENTAGE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
const MAX_SERIE = 60;
const isoAus = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const plusMonate = (iso, n) => { const d = parse(iso); d.setMonth(d.getMonth() + n); return isoAus(d); };

// n-ter Wochentag im Monat; "5. Freitag" gibt es nicht immer → dann "letzter Freitag"
function monatsRegel(iso) {
  const d = parse(iso);
  const n = Math.ceil(d.getDate() / 7);
  return { wochentag: d.getDay(), n: n >= 5 ? "letzter" : n };
}

function wdhText(regel, iso) {
  const tag = WOCHENTAGE[parse(iso).getDay()];
  if (regel === "woechentlich") return `Jede Woche am ${tag}`;
  if (regel === "zweiwoechentlich") return `Alle 2 Wochen am ${tag}`;
  if (regel === "monatlich") {
    const { n } = monatsRegel(iso);
    return n === "letzter" ? `Jeden Monat am letzten ${tag}` : `Jeden Monat am ${n}. ${tag}`;
  }
  return "Einmalig";
}

function serienDaten(start, regel, bis) {
  if (!regel || regel === "keine" || !bis) return [start];
  const daten = [];
  if (regel === "monatlich") {
    const s = parse(start);
    const { wochentag, n } = monatsRegel(start);
    for (let m = 0; daten.length < MAX_SERIE; m++) {
      let d;
      if (n === "letzter") {
        d = new Date(s.getFullYear(), s.getMonth() + m + 1, 0);
        while (d.getDay() !== wochentag) d.setDate(d.getDate() - 1);
      } else {
        d = new Date(s.getFullYear(), s.getMonth() + m, 1);
        d.setDate(1 + ((wochentag - d.getDay() + 7) % 7) + (n - 1) * 7);
      }
      const iso = isoAus(d);
      if (iso > bis) break;
      if (iso >= start) daten.push(iso);
    }
  } else {
    const schritt = regel === "zweiwoechentlich" ? 14 : 7;
    for (let d = parse(start); daten.length < MAX_SERIE; d.setDate(d.getDate() + schritt)) {
      const iso = isoAus(d);
      if (iso > bis) break;
      daten.push(iso);
    }
  }
  return daten;
}

// Link normalisieren: "www.beispiel.de" → "https://www.beispiel.de"; ungültig → ""
function linkNormal(u) {
  u = String(u || "").trim();
  if (!u) return "";
  if (!/^https?:\/\//i.test(u)) u = "https://" + u;
  return /^https?:\/\/[^\s"<>]+\.[^\s"<>]+$/i.test(u) && u.length <= 500 ? u : "";
}

const serieKurz = (daten) => daten.slice(0, 4).map(datumKurz).join(", ") + (daten.length > 4 ? " …" : "");

// ---------- Datenbank ----------
let zuletztGeladen = []; // für die Vorschau (z. B. wie viele Termine eine Kurs-Serie hat)
async function ladeDaten() {
  const snap = await getDocs(collection(db, "termine"));
  const termine = snap.docs.map((d) => ausFirestore(d.id, d.data()))
    .sort((a, b) => (a.datum + (a.beginn || "")).localeCompare(b.datum + (b.beginn || "")));
  zuletztGeladen = termine;
  return { termine, ablaufStandard: ABLAUF_STANDARD };
}

// Führt viele Schreibvorgänge in Paketen zu je 10 aus (Grenze der Sicherheitsregeln je Paket)
async function inPaketen(eintraege, schreibe) {
  for (let i = 0; i < eintraege.length; i += 10) {
    const batch = writeBatch(db);
    eintraege.slice(i, i + 10).forEach((e) => schreibe(batch, e));
    await batch.commit();
  }
}

// Fehlen in Firebase noch die neuen Regeln für die Kurs-Felder, gibt es eine klare Meldung
async function mitKursHinweis(t, aufgabe) {
  try {
    return await aufgabe();
  } catch (e) {
    if (e && /permission-denied/.test(e.code || "") && t.art === "kurs" && (t.niveau || t.abende)) {
      const f = new Error("Kurs-Felder ohne passende Regeln");
      f.code = "kurs-regeln";
      throw f;
    }
    throw e;
  }
}

// Speichert einen neuen Termin – bei Wiederholung als Serie (ein Eintrag pro Datum)
const speichereNeu = (t) => mitKursHinweis(t, () => speichereNeuOhneHinweis(t));
async function speichereNeuOhneHinweis(t) {
  const daten = t.wiederholung ? serienDaten(t.datum, t.wiederholung.regel, t.wiederholung.bis) : [t.datum];
  if (daten.length === 1) {
    await addDoc(collection(db, "termine"), zuFirestore({ ...t, datum: daten[0] }));
    return 1;
  }
  const serie = doc(collection(db, "termine")).id;
  await inPaketen(daten, (batch, datum) => batch.set(doc(collection(db, "termine")), zuFirestore({ ...t, datum, serie })));
  return daten.length;
}

// umfang: "einzeln" oder "folgende" (dieser und alle folgenden Termine der Serie)
const betroffeneTermine = (original, umfang, alle) => umfang === "folgende" && original.serie
  ? alle.filter((x) => x.serie === original.serie && x.datum >= original.datum)
  : [original];

const speichereAenderung = (original, t, umfang, alle) =>
  mitKursHinweis(t, () => speichereAenderungOhneHinweis(original, t, umfang, alle));
async function speichereAenderungOhneHinweis(original, t, umfang, alle) {
  const liste = betroffeneTermine(original, umfang, alle);
  if (liste.length === 1) {
    await setDoc(doc(db, "termine", original.id), zuFirestore({ ...t, serie: original.serie }));
    return 1;
  }
  await inPaketen(liste, (batch, x) => batch.set(doc(db, "termine", x.id), zuFirestore({ ...t, datum: x.datum, serie: x.serie })));
  return liste.length;
}

async function loescheTermine(original, umfang, alle) {
  const liste = betroffeneTermine(original, umfang, alle);
  await inPaketen(liste, (batch, x) => batch.delete(doc(db, "termine", x.id)));
  return liste.length;
}

function zuFirestore(t) {
  const d = { datum: t.datum, beginn: t.beginn, art: t.art, titel: t.titel, ort: t.ort };
  if (t.ende) d.ende = t.ende;
  if (t.ablauf && t.ablauf.length) d.ablauf = t.ablauf.map(([zeit, was]) => ({ zeit, was }));
  if (t.beschreibung) d.beschreibung = t.beschreibung;
  if (t.preis) d.preis = t.preis;
  if (t.awareness === true || t.awareness === false) d.awareness = t.awareness;
  if (t.link) d.link = t.link;
  if (t.serie) d.serie = t.serie;
  // Nur bei Tanzkursen: Niveau und Anzahl Abende
  if (t.art === "kurs") {
    if (t.niveau) d.niveau = String(t.niveau).slice(0, 60);
    if (abendeOk(t.abende)) d.abende = t.abende;
  }
  d.geaendertVon = name;
  d.geaendertAm = serverTimestamp();
  return d;
}

// ---------- Anmeldung ----------
function zeigeLogin(meldung) {
  $("login").hidden = false;
  $("assistent").hidden = true;
  $("login-fehler").textContent = meldung || "";
}

function anmeldeFehler(e) {
  const c = (e && e.code) || "";
  if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(c)) return "E-Mail oder Passwort ist falsch.";
  if (/too-many-requests/.test(c)) return "Zu viele Versuche. Bitte warte ein paar Minuten.";
  if (/user-disabled/.test(c)) return "Dieses Konto ist deaktiviert.";
  if (/network/.test(c)) return "Keine Internetverbindung.";
  return "Anmeldung fehlgeschlagen. Bitte versuche es nochmal.";
}

$("login-form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const email = $("login-email").value.trim();
  const passwort = $("login-passwort").value;
  if (!email || !passwort) { $("login-fehler").textContent = "Bitte E-Mail und Passwort eingeben."; return; }
  $("login-fehler").textContent = "Melde an …";
  try {
    await signInWithEmailAndPassword(auth, email, passwort);
    $("login-passwort").value = "";
  } catch (e) {
    $("login-fehler").textContent = anmeldeFehler(e);
  }
});

$("passwort-vergessen").addEventListener("click", async () => {
  const email = $("login-email").value.trim();
  if (!email) { $("login-fehler").textContent = "Bitte zuerst deine E-Mail-Adresse eingeben."; return; }
  try {
    await sendPasswordResetEmail(auth, email);
    $("login-fehler").textContent = "Falls ein Konto existiert, kommt gleich eine E-Mail zum Zurücksetzen des Passworts.";
  } catch (e) {
    $("login-fehler").textContent = /invalid-email/.test(e.code || "") ? "Die E-Mail-Adresse ist ungültig." : "Das hat nicht geklappt. Bitte später nochmal versuchen.";
  }
});

let abgemeldet = false;
$("logout").addEventListener("click", () => { abgemeldet = true; signOut(auth); });

onAuthStateChanged(auth, async (nutzer) => {
  if (!nutzer) { werKommt.stoppen(); if (!$("login-fehler").textContent.includes("Nutzer-ID")) zeigeLogin(abgemeldet ? "Du bist abgemeldet." : ""); return; }
  try {
    const eintrag = await getDoc(doc(db, "team", nutzer.uid));
    if (!eintrag.exists()) {
      await signOut(auth);
      zeigeLogin(`Dein Konto ist noch nicht für den Team-Bereich freigeschaltet. Deine Nutzer-ID: ${nutzer.uid}`);
      return;
    }
    const d = eintrag.data() || {};
    // tolerant gegenüber "Name"/"name" und Leerzeichen, wie sie in der Konsole leicht passieren
    const feld = Object.keys(d).find((k) => k.trim().toLowerCase() === "name");
    name = (feld && String(d[feld]).trim()) || nutzer.email;
    starteAssistent();
  } catch (e) {
    zeigeLogin(e && e.code === "permission-denied"
      ? "Keine Berechtigung – sind die Sicherheitsregeln in Firebase eingetragen?"
      : "Keine Verbindung zur Datenbank. Bitte lade die Seite neu.");
  }
});

function starteAssistent() {
  $("login").hidden = true;
  $("assistent").hidden = false;
  $("wer").textContent = name;
  chat.innerHTML = "";
  bot(`Hallo ${name}! 👋 Ich bin euer Termin-Assistent.`);
  hauptmenue();
  let modus = "chat";
  try { modus = localStorage.getItem("tk-modus") || "chat"; } catch (e) { /* ignorieren */ }
  zeigeModus(modus);
}

// ---------- Reiter: Assistent / Formular / Wer kommt? ----------
function zeigeModus(modus) {
  if (!["chat", "formular", "wer"].includes(modus)) modus = "chat";
  document.querySelectorAll(".modus-tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.modus === modus)));
  $("chat-modus").hidden = modus !== "chat";
  $("formular").hidden = modus !== "formular";
  $("wer-kommt").hidden = modus !== "wer";
  try { localStorage.setItem("tk-modus", modus); } catch (e) { /* ignorieren */ }
  if (modus === "formular") formularLaden();
  if (modus === "wer") werKommt.zeigen();
}
document.querySelectorAll(".modus-tab").forEach((b) => b.addEventListener("click", () => zeigeModus(b.dataset.modus)));

// „Wer kommt?“ (assets/wer-kommt.js) – ohne Termine führt der Knopf direkt zum Formular
werKommt.einrichten($("wer-kommt"), { neuerTermin: () => zeigeModus("formular") });

// ---------- Chat-Oberfläche ----------
const chat = $("chat");
const eingabe = $("eingabe");
let menueLaeuft = 0;

// Scrollt nach jeder Änderung genau einmal so, dass das Eingabefeld bzw. die Knöpfe unten sichtbar sind.
// Früher hat jede Nachricht selbst „smooth“ gescrollt – mehrere Scrolls kurz hintereinander haben sich
// (vor allem in Safari) gegenseitig abgebrochen, und die neuen Knöpfe lagen unterhalb des Bildschirms.
let scrollGeplant = false;
function nachUnten() {
  if (scrollGeplant) return;
  scrollGeplant = true;
  requestAnimationFrame(() => {
    scrollGeplant = false;
    const ziel = eingabe.childElementCount ? eingabe : chat.lastElementChild;
    if (!ziel) return;
    // Sofort springen statt sanft scrollen: Das sanfte Scrollen (scroll-behavior: smooth in style.css)
    // wurde vom Fokus auf das neue Eingabefeld mittendrin abgebrochen.
    const html = document.documentElement;
    const vorher = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    ziel.scrollIntoView({ block: "end" });
    html.style.scrollBehavior = vorher;
  });
}
// Wird der Eingabebereich nachträglich größer (z. B. Datumsfeld auf dem Handy), nochmal nachziehen
if ("ResizeObserver" in window) new ResizeObserver(() => { if (eingabe.childElementCount) nachUnten(); }).observe(eingabe);

function nachricht(wer, inhalt, html) {
  const div = document.createElement("div");
  div.className = "msg " + wer;
  if (html) div.innerHTML = inhalt; else div.textContent = inhalt;
  chat.appendChild(div);
  nachUnten();
  return div;
}
const bot = (text, html) => nachricht("bot", text, html);
const ich = (text) => nachricht("user", text);

/*
 * Stellt eine Frage und wartet auf die Antwort.
 * feld: null | "text" | "date" | "time" | "textarea"
 * knoepfe: [{ label, wert, anzeige? }]
 */
function frage(text, { feld = null, wert = "", knoepfe = [], platzhalter = "", pflicht = true, weiter = "Weiter", html = false } = {}) {
  bot(text, html);
  return new Promise((fertig) => {
    eingabe.innerHTML = "";
    eingabe.classList.remove("wartet");
    const antworte = (w, anzeige) => {
      // Nicht leeren, sondern nur sperren: sonst schrumpft die Seite kurz und springt nach oben.
      // Die nächste Frage ersetzt den Inhalt.
      eingabe.classList.add("wartet");
      eingabe.querySelectorAll("button, input, textarea").forEach((e) => { e.disabled = true; });
      ich(anzeige);
      fertig(w);
    };

    if (feld) {
      const form = document.createElement("form");
      form.className = "eingabe-zeile";
      const input = document.createElement(feld === "textarea" ? "textarea" : "input");
      if (feld !== "textarea") input.type = feld;
      else input.rows = 5;
      input.value = wert || "";
      input.placeholder = platzhalter;
      input.className = "feld";
      const ok = document.createElement("button");
      ok.type = "submit";
      ok.className = "opt primaer";
      ok.textContent = weiter;
      form.append(input, ok);
      form.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const v = input.value.trim();
        if (pflicht && !v) { input.focus(); input.classList.add("fehlt"); return; }
        antworte(v, !v ? "–" : feld === "date" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? datumLang(v) : feld === "time" ? v + " Uhr" : v);
      });
      eingabe.appendChild(form);
      setTimeout(() => input.focus({ preventScroll: true }), 50);
    }

    if (knoepfe.length) {
      const leiste = document.createElement("div");
      leiste.className = "knoepfe";
      knoepfe.forEach((k) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "opt" + (k.klasse ? " " + k.klasse : "");
        b.textContent = k.label;
        b.addEventListener("click", () => antworte(k.wert, k.anzeige || k.label));
        leiste.appendChild(b);
      });
      eingabe.appendChild(leiste);
    }
  });
}

// Anzahl der Termine einer (geplanten oder bestehenden) Serie – 0, wenn keine Serie
function serienAnzahl(t, alle) {
  if (t.wiederholung) return serienDaten(t.datum, t.wiederholung.regel, t.wiederholung.bis).length;
  if (t.serie && alle) return alle.filter((x) => x.serie === t.serie).length;
  return 0;
}

function kursChips(t) {
  if (t.art !== "kurs") return "";
  const chips = [];
  if (t.niveau) chips.push(`<span class="info-chip">🎓 ${esc(t.niveau)}</span>`);
  const n = abendeOk(t.abende) ? t.abende : serienAnzahl(t, zuletztGeladen);
  if (n > 1 || abendeOk(t.abende)) chips.push(`<span class="info-chip">🗓️ ${n} ${n === 1 ? "Abend" : "Abende"}</span>`);
  return chips.join("");
}

function vorschau(t) {
  const art = ARTEN[t.art] || { name: t.art };
  const kurs = kursChips(t);
  return `
    <div class="vorschau type-${esc(t.art)}">
      <span class="badge">${esc(art.name)}</span>
      <h3>${t.link ? `<a class="titel-link" href="${esc(t.link)}" target="_blank" rel="noopener">${esc(t.titel)} ↗</a>` : esc(t.titel)}</h3>
      <div class="event-meta">${esc(datumLang(t.datum))} · ${t.ende ? esc(t.beginn) + "–" + esc(t.ende) : "ab " + esc(t.beginn)} Uhr · ${esc(t.ort)}</div>
      ${kurs || t.preis || t.awareness === true || t.awareness === false ? `<div class="info-chips">${kurs}${t.preis ? `<span class="info-chip">💶 ${esc(t.preis)}</span>` : ""}${t.awareness === true ? '<span class="info-chip awareness">💜 Awareness-Team vor Ort</span>' : t.awareness === false ? '<span class="info-chip">Kein Awareness-Team</span>' : ""}</div>` : ""}
      ${t.ablauf && t.ablauf.length ? `<ul class="ablauf">${t.ablauf.map(([z, w]) =>
        `<li><span class="zeit">${esc(z)}</span><span>${esc(w)}</span></li>`).join("")}</ul>` : ""}
      ${t.beschreibung ? `<p>${esc(t.beschreibung)}</p>` : ""}
      ${t.wiederholung ? (() => { const d = serienDaten(t.datum, t.wiederholung.regel, t.wiederholung.bis);
        return `<p class="serie-info">🔁 ${esc(wdhText(t.wiederholung.regel, t.datum))} bis ${esc(datumLang(t.wiederholung.bis))} – <strong>${d.length} Termine</strong>: ${esc(serieKurz(d))}</p>`; })() : ""}
    </div>`;
}

const ablaufAlsText = (ablauf) => (ablauf || []).map(([z, w]) => (z ? z + " " : "") + w).join("\n");
function ablaufAusText(text) {
  // erkennt z. B. "21:00", "21.15", "21 Uhr", "22-24 Uhr", "ab 24:00" am Zeilenanfang
  const uhr = (s) => { const [h, m] = s.split(/[:.]/); return pad(+h) + ":" + (m || "00"); };
  return text.split("\n").map((z) => z.trim()).filter(Boolean).map((zeile) => {
    const m = zeile.match(/^(ab\s+)?(\d{1,2}(?:[:.]\d{2})?)(?:\s*[–-]\s*(\d{1,2}(?:[:.]\d{2})?))?(\s*Uhr)?\s+(.+)$/i);
    const istZeit = m && +m[2].split(/[:.]/)[0] <= 24 && (/[:.]/.test(m[2]) || m[3] || m[4]);
    if (!istZeit) return ["", zeile];
    const zeit = (m[1] ? "ab " : "") + uhr(m[2]) + (m[3] ? "–" + uhr(m[3]) : "");
    return [zeit, m[5]];
  });
}

function fehlerMeldung(e) {
  const c = (e && e.code) || "";
  if (c === "kurs-regeln") return "Speichern ging nicht: Für die neuen Kurs-Felder (Niveau, Anzahl Abende) fehlen in Firebase noch die neuen Sicherheitsregeln. "
    + "Bitte firestore.rules in der Firebase-Konsole einfügen – oder die Kurs-Felder vorerst leer lassen.";
  if (/permission-denied/.test(c)) return "Keine Berechtigung zum Speichern. Ist dein Konto im Team freigeschaltet?";
  if (/unauthenticated/.test(c)) return "Du bist nicht mehr angemeldet. Bitte lade die Seite neu.";
  if (/not-found/.test(c)) return "Der Termin existiert nicht mehr – vielleicht hat ihn jemand gelöscht.";
  return "Das hat leider nicht geklappt – bitte prüfe deine Internetverbindung und versuche es nochmal.";
}

// ---------- Abläufe ----------
async function hauptmenue() {
  const lauf = ++menueLaeuft;
  const wahl = await frage("Was möchtest du tun?", {
    knoepfe: [
      { label: "➕ Neuen Termin eintragen", wert: "neu" },
      { label: "✏️ Termin ändern", wert: "aendern" },
      { label: "🗑️ Termin löschen", wert: "loeschen" }
    ]
  });
  if (lauf !== menueLaeuft) return;
  try {
    if (wahl === "neu") await neuerTermin();
    else if (wahl === "aendern") await terminAendern();
    else if (wahl === "loeschen") await terminLoeschen();
  } catch (e) {
    console.error(e);
    bot("⚠️ " + fehlerMeldung(e));
  }
  if (lauf === menueLaeuft) hauptmenue();
}

// Fragt alle Angaben ab. "alt" = bestehender Termin (beim Ändern) oder Entwurf
async function terminAbfragen(alt, daten, opts = {}) {
  const t = {};

  t.art = await frage("Was für eine Veranstaltung ist es?", {
    knoepfe: Object.entries(ARTEN).map(([id, a]) => ({
      label: (alt && alt.art === id ? "✓ " : "") + a.name, wert: id, anzeige: a.name
    }))
  });
  const art = ARTEN[t.art];

  t.titel = await frage("Wie soll der Termin heißen?", {
    feld: "text",
    wert: alt && alt.titel ? alt.titel : art.name,
    platzhalter: "z. B. Fiesta Latina – Sommerspecial"
  });

  if (opts.ohneDatum) t.datum = alt.datum;
  else for (;;) {
    t.datum = await frage("An welchem Tag?", { feld: "date", wert: alt && alt.datum ? alt.datum : "" });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.datum)) { bot("Das Datum habe ich nicht verstanden – bitte nochmal auswählen."); continue; }
    if (t.datum < heuteISO()) {
      const ok = await frage(`Der ${datumLang(t.datum)} liegt in der Vergangenheit. Trotzdem so eintragen?`, {
        knoepfe: [{ label: "Ja, passt", wert: true }, { label: "Nein, anderes Datum", wert: false }]
      });
      if (!ok) continue;
    }
    break;
  }

  if (opts.mitWiederholung) {
    const regel = await frage("Wie oft findet es statt?", {
      knoepfe: ["keine", "woechentlich", "zweiwoechentlich", "monatlich"].map((r) => ({
        label: (alt && alt.wiederholung && alt.wiederholung.regel === r ? "✓ " : "") + wdhText(r, t.datum), wert: r, anzeige: wdhText(r, t.datum)
      }))
    });
    if (regel !== "keine") {
      for (;;) {
        const bis = await frage("Bis wann soll es wiederholt werden? (letzter möglicher Termin)", {
          feld: "date", wert: alt && alt.wiederholung ? alt.wiederholung.bis : plusMonate(t.datum, 3)
        });
        if (!/^\d{4}-\d{2}-\d{2}$/.test(bis) || bis < t.datum) { bot("Das Enddatum muss nach dem ersten Termin liegen."); continue; }
        const d = serienDaten(t.datum, regel, bis);
        bot(`Das sind ${d.length} Termine: ${serieKurz(d)}` + (d.length >= MAX_SERIE ? ` (maximal ${MAX_SERIE} auf einmal)` : ""));
        t.wiederholung = { regel, bis };
        break;
      }
    }
  }

  t.beginn = await frage("Um wie viel Uhr geht es los?", { feld: "time", wert: alt && alt.beginn ? alt.beginn : art.beginn });

  const ende = await frage("Wann ist Schluss?", {
    feld: "time", wert: alt && alt.ende ? alt.ende : "", pflicht: false,
    knoepfe: [{ label: "Kein Ende angeben", wert: "", anzeige: "Kein Ende angeben" }]
  });
  if (ende) t.ende = ende;

  const orte = [...new Set(daten.termine.map((x) => x.ort).filter(Boolean))].slice(0, 6);
  t.ort = await frage("Wo findet es statt?", {
    feld: "text", wert: alt && alt.ort ? alt.ort : "", platzhalter: "Ort, Straße, Stadt",
    knoepfe: orte.map((o) => ({ label: "📍 " + o, wert: o, anzeige: o }))
  });

  const std = daten.ablaufStandard || [];
  const knoepfe = [];
  const hatAlt = alt && alt.ablauf && alt.ablauf.length;
  if (hatAlt) knoepfe.push({ label: "Bisherigen Ablauf behalten", wert: "alt" });
  if (std.length) knoepfe.push({ label: "Standard-Ablauf", wert: "standard" });
  knoepfe.push({ label: "Eigenen Ablauf eingeben", wert: "eigen" });
  knoepfe.push({ label: "Kein Ablauf", wert: "kein" });
  if (!hatAlt && !art.standardAblauf) {
    // Bei Kurs/Extern ist "Kein Ablauf" die naheliegende Wahl → nach vorne
    const i = knoepfe.findIndex((k) => k.wert === "kein");
    knoepfe.unshift(knoepfe.splice(i, 1)[0]);
  }
  const stdHtml = std.length ? `<ul class="ablauf mini">${std.map(([z, w]) => `<li><span class="zeit">${esc(z)}</span><span>${esc(w)}</span></li>`).join("")}</ul>` : "";
  const ablaufWahl = await frage(`Soll ein Ablaufplan angezeigt werden?${std.length ? "<br><small>Standard-Ablauf:</small>" + stdHtml : ""}`, { knoepfe, html: true });
  if (ablaufWahl === "alt") t.ablauf = alt.ablauf;
  else if (ablaufWahl === "standard") t.ablauf = std.map((z) => z.slice());
  else if (ablaufWahl === "eigen") {
    const text = await frage("Schreib den Ablauf – eine Zeile pro Programmpunkt, Uhrzeit vorne:", {
      feld: "textarea",
      wert: ablaufAlsText(hatAlt ? alt.ablauf : std),
      platzhalter: "21:00 Einlass\n21:15 Workshop\nab 24:00 Latin Party"
    });
    t.ablauf = ablaufAusText(text);
  }

  const beschreibung = await frage("Möchtest du noch eine kurze Beschreibung dazuschreiben?", {
    feld: "textarea", wert: alt && alt.beschreibung ? alt.beschreibung : "", pflicht: false,
    platzhalter: "optional – z. B. Infos zum Eintritt oder Dresscode",
    knoepfe: [{ label: "Ohne Beschreibung weiter", wert: "", anzeige: "Ohne Beschreibung" }]
  });
  if (beschreibung) t.beschreibung = beschreibung;

  if (t.art === "kurs") {
    const niveau = await frage("Für welches Niveau ist der Kurs?", {
      feld: "text", wert: alt && alt.niveau ? alt.niveau : "", pflicht: false, platzhalter: "z. B. Einsteiger",
      knoepfe: NIVEAUS.map((n) => ({ label: (alt && alt.niveau === n ? "✓ " : "") + n, wert: n, anzeige: n }))
        .concat([{ label: "Keine Angabe", wert: "", anzeige: "Keine Angabe" }])
    });
    if (niveau) t.niveau = niveau.slice(0, 60);

    const serie = serienAnzahl({ ...t, serie: alt && alt.serie }, daten.termine);
    for (;;) {
      const knoepfe = serie > 1 ? [{ label: `${serie} – wie die Serie`, wert: String(serie), anzeige: `${serie} Abende` }] : [];
      knoepfe.push({ label: "Keine Angabe", wert: "", anzeige: "Keine Angabe" });
      const antwort = await frage("Wie viele Abende hat der Kurs?", {
        feld: "number", wert: alt && abendeOk(alt.abende) ? String(alt.abende) : "", pflicht: false, platzhalter: "z. B. 6", knoepfe
      });
      if (!antwort) break;
      const n = Number(antwort);
      if (abendeOk(n)) { t.abende = n; break; }
      bot(`Bitte eine ganze Zahl von 1 bis ${MAX_ABENDE} eingeben – oder „Keine Angabe“ antippen.`);
    }
  }

  const istKurs = t.art === "kurs";
  const preis = await frage(istKurs ? "Was kostet der Kurs?" : "Was kostet der Eintritt?", {
    feld: "text", wert: alt && alt.preis ? alt.preis : "", pflicht: false,
    platzhalter: istKurs ? "z. B. 120 € für 6 Abende" : "z. B. 10 €, ermäßigt 8 €",
    knoepfe: istKurs
      ? [{ label: "Kostenlos", wert: "Kostenlos" }, { label: "Keine Angabe", wert: "" }]
      : [{ label: "Eintritt frei", wert: "Eintritt frei" }, { label: "Keine Angabe", wert: "" }]
  });
  if (preis) t.preis = preis;

  const aw = await frage("Gibt es ein Awareness-Team?", {
    knoepfe: [
      { label: (alt && alt.awareness === true ? "✓ " : "") + "💜 Ja", wert: "ja", anzeige: "Ja, Awareness-Team vor Ort" },
      { label: (alt && alt.awareness === false ? "✓ " : "") + "Nein", wert: "nein", anzeige: "Nein" },
      { label: (alt && alt.awareness === undefined ? "✓ " : "") + "Keine Angabe", wert: "", anzeige: "Keine Angabe" }
    ]
  });
  if (aw === "ja") t.awareness = true;
  if (aw === "nein") t.awareness = false;

  for (;;) {
    const link = await frage("Gibt es eine eigene Seite zur Veranstaltung? Dann füge hier den Link ein – der Titel wird im Kalender anklickbar.", {
      feld: "text", wert: alt && alt.link ? alt.link : "", pflicht: false, platzhalter: "https://…",
      knoepfe: [{ label: "Kein Link", wert: "", anzeige: "Kein Link" }]
    });
    if (!link) break;
    const ok = linkNormal(link);
    if (ok) { t.link = ok; break; }
    bot("Das sieht nicht nach einer gültigen Internetadresse aus. Bitte nochmal, z. B. https://www.beispiel.de");
  }

  return t;
}

// Zeigt die Vorschau und fragt, ob gespeichert werden soll. Gibt den finalen Termin oder null zurück.
async function bestaetigen(t, daten, opts = {}) {
  for (;;) {
    const wahl = await frage("So sieht der Termin auf der Seite aus:" + vorschau(t), {
      html: true,
      knoepfe: [
        { label: "✅ Speichern & veröffentlichen", wert: "ok", klasse: "primaer" },
        { label: "✏️ Nochmal bearbeiten", wert: "bearbeiten" },
        { label: "❌ Abbrechen", wert: "abbrechen" }
      ]
    });
    if (wahl === "ok") return t;
    if (wahl === "abbrechen") { bot("Okay, nichts wurde gespeichert."); return null; }
    t = await terminAbfragen(t, daten, opts);
  }
}

function erfolg(text) {
  bot(`✅ ${esc(text)}<br>Die Änderung ist ab sofort auf der Seite sichtbar. <a href="index.html" target="_blank" rel="noopener">Kalender öffnen</a>`, true);
}

async function warte(text, aufgabe) {
  const hinweis = bot(text);
  hinweis.classList.add("laedt");
  try { return await aufgabe(); } finally { hinweis.classList.remove("laedt"); }
}

async function neuerTermin() {
  const daten = await warte("Einen Moment, ich lade die aktuellen Termine …", ladeDaten);
  const opts = { mitWiederholung: true };
  const t = await bestaetigen(await terminAbfragen(null, daten, opts), daten, opts);
  if (!t) return;
  const anzahl = await warte("Speichere …", () => speichereNeu(t));
  erfolg(anzahl > 1 ? `${anzahl} Termine „${t.titel}“ gespeichert (ab ${datumLang(t.datum)}).` : `Gespeichert: „${t.titel}“ am ${datumLang(t.datum)}.`);
}

async function terminWaehlen(daten, frageText) {
  const heute = heuteISO();
  const kommend = daten.termine.filter((t) => t.datum >= heute);
  if (!kommend.length) { bot("Es sind keine kommenden Termine eingetragen."); return null; }
  return frage(frageText, {
    knoepfe: kommend.map((t) => ({ label: `${datumKurz(t.datum)} · ${t.titel}`, wert: t }))
      .concat([{ label: "↩︎ Zurück", wert: null, klasse: "leise" }])
  });
}

// Bei Serien: nur diesen Termin oder auch alle folgenden?
async function umfangFragen(original, daten, verb) {
  if (!original.serie) return "einzeln";
  const folgende = betroffeneTermine(original, "folgende", daten.termine).length;
  if (folgende <= 1) return "einzeln";
  return frage(`Dieser Termin gehört zu einer Serie. Was möchtest du ${verb}?`, {
    knoepfe: [
      { label: "Nur diesen Termin", wert: "einzeln" },
      { label: `Diesen und alle folgenden (${folgende})`, wert: "folgende" },
      { label: "↩︎ Zurück", wert: null, klasse: "leise" }
    ]
  });
}

async function terminAendern() {
  const daten = await warte("Einen Moment, ich lade die aktuellen Termine …", ladeDaten);
  const original = await terminWaehlen(daten, "Welchen Termin möchtest du ändern?");
  if (!original) return;
  const umfang = await umfangFragen(original, daten, "ändern");
  if (!umfang) return;
  const opts = { ohneDatum: umfang === "folgende" };
  bot("Ich gehe die Angaben mit dir durch – bei jeder Frage ist der bisherige Wert schon eingetragen."
    + (opts.ohneDatum ? " Die Daten der Serie bleiben gleich." : ""));
  const t = await bestaetigen(await terminAbfragen(original, daten, opts), daten, opts);
  if (!t) return;
  const anzahl = await warte("Speichere …", () => speichereAenderung(original, t, umfang, daten.termine));
  erfolg(anzahl > 1 ? `${anzahl} Termine „${t.titel}“ geändert.` : `Geändert: „${t.titel}“ am ${datumLang(t.datum)}.`);
}

async function terminLoeschen() {
  const daten = await warte("Einen Moment, ich lade die aktuellen Termine …", ladeDaten);
  const original = await terminWaehlen(daten, "Welchen Termin möchtest du löschen?");
  if (!original) return;
  const umfang = await umfangFragen(original, daten, "löschen");
  if (!umfang) return;
  const anzahl = betroffeneTermine(original, umfang, daten.termine).length;
  const ok = await frage((anzahl > 1 ? `Diese ${anzahl} Termine der Serie wirklich löschen?` : "Diesen Termin wirklich löschen?") + vorschau(original), {
    html: true,
    knoepfe: [{ label: "🗑️ Ja, löschen", wert: true, klasse: "gefahr" }, { label: "Nein, behalten", wert: false }]
  });
  if (!ok) { bot("Okay, der Termin bleibt."); return; }
  await warte("Lösche …", () => loescheTermine(original, umfang, daten.termine));
  erfolg(anzahl > 1 ? `${anzahl} Termine „${original.titel}“ gelöscht.` : `Gelöscht: „${original.titel}“ am ${datumLang(original.datum)}.`);
}


// ============================================================
// Formular
// ============================================================
const F = (id) => $("f-" + id);
let fDaten = { termine: [], ablaufStandard: ABLAUF_STANDARD };
let fOriginal = null;        // Termin, der gerade bearbeitet wird (oder null = neu)
let fTitelAuto = true;       // Titel wurde noch nicht von Hand geändert
let fAblaufAuto = true;      // Ablaufplan wurde noch nicht von Hand gewählt

// Arten-Auswahl (Farben statt "Farbe ändern")
Object.entries(ARTEN).forEach(([id, a]) => {
  const l = document.createElement("label");
  l.className = "f-art type-" + id;
  l.innerHTML = `<input type="radio" name="f-art" value="${id}"><span>${esc(a.name)}</span>`;
  F("arten").appendChild(l);
});
F("niveau-vorschlaege").innerHTML = NIVEAUS.map((n) =>
  `<button type="button" class="f-vorschlag" data-niveau="${esc(n)}" aria-pressed="false">${esc(n)}</button>`).join("");
F("niveau-vorschlaege").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-niveau]");
  if (!b) return;
  // nochmal antippen = wieder leeren
  F("niveau").value = F("niveau").value === b.dataset.niveau ? "" : b.dataset.niveau;
  F("niveau").dispatchEvent(new Event("input"));
});
F("ablauf-std").innerHTML = ABLAUF_STANDARD.map(([z, w]) => `<li><span class="zeit">${esc(z)}</span><span>${esc(w)}</span></li>`).join("");

const fArt = () => { const r = document.querySelector('input[name="f-art"]:checked'); return r ? r.value : ""; };
const fUmfang = () => document.querySelector('input[name="f-umfang"]:checked').value;
function fMeldung(text, art) { F("meldung").textContent = text; F("meldung").className = "f-meldung" + (art ? " " + art : ""); }

async function formularLaden(auswahlId) {
  try {
    fDaten = await ladeDaten();
  } catch (e) {
    fMeldung("⚠️ " + fehlerMeldung(e), "fehler");
    return;
  }
  const heute = heuteISO();
  const sel = F("bearbeiten");
  sel.innerHTML = '<option value="">➕ Neuer Termin</option>' + fDaten.termine.filter((t) => t.datum >= heute)
    .map((t) => `<option value="${esc(t.id)}">✏️ ${esc(datumKurz(t.datum))} · ${esc(t.titel)}${t.serie ? " 🔁" : ""}</option>`).join("");
  F("orte").innerHTML = [...new Set(fDaten.termine.map((x) => x.ort).filter(Boolean))].map((o) => `<option value="${esc(o)}">`).join("");
  sel.value = auswahlId && fDaten.termine.some((t) => t.id === auswahlId) ? auswahlId : "";
  fFuellen(sel.value ? fDaten.termine.find((t) => t.id === sel.value) : null);
}

function fFuellen(t) {
  fOriginal = t;
  document.querySelectorAll('input[name="f-art"]').forEach((r) => { r.checked = t ? r.value === t.art : false; });
  F("titel").value = t ? t.titel : "";
  F("datum").value = t ? t.datum : "";
  F("beginn").value = t ? t.beginn : "";
  F("ende").value = t && t.ende ? t.ende : "";
  F("ort").value = t ? t.ort : "";
  F("beschreibung").value = t && t.beschreibung ? t.beschreibung : "";
  F("preis").value = t && t.preis ? t.preis : "";
  F("awareness").value = t && t.awareness === true ? "ja" : t && t.awareness === false ? "nein" : "";
  F("link").value = t && t.link ? t.link : "";
  F("niveau").value = t && t.niveau ? t.niveau : "";
  F("abende").value = t && abendeOk(t.abende) ? String(t.abende) : "";
  const hatAblauf = t && t.ablauf && t.ablauf.length;
  const istStd = hatAblauf && JSON.stringify(t.ablauf) === JSON.stringify(ABLAUF_STANDARD);
  F("ablauf-art").value = !hatAblauf ? "kein" : istStd ? "standard" : "eigen";
  F("ablauf").value = ablaufAlsText(hatAblauf ? t.ablauf : ABLAUF_STANDARD);
  F("wdh").value = "keine";
  F("bis").value = "";
  fTitelAuto = !t; fAblaufAuto = !t;
  // Bearbeiten: keine neue Wiederholung, ggf. Umfang bei Serien
  F("wdh-gruppe").hidden = !!t;
  const folgende = t && t.serie ? betroffeneTermine(t, "folgende", fDaten.termine).length : 0;
  F("umfang").hidden = folgende <= 1;
  document.querySelector('input[name="f-umfang"][value="einzeln"]').checked = true;
  F("umfang-folgende").textContent = `Diesen und alle folgenden (${folgende} Termine)`;
  F("loeschen").hidden = !t;
  F("speichern").textContent = t ? "✅ Änderungen speichern" : "✅ Speichern & veröffentlichen";
  document.querySelectorAll("#formular .fehlt").forEach((el) => el.classList.remove("fehlt"));
  fMeldung("");
  fAktualisieren();
}

function fWdhOptionen() {
  const datum = F("datum").value;
  const alt = F("wdh").value || "keine";
  F("wdh").innerHTML = ["keine", "woechentlich", "zweiwoechentlich", "monatlich"].map((r) =>
    `<option value="${r}">${esc(/^\d{4}-\d{2}-\d{2}$/.test(datum) ? wdhText(r, datum) : { keine: "Einmalig", woechentlich: "Jede Woche", zweiwoechentlich: "Alle 2 Wochen", monatlich: "Jeden Monat (gleicher Wochentag)" }[r])}</option>`).join("");
  F("wdh").value = alt;
}

// Liest das Formular aus (ohne Prüfung)
function fTermin() {
  const t = { art: fArt(), titel: F("titel").value.trim(), datum: F("datum").value, beginn: F("beginn").value, ort: F("ort").value.trim() };
  if (F("ende").value) t.ende = F("ende").value;
  const ab = F("ablauf-art").value;
  if (ab === "standard") t.ablauf = ABLAUF_STANDARD.map((z) => z.slice());
  else if (ab === "eigen") { const a = ablaufAusText(F("ablauf").value); if (a.length) t.ablauf = a; }
  const b = F("beschreibung").value.trim();
  if (b) t.beschreibung = b;
  const preis = F("preis").value.trim();
  if (preis) t.preis = preis;
  if (F("awareness").value === "ja") t.awareness = true;
  if (F("awareness").value === "nein") t.awareness = false;
  const link = linkNormal(F("link").value);
  if (link) t.link = link;
  if (t.art === "kurs") {
    const niveau = F("niveau").value.trim();
    if (niveau) t.niveau = niveau;
    const abende = Number(F("abende").value);
    if (F("abende").value !== "" && abendeOk(abende)) t.abende = abende;
  }
  if (!fOriginal && F("wdh").value !== "keine" && F("bis").value) t.wiederholung = { regel: F("wdh").value, bis: F("bis").value };
  return t;
}

function fAktualisieren() {
  // Nach einem Prüf-Fehler: Markierungen und Meldung bei jeder Eingabe neu bewerten
  if (F("meldung").classList.contains("fehler")) {
    document.querySelectorAll("#formular .fehlt").forEach((el) => el.classList.remove("fehlt"));
    const fehler = fPruefen(fTermin());
    fMeldung(fehler, fehler ? "fehler" : "");
  }
  const art = fArt();
  const datumOk = /^\d{4}-\d{2}-\d{2}$/.test(F("datum").value);
  // Wiederholung
  fWdhOptionen();
  const wdh = F("wdh").value;
  F("bis-reihe").hidden = wdh === "keine";
  if (wdh !== "keine" && datumOk && (!F("bis").value || F("bis").value < F("datum").value)) F("bis").value = plusMonate(F("datum").value, 3);
  if (wdh !== "keine" && datumOk && F("bis").value) {
    const d = serienDaten(F("datum").value, wdh, F("bis").value);
    F("wdh-info").textContent = `→ ${d.length} Termine: ${serieKurz(d)}` + (d.length >= MAX_SERIE ? ` (maximal ${MAX_SERIE})` : "");
  } else F("wdh-info").textContent = "";
  // Tanzkurs: eigene Felder, „Kurspreis“ statt „Eintritt“
  const istKurs = art === "kurs";
  F("kurs-gruppe").hidden = !istKurs;
  F("preis-name").textContent = istKurs ? "Kurspreis" : "Eintritt";
  F("preis").placeholder = istKurs ? "z. B. 120 € für 6 Abende" : "z. B. 10 €, ermäßigt 8 €";
  F("niveau-vorschlaege").querySelectorAll("[data-niveau]").forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.niveau === F("niveau").value.trim())));
  const serie = istKurs ? (fOriginal
    ? serienAnzahl(fOriginal, fDaten.termine)
    : wdh !== "keine" && datumOk && F("bis").value ? serienDaten(F("datum").value, wdh, F("bis").value).length : 0) : 0;
  F("abende-info").textContent = istKurs && serie > 1 && F("abende").value === ""
    ? `Leer gelassen zeigt die Seite die ${serie} Termine der Serie als ${serie} Abende.`
    : istKurs ? "Mehrere Kursabende am besten als Serie eintragen (z. B. jede Woche) – dann erscheint der Kurs auf „Angebot“ als eine Karte mit allen Terminen." : "";
  // Ablauf
  const ab = F("ablauf-art").value;
  F("ablauf-std").hidden = ab !== "standard";
  F("ablauf").hidden = ab !== "eigen";
  F("ablauf-hinweis").hidden = ab !== "eigen";
  // Vorschau
  if (art && datumOk && F("titel").value.trim()) {
    const t = fTermin();
    if (fOriginal && fOriginal.serie) t.serie = fOriginal.serie; // nur für die Vorschau
    if (!t.beginn) t.beginn = "--:--";
    if (!t.ort) t.ort = "…";
    F("vorschau").innerHTML = vorschau(t);
  } else {
    F("vorschau").innerHTML = '<p class="f-hinweis">Wähle Art, Titel und Datum – dann erscheint hier die Vorschau.</p>';
  }
}

// Eingaben
document.querySelectorAll('input[name="f-art"]').forEach((r) => r.addEventListener("change", () => {
  const a = ARTEN[fArt()];
  if (fTitelAuto || !F("titel").value.trim()) { F("titel").value = a.name; fTitelAuto = true; }
  if (!F("beginn").value || (!fOriginal && Object.values(ARTEN).some((x) => x.beginn === F("beginn").value))) F("beginn").value = a.beginn;
  if (fAblaufAuto) F("ablauf-art").value = a.standardAblauf ? "standard" : "kein";
  F("arten").closest(".f-gruppe").classList.remove("fehlt");
  fAktualisieren();
}));
F("titel").addEventListener("input", () => { fTitelAuto = false; });
F("ablauf-art").addEventListener("change", () => { fAblaufAuto = false; });
["titel", "datum", "beginn", "ende", "wdh", "bis", "ort", "niveau", "abende", "ablauf-art", "ablauf", "beschreibung", "preis", "awareness", "link"].forEach((id) =>
  F(id).addEventListener("input", () => { F(id).classList.remove("fehlt"); fAktualisieren(); }));
F("wdh").addEventListener("change", fAktualisieren);
F("bearbeiten").addEventListener("change", () => fFuellen(F("bearbeiten").value ? fDaten.termine.find((t) => t.id === F("bearbeiten").value) : null));
F("neu").addEventListener("click", () => { F("bearbeiten").value = ""; fFuellen(null); });

function fPruefen(t) {
  const fehlt = [];
  if (!t.art) fehlt.push(["arten", "Art"]);
  if (!t.titel) fehlt.push(["titel", "Titel"]);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t.datum)) fehlt.push(["datum", "Datum"]);
  if (!/^\d{2}:\d{2}$/.test(t.beginn)) fehlt.push(["beginn", "Beginn"]);
  if (!t.ort) fehlt.push(["ort", "Ort"]);
  if (F("link").value.trim() && !linkNormal(F("link").value)) {
    F("link").classList.add("fehlt");
    return "Der Link ist keine gültige Internetadresse (z. B. https://www.beispiel.de).";
  }
  if (t.art === "kurs" && F("abende").value !== "" && !abendeOk(Number(F("abende").value))) {
    F("abende").classList.add("fehlt");
    return `Anzahl Abende: bitte eine ganze Zahl von 1 bis ${MAX_ABENDE} – oder leer lassen.`;
  }
  fehlt.forEach(([id]) => (id === "arten" ? F("arten").closest(".f-gruppe") : F(id)).classList.add("fehlt"));
  if (fehlt.length) return "Bitte noch ausfüllen: " + fehlt.map((f) => f[1]).join(", ");
  if (!fOriginal && F("wdh").value !== "keine" && (!F("bis").value || F("bis").value < t.datum)) {
    F("bis").classList.add("fehlt");
    return "Das Enddatum der Wiederholung muss nach dem ersten Termin liegen.";
  }
  return "";
}

$("formular").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const t = fTermin();
  const fehler = fPruefen(t);
  if (fehler) { fMeldung(fehler, "fehler"); return; }
  if (!fOriginal && t.datum < heuteISO() && !confirm(`Der ${datumLang(t.datum)} liegt in der Vergangenheit. Trotzdem speichern?`)) return;
  F("speichern").disabled = true;
  fMeldung("Speichere …");
  try {
    let anzahl;
    if (fOriginal) {
      const umfang = fUmfang();
      if (umfang === "folgende") t.datum = fOriginal.datum;
      anzahl = await speichereAenderung(fOriginal, t, umfang, fDaten.termine);
    } else {
      anzahl = await speichereNeu(t);
    }
    await formularLaden();
    fMeldung(`✅ ${anzahl > 1 ? anzahl + " Termine" : "Termin"} „${t.titel}“ gespeichert – ab sofort online.`, "ok");
  } catch (e) {
    console.error(e);
    fMeldung("⚠️ " + fehlerMeldung(e), "fehler");
  } finally {
    F("speichern").disabled = false;
  }
});

F("loeschen").addEventListener("click", async () => {
  if (!fOriginal) return;
  const umfang = fUmfang();
  const anzahl = betroffeneTermine(fOriginal, umfang, fDaten.termine).length;
  if (!confirm(anzahl > 1 ? `Diese ${anzahl} Termine der Serie „${fOriginal.titel}“ wirklich löschen?` : `„${fOriginal.titel}“ am ${datumLang(fOriginal.datum)} wirklich löschen?`)) return;
  try {
    const titel = fOriginal.titel;
    const n = await loescheTermine(fOriginal, umfang, fDaten.termine);
    await formularLaden();
    fMeldung(`🗑️ ${n > 1 ? n + " Termine" : "Termin"} „${titel}“ gelöscht.`, "ok");
  } catch (e) {
    console.error(e);
    fMeldung("⚠️ " + fehlerMeldung(e), "fehler");
  }
});
