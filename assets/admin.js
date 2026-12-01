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
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  getFirestore, collection, doc, getDoc, getDocs, addDoc, setDoc, deleteDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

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

// ---------- Datenbank ----------
async function ladeDaten() {
  const snap = await getDocs(collection(db, "termine"));
  const termine = snap.docs.map((d) => ausFirestore(d.id, d.data()))
    .sort((a, b) => (a.datum + (a.beginn || "")).localeCompare(b.datum + (b.beginn || "")));
  return { termine, ablaufStandard: ABLAUF_STANDARD };
}

function zuFirestore(t) {
  const d = { datum: t.datum, beginn: t.beginn, art: t.art, titel: t.titel, ort: t.ort };
  if (t.ende) d.ende = t.ende;
  if (t.ablauf && t.ablauf.length) d.ablauf = t.ablauf.map(([zeit, was]) => ({ zeit, was }));
  if (t.beschreibung) d.beschreibung = t.beschreibung;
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
  if (!nutzer) { if (!$("login-fehler").textContent.includes("Nutzer-ID")) zeigeLogin(abgemeldet ? "Du bist abgemeldet." : ""); return; }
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
}

// ---------- Chat-Oberfläche ----------
const chat = $("chat");
const eingabe = $("eingabe");
let menueLaeuft = 0;

function nachricht(wer, inhalt, html) {
  const div = document.createElement("div");
  div.className = "msg " + wer;
  if (html) div.innerHTML = inhalt; else div.textContent = inhalt;
  chat.appendChild(div);
  div.scrollIntoView({ behavior: "smooth", block: "end" });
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
    const antworte = (w, anzeige) => {
      eingabe.innerHTML = "";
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

function vorschau(t) {
  const art = ARTEN[t.art] || { name: t.art };
  return `
    <div class="vorschau type-${esc(t.art)}">
      <span class="badge">${esc(art.name)}</span>
      <h3>${esc(t.titel)}</h3>
      <div class="event-meta">${esc(datumLang(t.datum))} · ${t.ende ? esc(t.beginn) + "–" + esc(t.ende) : "ab " + esc(t.beginn)} Uhr · ${esc(t.ort)}</div>
      ${t.ablauf && t.ablauf.length ? `<ul class="ablauf">${t.ablauf.map(([z, w]) =>
        `<li><span class="zeit">${esc(z)}</span><span>${esc(w)}</span></li>`).join("")}</ul>` : ""}
      ${t.beschreibung ? `<p>${esc(t.beschreibung)}</p>` : ""}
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
async function terminAbfragen(alt, daten) {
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

  for (;;) {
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

  return t;
}

// Zeigt die Vorschau und fragt, ob gespeichert werden soll. Gibt den finalen Termin oder null zurück.
async function bestaetigen(t, daten) {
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
    t = await terminAbfragen(t, daten);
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
  const t = await bestaetigen(await terminAbfragen(null, daten), daten);
  if (!t) return;
  await warte("Speichere …", () => addDoc(collection(db, "termine"), zuFirestore(t)));
  erfolg(`Gespeichert: „${t.titel}“ am ${datumLang(t.datum)}.`);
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

async function terminAendern() {
  const daten = await warte("Einen Moment, ich lade die aktuellen Termine …", ladeDaten);
  const original = await terminWaehlen(daten, "Welchen Termin möchtest du ändern?");
  if (!original) return;
  bot("Ich gehe die Angaben mit dir durch – bei jeder Frage ist der bisherige Wert schon eingetragen.");
  const t = await bestaetigen(await terminAbfragen(original, daten), daten);
  if (!t) return;
  await warte("Speichere …", () => setDoc(doc(db, "termine", original.id), zuFirestore(t)));
  erfolg(`Geändert: „${t.titel}“ am ${datumLang(t.datum)}.`);
}

async function terminLoeschen() {
  const daten = await warte("Einen Moment, ich lade die aktuellen Termine …", ladeDaten);
  const original = await terminWaehlen(daten, "Welchen Termin möchtest du löschen?");
  if (!original) return;
  const ok = await frage("Diesen Termin wirklich löschen?" + vorschau(original), {
    html: true,
    knoepfe: [{ label: "🗑️ Ja, löschen", wert: true, klasse: "gefahr" }, { label: "Nein, behalten", wert: false }]
  });
  if (!ok) { bot("Okay, der Termin bleibt."); return; }
  await warte("Lösche …", () => deleteDoc(doc(db, "termine", original.id)));
  erfolg(`Gelöscht: „${original.titel}“ am ${datumLang(original.datum)}.`);
}
