/*
 * Angebot: Tanzkurse
 * ------------------------------------------------------------
 * Zeigt auf angebot.html alle kommenden Tanzkurse (Termine mit der Art „Tanzkurs“).
 * Ein Kurs mit mehreren Abenden ist im Team-Bereich eine Serie – hier wird er als
 * EINE Karte gezeigt: Start, Niveau, Anzahl Abende, Preis und alle Termine.
 * „Interessiert“ und „Bin dabei“ zählen beim ersten Abend (Kursstart) – dieselbe Zahl
 * wie im Kalender (assets/teilnahme-knoepfe.js).
 * Ist kein Kurs eingetragen, steht hier ein freundlicher Hinweis statt „Coming soon“.
 */
(function () {
  "use strict";

  const TEXTE = {
    de: {
      monate: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
      monateKurz: ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"],
      tageLang: ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"],
      datum: (wt, d, m, j) => `${wt}, ${d}. ${m} ${j}`,
      kurzDatum: (d, m) => `${d}. ${m}`,
      zeit: (b, e) => (e ? `${b}–${e} Uhr` : `ab ${b} Uhr`),
      start: "Start", termine: "Termine",
      heute: "startet heute", morgen: "startet morgen", inTagen: (n) => `startet in ${n} Tagen`,
      inWochen: (n) => `startet in ${n} Wochen`, laeuft: "läuft gerade",
      abende: (n) => (n === 1 ? "1 Abend" : `${n} Abende`),
      laedt: "Kurse werden geladen …", liste: "Kommende Tanzkurse",
      leerTitel: "Der nächste Kurs ist in Planung",
      leerText: "Sobald der Kurs hier steht, kannst du auf „Interessiert“ tippen – oder schreib Jessica schon jetzt, dann erfährst du als Erste:r, wann es losgeht.",
      fehler: 'Die Kurstermine konnten gerade nicht geladen werden. Im <a href="index.html">Kalender</a> findest du alle Termine – oder frag direkt bei Jessica nach.'
    },
    en: {
      monate: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
      monateKurz: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      tageLang: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      datum: (wt, d, m, j) => `${wt}, ${d} ${m} ${j}`,
      kurzDatum: (d, m) => `${d} ${m}`,
      zeit: (b, e) => (e ? `${b}–${e}` : `from ${b}`),
      start: "Starts", termine: "Dates",
      heute: "starts today", morgen: "starts tomorrow", inTagen: (n) => `starts in ${n} days`,
      inWochen: (n) => `starts in ${n} weeks`, laeuft: "in progress",
      abende: (n) => (n === 1 ? "1 session" : `${n} sessions`),
      laedt: "Loading classes …", liste: "Upcoming dance classes",
      leerTitel: "The next class is being planned",
      leerText: "As soon as the class is listed here, you can tap “Interested” – or write to Jessica now and be the first to know when it starts.",
      fehler: 'The class dates could not be loaded right now. You will find all events in the <a href="index.html">calendar</a> – or just ask Jessica.'
    },
    es: {
      monate: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
      monateKurz: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
      tageLang: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"],
      datum: (wt, d, m, j) => `${wt}, ${d} de ${m} de ${j}`,
      kurzDatum: (d, m) => `${d} ${m}`,
      zeit: (b, e) => (e ? `${b}–${e} h` : `desde las ${b} h`),
      start: "Empieza", termine: "Fechas",
      heute: "empieza hoy", morgen: "empieza mañana", inTagen: (n) => `empieza en ${n} días`,
      inWochen: (n) => `empieza en ${n} semanas`, laeuft: "en curso",
      abende: (n) => (n === 1 ? "1 clase" : `${n} clases`),
      laedt: "Cargando cursos …", liste: "Próximos cursos de baile",
      leerTitel: "Estamos preparando el próximo curso",
      leerText: "En cuanto el curso aparezca aquí, podrás tocar «Me interesa», o escribe ya a Jessica y serás de los primeros en saber cuándo empieza.",
      fehler: 'No se pudieron cargar las fechas de los cursos. En el <a href="index.html">calendario</a> encontrarás todos los eventos, o pregúntale directamente a Jessica.'
    }
  };
  const T = () => TEXTE[window.TK_SPRACHE] || TEXTE.de;

  // Häufige Standardtexte übersetzen (wie im Kalender); frei eingegebene Texte bleiben, wie sie sind
  const UEBERSETZUNG = {
    "Tanzkurs": ["Dance class", "Clase de baile"],
    "Eintritt frei": ["Free entry", "Entrada libre"],
    "Kostenlos": ["Free", "Gratis"],
    "Einsteiger": ["Beginners", "Principiantes"],
    "Mittelstufe": ["Intermediate", "Intermedio"],
    "Fortgeschrittene": ["Advanced", "Avanzado"],
    "Alle Niveaus": ["All levels", "Todos los niveles"]
  };
  function tr(text) {
    const l = window.TK_SPRACHE;
    if (l === "de" || !text) return text;
    const u = UEBERSETZUNG[String(text).trim()];
    return u ? u[l === "en" ? 0 : 1] : text;
  }

  const pad = (n) => String(n).padStart(2, "0");
  const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sichererLink = (u) => (/^https?:\/\/[^\s"<>]+$/i.test(u || "") ? u : "");
  const datumText = (d) => T().datum(T().tageLang[d.getDay()], d.getDate(), T().monate[d.getMonth()], d.getFullYear());

  const TN = window.TKTeilnahme || { merke() {}, block: () => "", vorbereiten() {}, hatBegonnen: () => false };

  const liste = document.getElementById("kurs-liste");
  if (!liste) return;

  let kurse = null;     // null = lädt noch; sonst Liste von Kursen
  let ladeFehler = false;

  // Termine → Kurse: Serien werden zu einem Kurs zusammengefasst
  function zuKursen(termine) {
    const heute = key(new Date());
    const gruppen = new Map();
    (Array.isArray(termine) ? termine : [])
      .filter((t) => t && t.art === "kurs" && /^\d{4}-\d{2}-\d{2}$/.test(t.datum || ""))
      .map((t) => ({ ...t, fsId: typeof t.id === "string" && t.id ? t.id : null }))
      .sort((a, b) => (a.datum + (a.beginn || "")).localeCompare(b.datum + (b.beginn || "")))
      .forEach((t, i) => {
        const g = t.serie ? "serie-" + t.serie : "einzeln-" + i;
        if (!gruppen.has(g)) gruppen.set(g, []);
        gruppen.get(g).push(t);
      });
    return [...gruppen.values()]
      .filter((abende) => abende[abende.length - 1].datum >= heute) // ganz vorbei → weg
      .map((abende) => ({ start: abende[0], abende }));
  }

  function wannText(k) {
    if (TN.hatBegonnen(k.start)) return { text: T().laeuft, klasse: "laeuft" };
    const heute = new Date(); heute.setHours(0, 0, 0, 0);
    const tage = Math.round((parse(k.start.datum) - heute) / 86400000);
    if (tage <= 0) return { text: T().heute, klasse: "bald" };
    if (tage === 1) return { text: T().morgen, klasse: "bald" };
    if (tage >= 21) return { text: T().inWochen(Math.floor(tage / 7)), klasse: "" };
    return { text: T().inTagen(tage), klasse: tage <= 7 ? "bald" : "" };
  }

  function anzahlAbende(k) {
    const n = Number(k.start.abende);
    if (Number.isInteger(n) && n > 0) return n;
    return k.abende.length > 1 ? k.abende.length : 0;
  }

  function ortLink(t) {
    const ort = String(t.ort || "").trim();
    if (!ort) return "";
    const url = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(ort);
    return `<a class="ort-link" href="${esc(url)}" target="_blank" rel="noopener">${esc(ort)}</a>`;
  }

  function kursHtml(k) {
    const t = k.start;
    const d = parse(t.datum);
    const wann = wannText(k);
    const link = sichererLink(t.link);
    const titel = link
      ? `<a class="titel-link" href="${esc(link)}" target="_blank" rel="noopener">${esc(tr(t.titel))} <span aria-hidden="true">↗</span></a>`
      : esc(tr(t.titel));
    const chips = [];
    if (t.niveau) chips.push(`<span class="info-chip"><span class="ic ic-niveau" aria-hidden="true"></span>${esc(tr(t.niveau))}</span>`);
    const n = anzahlAbende(k);
    if (n) chips.push(`<span class="info-chip"><span class="ic ic-cal" aria-hidden="true"></span>${esc(T().abende(n))}</span>`);
    if (t.preis) chips.push(`<span class="info-chip"><span class="ic ic-geld" aria-hidden="true"></span>${esc(tr(t.preis))}</span>`);
    const heute = key(new Date());
    const termine = k.abende.length > 1
      ? `<p class="kurs-termine"><span class="kurs-termine-titel">${esc(T().termine)}:</span> ${k.abende.map((a) => {
          const ad = parse(a.datum);
          return `<span class="kurs-tag${a.datum < heute ? " vorbei" : ""}">${esc(T().kurzDatum(ad.getDate(), T().monateKurz[ad.getMonth()]))}</span>`;
        }).join("")}</p>`
      : "";
    return `
        <li class="kurs">
          <div class="event-date" aria-hidden="true">
            <span class="d">${d.getDate()}</span>
            <span class="m">${esc(T().monateKurz[d.getMonth()])}</span>
          </div>
          <div class="kurs-inhalt">
            <span class="kurs-wann ${wann.klasse}">${esc(wann.text)}</span>
            <h3>${titel}</h3>
            <div class="event-meta">${esc(T().start)}: ${esc(datumText(d))} · ${esc(T().zeit(t.beginn, t.ende))}${t.ort ? " · " + ortLink(t) : ""}</div>
            ${chips.length ? `<div class="info-chips">${chips.join("")}</div>` : ""}
            ${termine}
            ${t.beschreibung ? `<p class="beschreibung">${esc(t.beschreibung)}</p>` : ""}
            ${TN.block(t)}
          </div>
        </li>`;
  }

  // Kleine Tanzschritte: wie ein Schrittdiagramm – „Schritt für Schritt“
  const SCHRITTE = `
        <svg class="kurs-schritte" viewBox="0 0 200 64" aria-hidden="true" focusable="false">
          <defs>
            <g id="kurs-fuss">
              <path d="M-6,-14 C-12,-10 -11,2 -7,10 C-4,16 -9,24 -6,30 C-3,36 5,36 7,30 C9,24 6,16 8,8 C11,0 12,-12 6,-16 C2,-19 -3,-17 -6,-14 Z"></path>
              <circle cx="-4" cy="-23" r="4.4"></circle><circle cx="3" cy="-25" r="3.3"></circle>
              <circle cx="8.5" cy="-22.5" r="2.9"></circle><circle cx="12.5" cy="-18.5" r="2.5"></circle>
              <circle cx="14.5" cy="-13.5" r="2.1"></circle>
            </g>
          </defs>
          <use href="#kurs-fuss" class="kurs-schritt k1" transform="translate(28 22) rotate(84) scale(-0.46 0.46)"></use>
          <use href="#kurs-fuss" class="kurs-schritt k2" transform="translate(76 44) rotate(96) scale(0.46)"></use>
          <use href="#kurs-fuss" class="kurs-schritt k3" transform="translate(124 20) rotate(80) scale(-0.46 0.46)"></use>
          <use href="#kurs-fuss" class="kurs-schritt k4" transform="translate(172 42) rotate(100) scale(0.46)"></use>
        </svg>`;

  function render() {
    liste.setAttribute("aria-label", T().liste);
    liste.removeAttribute("aria-busy");
    if (kurse === null) {
      liste.setAttribute("aria-busy", "true");
      liste.innerHTML = `
        <li class="kurs-skelett" aria-hidden="true"><span></span><span><b></b><b></b><b></b></span></li>
        <li class="kurs-laedt">${esc(T().laedt)}</li>`;
      return;
    }
    if (!kurse.length) {
      // Die Texte (mit Link zum Kalender) stehen fest oben in TEXTE – kein Inhalt von außen
      liste.innerHTML = `
        <li class="kurs-leer">
          ${SCHRITTE}
          ${ladeFehler ? "" : `<strong>${esc(T().leerTitel)}</strong>`}
          <p>${ladeFehler ? T().fehler : T().leerText}</p>
        </li>`;
      return;
    }
    liste.innerHTML = kurse.map(kursHtml).join("");
    TN.vorbereiten(liste);
  }

  document.addEventListener("tk-sprache", render);
  render();

  // Termine aus Firestore (immer aktuell); ist die nicht erreichbar, die Sicherungsdatei
  const ausDatei = () => fetch("assets/termine.json?t=" + Date.now(), { cache: "no-store" })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((daten) => daten.termine);

  import("./daten.js?v=4")
    .then((m) => m.ladeTermine())
    .catch(ausDatei)
    .then((termine) => { kurse = zuKursen(termine); })
    .catch(() => { kurse = []; ladeFehler = true; })
    .finally(render);
})();
