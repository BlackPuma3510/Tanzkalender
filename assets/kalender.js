(function () {
  "use strict";

  const ARTEN = { salsa: {}, fiesta: {}, kurs: {}, extern: {} };

  // ---------- Texte in drei Sprachen ----------
  const TEXTE = {
    de: {
      arten: { salsa: "Salsa Abend", fiesta: "Fiesta Latina", kurs: "Tanzkurs", extern: "Externe Veranstaltung" },
      monate: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
      monateKurz: ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"],
      tage: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
      tageLang: ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"],
      datum: (wt, d, m, j) => `${wt}, ${d}. ${m} ${j}`,
      zeit: (b, e) => (e ? `${b}–${e} Uhr` : `ab ${b} Uhr`),
      ab: "ab ",
      vorbei: "vorbei", vorbeiMonat: "Diesen Monat schon vorbei",
      leer: "Aktuell sind keine kommenden Termine eingetragen.",
      fehler: "Die Termine konnten gerade nicht geladen werden. Bitte lade die Seite neu.",
      awJa: "Awareness-Team vor Ort", awNein: "Kein Awareness-Team",
      seite: "Zur Seite der Veranstaltung", ics: "In Kalender speichern", google: "Google Kalender",
      icsAblauf: "Ablauf:", icsEintritt: "Eintritt: ", icsMehr: "Mehr Infos: ", icsAlle: "Alle Termine: ",
      zurueck: "Vorheriger Monat", weiter: "Nächster Monat", filter: "Nach Art filtern", schliessen: "Schließen", details: "Termin-Details",
      heuteAbend: "heute", morgen: "morgen", inTagen: (n) => `in ${n} Tagen`, detailsAblauf: "Details & Ablauf", detailsKurz: "Details",
      tnFrage: "Kommst du?", tnInteressiert: "Interessiert", tnDabei: "Bin dabei",
      tnHinweis: "Unverbindlich und anonym – hilft uns bei der Planung.",
      tnOkDabei: "Schön, dass du dabei bist!", tnOkInteressiert: "Gemerkt – wir freuen uns, wenn du kommst.",
      tnSind: () => "{n} sind dabei", tnInt: () => "{n} interessiert", tnWaren: () => "{n} waren dabei",
      tnFehler: "Das hat gerade nicht geklappt. Versuch es bitte noch einmal."
    },
    en: {
      arten: { salsa: "Salsa Night", fiesta: "Fiesta Latina", kurs: "Dance class", extern: "External event" },
      monate: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
      monateKurz: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      tage: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      tageLang: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      datum: (wt, d, m, j) => `${wt}, ${d} ${m} ${j}`,
      zeit: (b, e) => (e ? `${b}–${e}` : `from ${b}`),
      ab: "from ",
      vorbei: "past", vorbeiMonat: "Earlier this month",
      leer: "There are no upcoming events at the moment.",
      fehler: "The events could not be loaded. Please reload the page.",
      awJa: "Awareness team on site", awNein: "No awareness team",
      seite: "Event website", ics: "Add to calendar", google: "Google Calendar",
      icsAblauf: "Schedule:", icsEintritt: "Entry: ", icsMehr: "More info: ", icsAlle: "All events: ",
      zurueck: "Previous month", weiter: "Next month", filter: "Filter by type", schliessen: "Close", details: "Event details",
      heuteAbend: "today", morgen: "tomorrow", inTagen: (n) => `in ${n} days`, detailsAblauf: "Details & schedule", detailsKurz: "Details",
      tnFrage: "Are you coming?", tnInteressiert: "Interested", tnDabei: "I’m in",
      tnHinweis: "No commitment, anonymous – it helps us plan.",
      tnOkDabei: "Great, see you there!", tnOkInteressiert: "Noted – we’d love to see you.",
      tnSind: () => "{n} going", tnInt: () => "{n} interested", tnWaren: () => "{n} were there",
      tnFehler: "That didn’t work. Please try again."
    },
    es: {
      arten: { salsa: "Noche de Salsa", fiesta: "Fiesta Latina", kurs: "Clase de baile", extern: "Evento externo" },
      monate: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
      monateKurz: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
      tage: ["lu", "ma", "mi", "ju", "vi", "sá", "do"],
      tageLang: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"],
      datum: (wt, d, m, j) => `${wt}, ${d} de ${m} de ${j}`,
      zeit: (b, e) => (e ? `${b}–${e} h` : `desde las ${b} h`),
      ab: "desde las ",
      vorbei: "pasado", vorbeiMonat: "Ya pasados este mes",
      leer: "Por ahora no hay próximos eventos.",
      fehler: "No se pudieron cargar los eventos. Vuelve a cargar la página.",
      awJa: "Equipo de awareness presente", awNein: "Sin equipo de awareness",
      seite: "Web del evento", ics: "Añadir al calendario", google: "Google Calendar",
      icsAblauf: "Programa:", icsEintritt: "Entrada: ", icsMehr: "Más información: ", icsAlle: "Todos los eventos: ",
      zurueck: "Mes anterior", weiter: "Mes siguiente", filter: "Filtrar por tipo", schliessen: "Cerrar", details: "Detalles del evento",
      heuteAbend: "hoy", morgen: "mañana", inTagen: (n) => `en ${n} días`, detailsAblauf: "Detalles y programa", detailsKurz: "Detalles",
      tnFrage: "¿Vienes?", tnInteressiert: "Me interesa", tnDabei: "Me apunto",
      tnHinweis: "Sin compromiso y anónimo: nos ayuda a planificar.",
      tnOkDabei: "¡Genial, nos vemos allí!", tnOkInteressiert: "Anotado: nos encantaría verte.",
      tnSind: () => "{n} se apuntan", tnInt: (n) => (n === 1 ? "{n} interesado" : "{n} interesados"), tnWaren: () => "{n} estuvieron",
      tnFehler: "No ha funcionado. Inténtalo de nuevo."
    }
  };
  const T = () => TEXTE[window.TK_SPRACHE] || TEXTE.de;
  const artName = (id) => T().arten[id] || id;

  // Häufige deutsche Standardtexte (Ablauf, Titel, Preis) automatisch übersetzen.
  // Frei eingegebene Texte bleiben so, wie das Team sie geschrieben hat.
  const UEBERSETZUNG = {
    "Einlass": ["Doors open", "Apertura de puertas"],
    "Kostenloser Workshop – ohne Vorkenntnisse": ["Free workshop – no experience needed", "Taller gratuito – sin experiencia previa"],
    "Kostenloser Workshop": ["Free workshop", "Taller gratuito"],
    "Freies Tanzen (Salsa, Bachata, Merengue)": ["Social dancing (salsa, bachata, merengue)", "Baile social (salsa, bachata, merengue)"],
    "Zeit für Songwünsche & Latin Party": ["Song requests & Latin party", "Peticiones de canciones y fiesta latina"],
    "Songwünsche & Latin Party": ["Song requests & Latin party", "Peticiones de canciones y fiesta latina"],
    "Anstoßen aufs neue Jahr": ["Toast to the New Year", "Brindis por el Año Nuevo"],
    "Eintritt frei": ["Free entry", "Entrada libre"],
    "Salsa Abend": ["Salsa Night", "Noche de Salsa"],
    "Tanzkurs": ["Dance class", "Clase de baile"],
    "Externe Veranstaltung": ["External event", "Evento externo"]
  };
  function tr(text) {
    const l = window.TK_SPRACHE;
    if (l === "de" || !text) return text;
    const u = UEBERSETZUNG[String(text).trim()];
    return u ? u[l === "en" ? 0 : 1] : text;
  }
  const trZeit = (z) => (/^ab\s+/i.test(z || "") ? T().ab + z.replace(/^ab\s+/i, "") : z);
  const datumText = (d) => T().datum(T().tageLang[d.getDay()], d.getDate(), T().monate[d.getMonth()], d.getFullYear());

  const pad = (n) => String(n).padStart(2, "0");
  const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Termine werden aus assets/termine.json geladen – immer frisch, ohne Browser-Zwischenspeicher,
  // damit Änderungen aus dem Team-Bereich sofort für alle sichtbar sind.
  let termine = [];
  let ladeFehler = false;

  function uebernehmen(liste) {
    termine = (Array.isArray(liste) ? liste : [])
      .filter((t) => t && ARTEN[t.art] && /^\d{4}-\d{2}-\d{2}$/.test(t.datum || ""))
      // id = Kennung auf der Seite; fsId = Dokument-ID in Firestore (fehlt bei der Sicherungsdatei)
      .map((t, i) => ({ ...t, fsId: typeof t.id === "string" && t.id ? t.id : null, id: "termin-" + i, date: parse(t.datum) }))
      .sort((a, b) => a.date - b.date || (a.beginn || "").localeCompare(b.beginn || ""));
  }

  const aktiv = new Set(Object.keys(ARTEN));
  const heute = new Date(); heute.setHours(0, 0, 0, 0);

  let ansicht = new Date(heute.getFullYear(), heute.getMonth(), 1);

  const grid = document.getElementById("cal-grid");
  const titel = document.getElementById("cal-title");
  const liste = document.getElementById("event-list");
  const legende = document.getElementById("legend");

  // ---------- Legende / Filter ----------
  function bauLegende() {
  legende.innerHTML = "";
  legende.setAttribute("aria-label", T().filter);
  Object.keys(ARTEN).forEach((id) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip type-" + id;
    b.setAttribute("aria-pressed", aktiv.has(id) ? "true" : "false");
    b.innerHTML = `<span class="dot"></span>${esc(artName(id))}`;
    b.addEventListener("click", () => {
      if (aktiv.has(id)) aktiv.delete(id); else aktiv.add(id);
      b.setAttribute("aria-pressed", aktiv.has(id) ? "true" : "false");
      render();
    });
    legende.appendChild(b);
  });
  }
  bauLegende();

  // ---------- Monatsansicht ----------
  function renderKalender() {
    const mn = T().monate[ansicht.getMonth()];
    titel.textContent = `${mn.charAt(0).toUpperCase() + mn.slice(1)} ${ansicht.getFullYear()}`;
    grid.innerHTML = T().tage.map((t) => `<div class="cal-dow">${t}</div>`).join("");

    const ersterWochentag = (ansicht.getDay() + 6) % 7; // Montag = 0
    const start = new Date(ansicht);
    start.setDate(1 - ersterWochentag);

    const proTag = {};
    termine.filter((t) => aktiv.has(t.art)).forEach((t) => {
      (proTag[t.datum] = proTag[t.datum] || []).push(t);
    });

    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      if (i === 35 && d.getMonth() !== ansicht.getMonth()) break;

      const zelle = document.createElement("div");
      zelle.className = "cal-day";
      if (d.getMonth() !== ansicht.getMonth()) zelle.classList.add("other");
      if (d.getTime() === heute.getTime()) zelle.classList.add("today");
      zelle.innerHTML = `<span class="num">${d.getDate()}</span>`;

      const tagesTermine = proTag[key(d)] || [];
      tagesTermine.forEach((t) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "cal-event type-" + t.art;
        b.title = `${tr(t.titel)} · ${T().zeit(t.beginn, t.ende)} · ${t.ort}`;
        b.textContent = `${t.beginn} ${tr(t.titel)}`;
        if (t.date < heute) b.classList.add("vorbei");
        b.addEventListener("click", () => oeffneDetails(t));
        zelle.appendChild(b);
      });
      // Der ganze Tag ist antippbar (auf dem Handy sind die Termine nur schmale Striche)
      if (tagesTermine.length) {
        zelle.classList.add("hat-termin");
        zelle.addEventListener("click", (ev) => {
          if (ev.target.closest(".cal-event")) return;
          oeffneTag(tagesTermine);
        });
      }
      grid.appendChild(zelle);
    }
  }

  // ---------- Darstellung eines Termins ----------
  const sichererLink = (u) => (/^https?:\/\/[^\s"<>]+$/i.test(u || "") ? u : "");

  // Ort als Link zur Karte (öffnet Google Maps; auf dem Handy die Karten-App)
  const ortLink = (t) => {
    const ort = String(t.ort || "").trim();
    if (!ort) return "";
    const url = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(ort);
    return `<a class="ort-link" href="${esc(url)}" target="_blank" rel="noopener">${esc(ort)}</a>`;
  };

  function infoChips(t) {
    const chips = [];
    if (t.preis) chips.push(`<span class="info-chip">💶 ${esc(tr(t.preis))}</span>`);
    if (t.awareness === true) chips.push(`<span class="info-chip awareness">💜 ${esc(T().awJa)}</span>`);
    if (t.awareness === false) chips.push(`<span class="info-chip">${esc(T().awNein)}</span>`);
    return chips.length ? `<div class="info-chips">${chips.join("")}</div>` : "";
  }

  function terminInhalt(t, mitKalender) {
    const link = sichererLink(t.link);
    const titel = link
      ? `<a class="titel-link" href="${esc(link)}" target="_blank" rel="noopener">${esc(tr(t.titel))} <span aria-hidden="true">↗</span></a>`
      : esc(tr(t.titel));
    return `
          <span class="badge">${esc(artName(t.art))}</span>${t.date < heute ? ` <span class="badge vorbei-badge">${esc(T().vorbei)}</span>` : ""}
          <h3>${titel}</h3>
          <div class="event-meta">
            ${esc(datumText(t.date))} · ${esc(T().zeit(t.beginn, t.ende))} · ${ortLink(t)}
          </div>
          ${infoChips(t)}
          ${tnBlock(t)}
          ${Array.isArray(t.ablauf) && t.ablauf.length ? `<ul class="ablauf">${t.ablauf.map(([zeit, was]) =>
            `<li><span class="zeit">${esc(trZeit(zeit))}</span><span>${esc(tr(was))}</span></li>`).join("")}</ul>` : ""}
          ${t.beschreibung ? `<p class="beschreibung">${esc(t.beschreibung)}</p>` : ""}
          ${link ? `<p><a class="mehr-link" href="${esc(link)}" target="_blank" rel="noopener">🔗 ${esc(T().seite)}</a></p>` : ""}
          ${mitKalender ? `<div class="cal-add">
            <button type="button" class="cal-add-btn" data-ics="${t.id}">📅 ${esc(T().ics)}</button>
            <a class="cal-add-btn" href="${esc(googleLink(t))}" target="_blank" rel="noopener">${esc(T().google)}</a>
          </div>` : ""}`;
  }

  // Kurzfassung für die Liste: Ablauf und Beschreibung stehen erst im Detailfenster
  function terminKurz(t) {
    const link = sichererLink(t.link);
    const titel = link
      ? `<a class="titel-link" href="${esc(link)}" target="_blank" rel="noopener">${esc(tr(t.titel))} <span aria-hidden="true">↗</span></a>`
      : esc(tr(t.titel));
    const hatMehr = (Array.isArray(t.ablauf) && t.ablauf.length) || t.beschreibung;
    return `
          <span class="badge">${esc(artName(t.art))}</span>${t.date < heute ? ` <span class="badge vorbei-badge">${esc(T().vorbei)}</span>` : ""}
          <h3>${titel}</h3>
          <div class="event-meta">
            ${esc(datumText(t.date))} · ${esc(T().zeit(t.beginn, t.ende))} · ${ortLink(t)}
          </div>
          ${infoChips(t)}
          ${tnBlock(t, true)}
          <div class="cal-add">
            <button type="button" class="cal-add-btn details-btn" data-details="${t.id}">${esc(hatMehr ? T().detailsAblauf : T().detailsKurz)}</button>
            ${t.date >= heute ? `<button type="button" class="cal-add-btn" data-ics="${t.id}">📅 ${esc(T().ics)}</button>` : ""}
          </div>`;
  }

  const terminZeile = (t) => `
      <li class="event-item type-${t.art}${t.date < heute ? " ist-vorbei" : ""}" id="${t.id}">
        <div class="event-date">
          <span class="d">${t.date.getDate()}</span>
          <span class="m">${T().monateKurz[t.date.getMonth()]}</span>
        </div>
        <div>${terminKurz(t)}
        </div>
      </li>`;

  // ---------- Liste: kommende Termine + diesen Monat schon vorbei ----------
  function renderListe() {
    const kommend = termine.filter((t) => aktiv.has(t.art) && t.date >= heute);
    const monatsAnfang = new Date(heute.getFullYear(), heute.getMonth(), 1);
    const vorbei = termine.filter((t) => aktiv.has(t.art) && t.date < heute && t.date >= monatsAnfang);
    let html = kommend.map(terminZeile).join("");
    if (!kommend.length) {
      html = ladeFehler
        ? `<li class="empty">${esc(T().fehler)}</li>`
        : `<li class="empty">${esc(T().leer)}</li>`;
    }
    if (vorbei.length) {
      html += `
      <li class="vorbei-block">
        <details>
          <summary>${esc(T().vorbeiMonat)} (${vorbei.length})</summary>
          <ul class="event-list">${vorbei.slice().reverse().map(terminZeile).join("")}</ul>
        </details>
      </li>`;
    }
    liste.innerHTML = html;
  }

  // ---------- Detailfenster (auch für vergangene Termine) ----------
  const dialog = document.getElementById("termin-dialog");
  function oeffneDetails(t) {
    if (!dialog || typeof dialog.showModal !== "function") { zeige(t.id); return; }
    document.getElementById("dialog-inhalt").className = "dialog-inhalt type-" + t.art;
    document.getElementById("dialog-inhalt").innerHTML = terminInhalt(t, t.date >= heute);
    tnVorbereiten(document.getElementById("dialog-inhalt"));
    dialog.showModal();
  }
  if (dialog) {
    dialog.querySelector(".dialog-zu").addEventListener("click", () => dialog.close());
    // Klick neben das Fenster schließt es
    dialog.addEventListener("click", (ev) => { if (ev.target === dialog) dialog.close(); });
  }

  // Ganzer Tag angetippt: ein Termin → Details, mehrere → alle untereinander
  function oeffneTag(liste) {
    if (liste.length === 1) { oeffneDetails(liste[0]); return; }
    if (!dialog || typeof dialog.showModal !== "function") { zeige(liste[0].id); return; }
    const inhalt = document.getElementById("dialog-inhalt");
    inhalt.className = "dialog-inhalt type-" + liste[0].art;
    inhalt.innerHTML = liste.map((t) =>
      `<div class="dialog-termin type-${t.art}">${terminInhalt(t, t.date >= heute)}</div>`).join("");
    tnVorbereiten(inhalt);
    dialog.showModal();
  }

  // ---------- Nächster Termin (ganz oben) ----------
  const naechsterBox = document.getElementById("naechster");
  function renderNaechster() {
    if (!naechsterBox) return;
    const t = termine.find((x) => x.date >= heute);
    if (!t) { naechsterBox.hidden = true; return; }
    const tage = Math.round((t.date - heute) / 86400000);
    const wann = tage === 0 ? T().heuteAbend : tage === 1 ? T().morgen : T().inTagen(tage);
    naechsterBox.className = "card naechster type-" + t.art;
    document.getElementById("naechster-inhalt").innerHTML = `
      <div class="naechster-zeile">
        <div class="event-date">
          <span class="d">${t.date.getDate()}</span>
          <span class="m">${T().monateKurz[t.date.getMonth()]}</span>
        </div>
        <div>
          <span class="badge">${esc(artName(t.art))}</span> <span class="naechster-wann">${esc(wann)}</span>
          <h3>${esc(tr(t.titel))}</h3>
          <div class="event-meta">${esc(datumText(t.date))} · ${esc(T().zeit(t.beginn, t.ende))} · ${ortLink(t)}</div>
          ${infoChips(t)}
          ${tnBlock(t)}
          <div class="cal-add">
            <button type="button" class="cal-add-btn naechster-details" data-details="${t.id}">${esc(T().detailsAblauf)}</button>
            <button type="button" class="cal-add-btn" data-ics="${t.id}">📅 ${esc(T().ics)}</button>
          </div>
        </div>
      </div>`;
    naechsterBox.hidden = false;
  }

  // ---------- Teilnahme: „Interessiert“ und „Bin dabei“ ----------
  // Anonyme Zählung pro Termin (Daten und Mindestzahl: assets/teilnahme.js).
  // Nur bei eigenen Formaten und nur, wenn der Termin aus Firestore kommt.
  // Ist Firestore nicht erreichbar, bleiben die Knöpfe einfach ausgeblendet.
  const TN_ARTEN = ["kurs", "fiesta", "salsa"];
  const TN_WAHLEN = ["interessiert", "dabei"];
  let tn = null;                 // Modul teilnahme.js, sobald geladen
  let tnModul = null;            // Ladevorgang des Moduls
  const tnZahlen = new Map();    // Termin-ID → { interessiert, dabei }
  const tnAngefragt = new Set(); // Termin-IDs, deren Zahlen schon geladen werden
  const tnAnzeige = new Map();   // Termin-ID → Wahl, die gerade gespeichert wird
  const tnLaeuft = new Map();    // Termin-ID → laufende Speicherung

  const tnMoeglich = (t) => !!t.fsId && TN_ARTEN.includes(t.art);
  const tnWahl = (id) => (tnAnzeige.has(id) ? tnAnzeige.get(id) : tn.wahl(id));
  const tnPlus = (z, a) => ({ interessiert: Math.max(0, z.interessiert + a.interessiert), dabei: Math.max(0, z.dabei + a.dabei) });
  const tnMinus = (a) => ({ interessiert: -a.interessiert, dabei: -a.dabei });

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
  function tnBlock(t, kurz) {
    if (!tnMoeglich(t)) return "";
    if (kurz) return `<div class="teilnahme kurz" data-tn="${esc(t.fsId)}" hidden><div class="tn-zahl-platz"></div></div>`;
    return `
          <div class="teilnahme" data-tn="${esc(t.fsId)}" hidden>
            <div class="tn-knoepfe" role="group" aria-label="${esc(T().tnFrage)}"></div>
            <div class="tn-zahl-platz"></div>
            <p class="tn-fuss"><span class="tn-meldung" role="status" aria-live="polite"></span><span class="tn-hinweis">${esc(T().tnHinweis)}</span></p>
          </div>`;
  }

  // Zahlen freundlich statt als Statistik – erst ab der Mindestzahl „Bin dabei“
  function tnZahlHtml(t, z, vorbei, geaendert) {
    if (z.dabei < tn.mindestzahl(t.art)) return "";
    const zahl = (vorlage, n, feld) => esc(vorlage).replace("{n}",
      `<strong class="tn-n${geaendert.includes(feld) ? " tn-neu" : ""}">${n}</strong>`);
    let text = `<span class="tn-teil">${vorbei ? zahl(T().tnWaren(z.dabei), z.dabei, "") : zahl(T().tnSind(z.dabei), z.dabei, "dabei")}</span>`;
    if (!vorbei && z.interessiert > 0) {
      text += `<span class="tn-punkt" aria-hidden="true"> · </span><span class="tn-int">${zahl(T().tnInt(z.interessiert), z.interessiert, "interessiert")}</span>`;
    }
    return `<p class="tn-zahl"><span class="tn-gruppe" aria-hidden="true"><i></i><i></i><i></i></span><span>${text}</span></p>`;
  }

  function tnKnopf(w, gewaehlt, effekt) {
    const huepft = effekt && effekt.huepft === w;
    const text = w === "dabei" ? T().tnDabei : T().tnInteressiert;
    return `<button type="button" class="tn-btn tn-${w}${huepft ? " huepft" : ""}" data-tn-wahl="${w}" aria-pressed="${gewaehlt}">` +
      `<span class="tn-icon">${TN_ICON[w]}${TN_HAKEN}${huepft && gewaehlt && w === "dabei" ? TN_FUNKEN : ""}</span>` +
      `<span>${esc(text)}</span></button>`;
  }

  // Einen Block auf den aktuellen Stand bringen (effekt: Hüpfen / Hochzählen nach eigenem Tipp)
  function tnFuellen(el, effekt) {
    const id = el.dataset.tn;
    const t = termine.find((x) => x.fsId === id);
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
    const stand = [window.TK_SPRACHE, vorbei, z.interessiert, z.dabei, wahl].join("|");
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
    knoepfe.innerHTML = TN_WAHLEN.map((w) => tnKnopf(w, wahl === w, effekt)).join("");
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
    if (!tnModul) tnModul = import("./teilnahme.js?v=2").catch((e) => { tnModul = null; throw e; });
    tnModul
      .then((m) => { tn = m; return m.ladeZahlen(neu); })
      .then((zahlen) => zahlen.forEach((z, id) => {
        if (!tnLaeuft.has(id)) tnZahlen.set(id, z);
        tnFuellenAlle(id);
      }))
      .catch(() => neu.forEach((id) => tnAngefragt.delete(id))); // beim nächsten Öffnen neu versuchen
  }

  function tnVorbereiten(bereich) {
    const bloecke = [...bereich.querySelectorAll("[data-tn]")];
    bloecke.forEach((el) => tnFuellen(el));
    tnLaden([...new Set(bloecke.map((el) => el.dataset.tn))]);
  }

  async function tnTippen(btn) {
    const el = btn.closest("[data-tn]");
    const id = el && el.dataset.tn;
    const t = id && termine.find((x) => x.fsId === id);
    if (!t || !tn || !tnZahlen.has(id)) return;
    if (hatBegonnen(t)) { tnFuellenAlle(id); return; }
    const lauf = tnLaeuft.get(id);
    if (lauf) { if (lauf.abgelaufen) tnMeldung(el, T().tnFehler, true); return; }
    if (navigator.onLine === false) { tnMeldung(el, T().tnFehler, true); return; }

    // Gleicher Knopf nochmal = zurücknehmen, anderer Knopf = wechseln
    const gewaehlt = btn.dataset.tnWahl;
    const alt = tnWahl(id);
    const neu = alt === gewaehlt ? null : gewaehlt;
    const aenderung = { interessiert: 0, dabei: 0 };
    if (alt && tnZahlen.get(id)[alt] > 0) aenderung[alt] = -1;
    if (neu) aenderung[neu] = 1;
    const geaendert = TN_WAHLEN.filter((w) => aenderung[w]);

    // Sofort zeigen, damit es sich schnell anfühlt – bei einem Fehler wird es zurückgesetzt
    const meinLauf = { abgelaufen: false };
    if (geaendert.length) tnLaeuft.set(id, meinLauf);
    tnZahlen.set(id, tnPlus(tnZahlen.get(id), aenderung));
    tnAnzeige.set(id, neu);
    tnFuellenAlle(id, el, { huepft: gewaehlt, geaendert });
    tnMeldung(el, neu === "dabei" ? T().tnOkDabei : neu === "interessiert" ? T().tnOkInteressiert : "", false);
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
      tnMeldung(el, neu === "dabei" ? T().tnOkDabei : neu === "interessiert" ? T().tnOkInteressiert : "", false);
    }, () => { tnLaeuft.delete(id); tnFuellenAlle(id); });
  }

  // ---------- Zum Kalender hinzufügen ----------
  // Zeiten werden als Ortszeit Bayreuth (Europe/Berlin) angegeben.
  const kompakt = (datum, zeit) => datum.replace(/-/g, "") + "T" + zeit.replace(":", "") + "00";

  function zeitraum(t) {
    const start = kompakt(t.datum, t.beginn || "00:00");
    const [h, m] = (t.beginn || "00:00").split(":").map(Number);
    let ende;
    if (t.ende) {
      // Ende vor Beginn (z. B. 21:00–02:00) → endet am Folgetag
      const [eh, em] = t.ende.split(":").map(Number);
      const tag = parse(t.datum);
      if (eh * 60 + em <= h * 60 + m) tag.setDate(tag.getDate() + 1);
      ende = kompakt(key(tag), t.ende);
    } else {
      // ohne Ende: 3 Stunden einplanen
      const d = parse(t.datum); d.setHours(h + 3, m);
      ende = kompakt(key(d), `${pad(d.getHours())}:${pad(d.getMinutes())}`);
    }
    return { start, ende };
  }

  function beschreibungText(t) {
    const teile = [];
    if (Array.isArray(t.ablauf) && t.ablauf.length) {
      teile.push(T().icsAblauf, ...t.ablauf.map(([z, w]) => (z ? trZeit(z) + " " : "") + tr(w)));
    }
    if (t.preis) teile.push("", /^eintritt/i.test(t.preis) ? tr(t.preis) : T().icsEintritt + t.preis);
    if (t.awareness === true) teile.push(T().awJa);
    if (t.beschreibung) teile.push("", t.beschreibung);
    if (sichererLink(t.link)) teile.push("", T().icsMehr + t.link);
    teile.push("", T().icsAlle + location.href.split("#")[0].replace(/[^/]*$/, ""));
    return teile.join("\n").trim();
  }

  function googleLink(t) {
    const { start, ende } = zeitraum(t);
    const q = new URLSearchParams({
      action: "TEMPLATE", text: tr(t.titel), dates: start + "/" + ende,
      ctz: "Europe/Berlin", details: beschreibungText(t), location: t.ort || ""
    });
    return "https://calendar.google.com/calendar/render?" + q.toString();
  }

  function icsText(t) {
    const { start, ende } = zeitraum(t);
    const txt = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/([;,])/g, "\\$1").replace(/\r?\n/g, "\\n");
    const jetzt = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    const uid = (t.datum + "-" + t.beginn + "-" + t.titel).replace(/[^a-z0-9]+/gi, "-").toLowerCase() + "@tanzkalender-bayreuth";
    const zeilen = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Tanzkalender Bayreuth//DE", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "BEGIN:VTIMEZONE", "TZID:Europe/Berlin",
      "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
      "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD",
      "END:VTIMEZONE",
      "BEGIN:VEVENT",
      "UID:" + uid, "DTSTAMP:" + jetzt,
      "DTSTART;TZID=Europe/Berlin:" + start, "DTEND;TZID=Europe/Berlin:" + ende,
      "SUMMARY:" + txt(tr(t.titel)), "LOCATION:" + txt(t.ort), "DESCRIPTION:" + txt(beschreibungText(t)),
      ...(sichererLink(t.link) ? ["URL:" + t.link] : []),
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + txt(t.titel), "TRIGGER:-PT3H", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"
    ];
    // Zeilen nach Standard auf max. 75 Zeichen falten
    const falten = (z) => { const teile = []; while (z.length > 74) { teile.push(z.slice(0, 74)); z = " " + z.slice(74); } teile.push(z); return teile.join("\r\n"); };
    return zeilen.map(falten).join("\r\n") + "\r\n";
  }

  function kalenderDatei(t) {
    const ics = icsText(t);
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = (t.titel || "termin").replace(/[^\wäöüÄÖÜß-]+/g, "-") + ".ics";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  document.addEventListener("click", (ev) => {
    const tnBtn = ev.target.closest("[data-tn-wahl]");
    if (tnBtn) { tnTippen(tnBtn); return; }
    const det = ev.target.closest("[data-details]");
    if (det) {
      const t = termine.find((x) => x.id === det.dataset.details);
      if (t) oeffneDetails(t);
      return;
    }
    const btn = ev.target.closest("[data-ics]");
    if (!btn) return;
    const t = termine.find((x) => x.id === btn.dataset.ics);
    if (t) kalenderDatei(t);
  });

  function zeige(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.remove("highlight");
    void el.offsetWidth;
    el.classList.add("highlight");
  }

  function render() { renderNaechster(); renderKalender(); renderListe(); tnVorbereiten(document); }

  document.getElementById("cal-prev").addEventListener("click", () => {
    ansicht = new Date(ansicht.getFullYear(), ansicht.getMonth() - 1, 1); renderKalender();
  });
  document.getElementById("cal-next").addEventListener("click", () => {
    ansicht = new Date(ansicht.getFullYear(), ansicht.getMonth() + 1, 1); renderKalender();
  });
  document.getElementById("cal-today").addEventListener("click", () => {
    ansicht = new Date(heute.getFullYear(), heute.getMonth(), 1); renderKalender();
  });

  function beschriften() {
    document.getElementById("cal-prev").setAttribute("aria-label", T().zurueck);
    document.getElementById("cal-next").setAttribute("aria-label", T().weiter);
    if (dialog) { dialog.setAttribute("aria-label", T().details); dialog.querySelector(".dialog-zu").setAttribute("aria-label", T().schliessen); }
  }
  document.addEventListener("tk-sprache", () => {
    if (dialog && dialog.open) dialog.close();
    bauLegende(); beschriften(); render();
  });
  beschriften();
  render();

  // Termine kommen aus der Firebase-Datenbank (immer aktuell).
  // Ist die nicht erreichbar, wird die Sicherungsdatei termine.json angezeigt.
  const ausDatei = () => fetch("assets/termine.json?t=" + Date.now(), { cache: "no-store" })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((daten) => daten.termine);

  import("./daten.js?v=4")
    .then((m) => m.ladeTermine())
    .catch(ausDatei)
    .then(uebernehmen)
    .catch(() => { ladeFehler = true; })
    .finally(render);
})();
