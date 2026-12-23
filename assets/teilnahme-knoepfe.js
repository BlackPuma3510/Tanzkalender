/*
 * Knöpfe „Interessiert“ und „Bin dabei“ – gemeinsam für Kalender (kalender.js)
 * und Tanzkurse auf „Angebot“ (kurse.js).
 * ------------------------------------------------------------
 * Anonyme Zählung pro Termin (Daten und Mindestzahl: assets/teilnahme.js).
 * Nur bei eigenen Formaten und nur, wenn der Termin aus Firestore kommt.
 * Ist Firestore nicht erreichbar, bleiben die Knöpfe einfach ausgeblendet.
 *
 * So wird es benutzt:
 *   TKTeilnahme.merke(termine)       – Termine bekannt machen (brauchen fsId, art, datum, beginn)
 *   TKTeilnahme.block(termin, kurz)  – Platzhalter-HTML in einen Termin einbauen
 *   TKTeilnahme.vorbereiten(bereich) – Platzhalter in einem Bereich füllen und Zahlen laden
 * Das Antippen wird hier selbst erkannt (ein Klick-Empfänger für die ganze Seite).
 *
 * Tanzkurse: „Interessiert“ ist ein echter Link (neuer Tab) zur Seite des Kurses
 * (Feld „link“ des Termins, sonst KURS_ZIEL). Gezählt wird beim Tippen; erneutes Tippen
 * öffnet nur den Link und nimmt die Stimme nicht zurück. „Bin dabei“ zählt ohne Weiterleitung.
 */
(function () {
  "use strict";

  const TEXTE = {
    de: {
      tnFrage: "Kommst du?", tnInteressiert: "Interessiert", tnDabei: "Bin dabei",
      tnHinweis: "Unverbindlich und anonym – hilft uns bei der Planung.",
      tnOkDabei: "Schön, dass du dabei bist!", tnOkInteressiert: "Gemerkt – wir freuen uns, wenn du kommst.",
      tnOkKurs: "Gemerkt – die Kursseite hat sich in einem neuen Tab geöffnet.", tnNeuerTab: "(öffnet die Kursseite in einem neuen Tab)",
      tnSind: () => "{n} sind dabei", tnInt: () => "{n} interessiert", tnWaren: () => "{n} waren dabei",
      tnFehler: "Das hat gerade nicht geklappt. Versuch es bitte noch einmal."
    },
    en: {
      tnFrage: "Are you coming?", tnInteressiert: "Interested", tnDabei: "I’m in",
      tnHinweis: "No commitment, anonymous – it helps us plan.",
      tnOkDabei: "Great, see you there!", tnOkInteressiert: "Noted – we’d love to see you.",
      tnOkKurs: "Noted – the class page has opened in a new tab.", tnNeuerTab: "(opens the class page in a new tab)",
      tnSind: () => "{n} going", tnInt: () => "{n} interested", tnWaren: () => "{n} were there",
      tnFehler: "That didn’t work. Please try again."
    },
    es: {
      tnFrage: "¿Vienes?", tnInteressiert: "Me interesa", tnDabei: "Me apunto",
      tnHinweis: "Sin compromiso y anónimo: nos ayuda a planificar.",
      tnOkDabei: "¡Genial, nos vemos allí!", tnOkInteressiert: "Anotado: nos encantaría verte.",
      tnOkKurs: "Anotado: la página del curso se ha abierto en una pestaña nueva.", tnNeuerTab: "(abre la página del curso en una pestaña nueva)",
      tnSind: () => "{n} se apuntan", tnInt: (n) => (n === 1 ? "{n} interesado" : "{n} interesados"), tnWaren: () => "{n} estuvieron",
      tnFehler: "No ha funcionado. Inténtalo de nuevo."
    }
  };
  const T = () => TEXTE[window.TK_SPRACHE] || TEXTE.de;

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };

  const TN_ARTEN = ["kurs", "fiesta", "salsa"];
  // Tanzkurse: wohin „Interessiert“ führt, wenn beim Termin kein Link eingetragen ist
  const KURS_ZIEL = "https://www.dance-with-jessi.de/kontakt/";
  const sichererLink = (u) => (/^https?:\/\/[^\s"<>]+$/i.test(u || "") ? u : "");
  const kursZiel = (t) => sichererLink(t.link) || KURS_ZIEL;
  const istKursLink = (t, w) => t.art === "kurs" && w === "interessiert";
  const TN_WAHLEN = ["interessiert", "dabei"];
  let tn = null;                 // Modul teilnahme.js, sobald geladen
  let tnModul = null;            // Ladevorgang des Moduls
  const bekannt = new Map();     // Termin-ID (Firestore) → Termin
  const tnZahlen = new Map();    // Termin-ID → { interessiert, dabei }
  const tnAngefragt = new Set(); // Termin-IDs, deren Zahlen schon geladen werden
  const tnAnzeige = new Map();   // Termin-ID → Wahl, die gerade gespeichert wird
  const tnLaeuft = new Map();    // Termin-ID → laufende Speicherung

  const tnMoeglich = (t) => !!(t && t.fsId) && TN_ARTEN.includes(t.art);
  const tnWahl = (id) => (tnAnzeige.has(id) ? tnAnzeige.get(id) : tn.wahl(id));
  const tnPlus = (z, a) => ({ interessiert: Math.max(0, z.interessiert + a.interessiert), dabei: Math.max(0, z.dabei + a.dabei) });
  const tnMinus = (a) => ({ interessiert: -a.interessiert, dabei: -a.dabei });

  function merke(liste) {
    (liste || []).forEach((t) => { if (tnMoeglich(t)) bekannt.set(t.fsId, t); });
  }

  function hatBegonnen(t) {
    const d = parse(t.datum);
    const [h, m] = (t.beginn || "00:00").split(":").map(Number);
    d.setHours(h || 0, m || 0, 0, 0);
    return new Date() >= d;
  }

  const TN_ICON = {
    interessiert: '<svg class="tn-ico tn-ico-aus" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.8l2.4 5 5.5.7-4 3.8 1 5.4L12 16.1l-4.9 2.6 1-5.4-4-3.8 5.5-.7z"/></svg>',
    dabei: '<svg class="tn-ico tn-ico-aus" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.5v13M5.5 12h13"/></svg>'
  };
  const TN_HAKEN = '<svg class="tn-ico tn-ico-an" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4 4L18.5 7.5"/></svg>';
  const TN_FUNKEN = '<span class="tn-funken" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>';

  // Platzhalter im Termin; gefüllt wird er von tnFuellen()
  function block(t, kurz) {
    if (!tnMoeglich(t)) return "";
    merke([t]);
    if (kurz) return `<div class="teilnahme kurz" data-tn="${esc(t.fsId)}" hidden><div class="tn-zahl-platz"></div></div>`;
    return `
          <div class="teilnahme" data-tn="${esc(t.fsId)}" hidden>
            <div class="tn-knoepfe" role="group" aria-label="${esc(T().tnFrage)}"></div>
            <div class="tn-zahl-platz"></div>
            <p class="tn-fuss"><span class="tn-meldung" role="status" aria-live="polite"></span><span class="tn-hinweis">${esc(T().tnHinweis)}</span></p>
          </div>`;
  }

  // Zahlen freundlich statt als Statistik – ab der Mindestzahl (assets/teilnahme.js),
  // gezählt werden „Bin dabei“ oder „Interessiert“
  function tnZahlHtml(t, z, vorbei, geaendert) {
    const m = tn.mindestzahl(t.art);
    const zeigeDabei = z.dabei > 0 && (vorbei || z.dabei >= m || z.interessiert >= m);
    const zeigeInt = !vorbei && z.interessiert > 0 && (z.dabei >= m || z.interessiert >= m);
    if (vorbei ? z.dabei < m : !zeigeDabei && !zeigeInt) return "";
    const zahl = (vorlage, n, feld) => esc(vorlage).replace("{n}",
      `<strong class="tn-n${geaendert.includes(feld) ? " tn-neu" : ""}">${n}</strong>`);
    const teile = [];
    if (zeigeDabei) teile.push(`<span class="tn-teil">${vorbei ? zahl(T().tnWaren(z.dabei), z.dabei, "") : zahl(T().tnSind(z.dabei), z.dabei, "dabei")}</span>`);
    if (zeigeInt) teile.push(`<span class="tn-int">${zahl(T().tnInt(z.interessiert), z.interessiert, "interessiert")}</span>`);
    const text = teile.join('<span class="tn-punkt" aria-hidden="true"> · </span>');
    return `<p class="tn-zahl"><span class="tn-gruppe" aria-hidden="true"><i></i><i></i><i></i></span><span>${text}</span></p>`;
  }

  function tnKnopf(t, w, gewaehlt, effekt) {
    const huepft = effekt && effekt.huepft === w;
    const text = w === "dabei" ? T().tnDabei : T().tnInteressiert;
    const innen = `<span class="tn-icon">${TN_ICON[w]}${TN_HAKEN}${huepft && gewaehlt && w === "dabei" ? TN_FUNKEN : ""}</span>` +
      `<span>${esc(text)}</span>`;
    if (istKursLink(t, w)) {
      // Echter Link, damit Safari den neuen Tab nicht blockiert; „gewählt“ steht in data-gewaehlt
      return `<a class="tn-btn tn-${w} tn-link${huepft ? " huepft" : ""}" data-tn-wahl="${w}" data-gewaehlt="${gewaehlt}"` +
        ` href="${esc(kursZiel(t))}" target="_blank" rel="noopener">${innen}` +
        `<span class="tn-pfeil" aria-hidden="true">↗</span><span class="nur-vorlesen"> ${esc(T().tnNeuerTab)}</span></a>`;
    }
    return `<button type="button" class="tn-btn tn-${w}${huepft ? " huepft" : ""}" data-tn-wahl="${w}" aria-pressed="${gewaehlt}">${innen}</button>`;
  }

  // Einen Block auf den aktuellen Stand bringen (effekt: Hüpfen / Hochzählen nach eigenem Tipp)
  function tnFuellen(el, effekt) {
    const id = el.dataset.tn;
    const t = bekannt.get(id);
    const z = tnZahlen.get(id);
    if (!t || !tn || !z) { el.hidden = true; return; }
    const knoepfe = el.querySelector(".tn-knoepfe");
    const vorbei = hatBegonnen(t);
    const mitKnoepfen = !!knoepfe && !vorbei;
    const wahl = mitKnoepfen ? tnWahl(id) : null;
    const lauf = tnLaeuft.get(id);
    if (mitKnoepfen) el.setAttribute("aria-busy", lauf && !lauf.abgelaufen ? "true" : "false");

    // Nur neu zeichnen, wenn sich etwas geändert hat – sonst würde z. B. das Hüpfen
    // abgeschnitten, sobald Firestore das Speichern bestätigt.
    const stand = [window.TK_SPRACHE, vorbei, z.interessiert, z.dabei, wahl, t.art === "kurs" ? kursZiel(t) : ""].join("|");
    if (!effekt && el.dataset.stand === stand) return;
    el.dataset.stand = stand;

    const zahlHtml = tnZahlHtml(t, z, vorbei, (effekt && effekt.geaendert) || []);
    el.querySelector(".tn-zahl-platz").innerHTML = zahlHtml;
    if (!mitKnoepfen) {
      // Liste oder Termin hat schon begonnen: nur noch die Zahl (falls über der Mindestzahl)
      if (knoepfe) { knoepfe.hidden = true; el.querySelector(".tn-fuss").hidden = true; }
      el.hidden = !zahlHtml;
      return;
    }
    const fokus = el.contains(document.activeElement) && document.activeElement.dataset.tnWahl;
    knoepfe.innerHTML = TN_WAHLEN.map((w) => tnKnopf(t, w, wahl === w, effekt)).join("");
    if (fokus) knoepfe.querySelector(`[data-tn-wahl="${fokus}"]`).focus({ preventScroll: true });
    el.hidden = false;
  }

  function tnFuellenAlle(id, quelle, effekt) {
    document.querySelectorAll(`[data-tn="${CSS.escape(id)}"]`).forEach((el) => tnFuellen(el, el === quelle ? effekt : null));
  }

  // Bestätigung oder Fehler unter den Knöpfen (ersetzt solange den Hinweis darunter)
  function tnMeldung(el, text, fehler) {
    const block = el.isConnected ? el : document.querySelector(`[data-tn="${CSS.escape(el.dataset.tn)}"]:not(.kurz)`);
    const m = block && block.querySelector(".tn-meldung");
    if (!m) return;
    m.textContent = text || "";
    m.classList.toggle("fehler", !!fehler);
    m.classList.remove("neu"); void m.offsetWidth; m.classList.add("neu");
  }

  // Zahlen der gezeigten Termine laden (einmal pro Termin)
  function tnLaden(ids) {
    const neu = ids.filter((id) => !tnAngefragt.has(id));
    if (!neu.length) return;
    neu.forEach((id) => tnAngefragt.add(id));
    if (!tnModul) tnModul = import("./teilnahme.js?v=3").catch((e) => { tnModul = null; throw e; });
    tnModul
      .then((m) => { tn = m; return m.ladeZahlen(neu); })
      .then((zahlen) => zahlen.forEach((z, id) => {
        if (!tnLaeuft.has(id)) tnZahlen.set(id, z);
        tnFuellenAlle(id);
      }))
      .catch(() => neu.forEach((id) => tnAngefragt.delete(id))); // beim nächsten Öffnen neu versuchen
  }

  function vorbereiten(bereich) {
    const bloecke = [...(bereich || document).querySelectorAll("[data-tn]")];
    bloecke.forEach((el) => tnFuellen(el));
    tnLaden([...new Set(bloecke.map((el) => el.dataset.tn))]);
  }

  async function tnTippen(btn) {
    const el = btn.closest("[data-tn]");
    const id = el && el.dataset.tn;
    const t = id && bekannt.get(id);
    if (!t || !tn || !tnZahlen.has(id)) return;
    if (hatBegonnen(t)) { tnFuellenAlle(id); return; }
    const lauf = tnLaeuft.get(id);
    if (lauf) { if (lauf.abgelaufen) tnMeldung(el, T().tnFehler, true); return; }
    if (navigator.onLine === false) { tnMeldung(el, T().tnFehler, true); return; }

    // Gleicher Knopf nochmal = zurücknehmen, anderer Knopf = wechseln.
    // Ausnahme Tanzkurs „Interessiert“: öffnet den Link und nimmt die Stimme nie zurück.
    const gewaehlt = btn.dataset.tnWahl;
    const alt = tnWahl(id);
    const kursLink = istKursLink(t, gewaehlt);
    const neu = alt === gewaehlt ? (kursLink ? gewaehlt : null) : gewaehlt;
    const aenderung = { interessiert: 0, dabei: 0 };
    if (alt !== neu) { // gleiche Wahl (Kurs-Link erneut getippt) ändert nichts
      if (alt && tnZahlen.get(id)[alt] > 0) aenderung[alt] = -1;
      if (neu) aenderung[neu] = 1;
    }
    const geaendert = TN_WAHLEN.filter((w) => aenderung[w]);

    // Sofort zeigen, damit es sich schnell anfühlt – bei einem Fehler wird es zurückgesetzt
    const meinLauf = { abgelaufen: false };
    if (geaendert.length) tnLaeuft.set(id, meinLauf);
    tnZahlen.set(id, tnPlus(tnZahlen.get(id), aenderung));
    tnAnzeige.set(id, neu);
    tnFuellenAlle(id, el, { huepft: gewaehlt, geaendert });
    const okText = (w) => (w === "dabei" ? T().tnOkDabei : w === "interessiert" ? (kursLink ? T().tnOkKurs : T().tnOkInteressiert) : "");
    tnMeldung(el, okText(neu), false);
    if (!geaendert.length) { tn.merke(id, neu); tnAnzeige.delete(id); return; }

    const speichern = tn.speichern(id, aenderung);
    let ergebnis;
    try {
      ergebnis = await Promise.race([
        speichern.then(() => "ok"),
        new Promise((fertig) => setTimeout(() => fertig("keine-antwort"), 10000))
      ]);
    } catch (e) { ergebnis = "fehler"; }

    tnAnzeige.delete(id);
    if (ergebnis === "ok") {
      tn.merke(id, neu);
      tnLaeuft.delete(id);
      tnFuellenAlle(id);
      return;
    }
    // Nicht geklappt: vorherigen Stand wieder anzeigen
    tnZahlen.set(id, tnPlus(tnZahlen.get(id), tnMinus(aenderung)));
    if (ergebnis === "fehler") tnLaeuft.delete(id); else meinLauf.abgelaufen = true;
    tnFuellenAlle(id);
    tnMeldung(el, T().tnFehler, true);
    if (ergebnis === "fehler") return;

    // Keine Antwort (z. B. Funkloch): Firestore versucht es im Hintergrund weiter.
    // Bis das entschieden ist, wird nichts Neues gespeichert – so wird nie doppelt gezählt.
    speichern.then(() => {
      tnZahlen.set(id, tnPlus(tnZahlen.get(id), aenderung));
      tn.merke(id, neu);
      tnLaeuft.delete(id);
      tnFuellenAlle(id);
      tnMeldung(el, okText(neu), false);
    }, () => { tnLaeuft.delete(id); tnFuellenAlle(id); });
  }

  document.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-tn-wahl]");
    if (!btn) return;
    // Kurs-Link: der Browser öffnet den neuen Tab selbst (kein preventDefault). Gezählt wird
    // direkt danach, damit das Neuzeichnen den Link nicht mitten im Klick ersetzt.
    if (btn.tagName === "A") { setTimeout(() => tnTippen(btn), 0); return; }
    tnTippen(btn);
  });

  window.TKTeilnahme = { merke, block, vorbereiten, hatBegonnen };
})();
