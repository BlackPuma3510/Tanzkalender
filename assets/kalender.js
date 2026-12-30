(function () {
  "use strict";

  const ARTEN = { salsa: {}, fiesta: {}, kurs: {}, extern: {} };

  // ---------- Texte in drei Sprachen ----------
  const TEXTE = {
    de: {
      arten: { salsa: "Salsa Abend", fiesta: "Fiesta Latina", kurs: "Tanzkurs", extern: "Externe Veranstaltung" },
      kuerzel: { salsa: "S", fiesta: "F", kurs: "K", extern: "E" },
      monate: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
      monateKurz: ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"],
      tage: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
      tageLang: ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"],
      datum: (wt, d, m, j) => `${wt}, ${d}. ${m} ${j}`,
      zeit: (b, e) => (e ? `${b}–${e} Uhr` : `ab ${b} Uhr`),
      ab: "ab ",
      vorbei: "vorbei", vorbeiMonat: "Diesen Monat schon vorbei",
      leer: "Aktuell sind keine kommenden Termine eingetragen.",
      leerAuswahl: "Keine weiteren Termine in dieser Auswahl.",
      fehler: "Die Termine konnten gerade nicht geladen werden. Bitte lade die Seite neu.",
      awJa: "Awareness-Team vor Ort", awNein: "Kein Awareness-Team",
      seite: "Zur Seite der Veranstaltung", ics: "In Kalender speichern", google: "Google Kalender",
      icsAblauf: "Ablauf:", icsEintritt: "Eintritt: ", icsMehr: "Mehr Infos: ", icsAlle: "Alle Termine: ",
      zurueck: "Vorheriger Monat", weiter: "Nächster Monat", filter: "Nach Art filtern", schliessen: "Schließen", details: "Termin-Details",
      heute: "Heute", morgen: "Morgen", nochTage: (n) => `Noch ${n} Tage`, detailsAblauf: "Details & Ablauf", detailsKurz: "Details",
      icsPreis: "Preis: ",
      abende: (n) => (n === 1 ? "1 Abend" : `${n} Abende`), abendVon: (i, n) => `Abend ${i} von ${n}`,
      kursKontakt: "Fragen zum Kurs? Schreib Jessica"
    },
    en: {
      arten: { salsa: "Salsa Night", fiesta: "Fiesta Latina", kurs: "Dance class", extern: "External event" },
      kuerzel: { salsa: "S", fiesta: "F", kurs: "C", extern: "E" },
      monate: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
      monateKurz: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      tage: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      tageLang: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      datum: (wt, d, m, j) => `${wt}, ${d} ${m} ${j}`,
      zeit: (b, e) => (e ? `${b}–${e}` : `from ${b}`),
      ab: "from ",
      vorbei: "past", vorbeiMonat: "Earlier this month",
      leer: "There are no upcoming events at the moment.",
      leerAuswahl: "No more events in this selection.",
      fehler: "The events could not be loaded. Please reload the page.",
      awJa: "Awareness team on site", awNein: "No awareness team",
      seite: "Event website", ics: "Add to calendar", google: "Google Calendar",
      icsAblauf: "Schedule:", icsEintritt: "Entry: ", icsMehr: "More info: ", icsAlle: "All events: ",
      zurueck: "Previous month", weiter: "Next month", filter: "Filter by type", schliessen: "Close", details: "Event details",
      heute: "Today", morgen: "Tomorrow", nochTage: (n) => `${n} days to go`, detailsAblauf: "Details & schedule", detailsKurz: "Details",
      icsPreis: "Price: ",
      abende: (n) => (n === 1 ? "1 session" : `${n} sessions`), abendVon: (i, n) => `Session ${i} of ${n}`,
      kursKontakt: "Questions about the class? Write to Jessica"
    },
    es: {
      arten: { salsa: "Noche de Salsa", fiesta: "Fiesta Latina", kurs: "Clase de baile", extern: "Evento externo" },
      kuerzel: { salsa: "S", fiesta: "F", kurs: "C", extern: "E" },
      monate: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
      monateKurz: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
      tage: ["lu", "ma", "mi", "ju", "vi", "sá", "do"],
      tageLang: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"],
      datum: (wt, d, m, j) => `${wt}, ${d} de ${m} de ${j}`,
      zeit: (b, e) => (e ? `${b}–${e} h` : `desde las ${b} h`),
      ab: "desde las ",
      vorbei: "pasado", vorbeiMonat: "Ya pasados este mes",
      leer: "Por ahora no hay próximos eventos.",
      leerAuswahl: "No hay más eventos en esta selección.",
      fehler: "No se pudieron cargar los eventos. Vuelve a cargar la página.",
      awJa: "Equipo de awareness presente", awNein: "Sin equipo de awareness",
      seite: "Web del evento", ics: "Añadir al calendario", google: "Google Calendar",
      icsAblauf: "Programa:", icsEintritt: "Entrada: ", icsMehr: "Más información: ", icsAlle: "Todos los eventos: ",
      zurueck: "Mes anterior", weiter: "Mes siguiente", filter: "Filtrar por tipo", schliessen: "Cerrar", details: "Detalles del evento",
      heute: "Hoy", morgen: "Mañana", nochTage: (n) => `Faltan ${n} días`, detailsAblauf: "Detalles y programa", detailsKurz: "Detalles",
      icsPreis: "Precio: ",
      abende: (n) => (n === 1 ? "1 clase" : `${n} clases`), abendVon: (i, n) => `Clase ${i} de ${n}`,
      kursKontakt: "¿Preguntas sobre el curso? Escribe a Jessica"
    }
  };
  const T = () => TEXTE[window.TK_SPRACHE] || TEXTE.de;
  const artName = (id) => T().arten[id] || id;
  // Buchstabe je Art (Legende und Kalender) – so sind die Arten auch ohne Farbe unterscheidbar
  const kuerzel = (id) => `<span class="kuerzel" aria-hidden="true">${esc(T().kuerzel[id] || "")}</span>`;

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
    "Kostenlos": ["Free", "Gratis"],
    // Niveau bei Tanzkursen
    "Einsteiger": ["Beginners", "Principiantes"],
    "Mittelstufe": ["Intermediate", "Intermedio"],
    "Fortgeschrittene": ["Advanced", "Avanzado"],
    "Alle Niveaus": ["All levels", "Todos los niveles"],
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
  let geladen = false;    // vorher steht in der Liste noch kein „keine Termine“
  let ladeFehler = false;

  function uebernehmen(liste) {
    termine = (Array.isArray(liste) ? liste : [])
      .filter((t) => t && ARTEN[t.art] && /^\d{4}-\d{2}-\d{2}$/.test(t.datum || ""))
      // id = Kennung auf der Seite; fsId = Dokument-ID in Firestore (fehlt bei der Sicherungsdatei)
      .map((t, i) => ({ ...t, fsId: typeof t.id === "string" && t.id ? t.id : null, id: "termin-" + i, date: parse(t.datum) }))
      .sort((a, b) => a.date - b.date || (a.beginn || "").localeCompare(b.beginn || ""));
    TN.merke(termine);
    geladen = true;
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
    b.innerHTML = `${kuerzel(id)}${esc(artName(id))}`;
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
        b.innerHTML = `${kuerzel(t.art)}<span class="nur-vorlesen">${esc(artName(t.art))}: </span><span class="cal-event-text">${esc(t.beginn)} ${esc(tr(t.titel))}</span>`;
        if (t.date < heute) b.classList.add("vorbei");
        b.addEventListener("click", () => oeffneDetails(t, zelle));
        zelle.appendChild(b);
      });
      // Der ganze Tag ist antippbar (auf dem Handy steht dort nur der Buchstabe der Art)
      if (tagesTermine.length) {
        zelle.classList.add("hat-termin");
        zelle.addEventListener("click", (ev) => {
          if (ev.target.closest(".cal-event")) return;
          oeffneTag(tagesTermine, zelle);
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

  // Tanzkurse: Kontakt zu Jessicas Tanzschule (auch fest auf angebot.html eingetragen)
  const KURS_KONTAKT = "https://www.dance-with-jessi.de/kontakt/";

  // Bei Kursen als Serie: „Abend 2 von 6“, sonst die eingetragene Anzahl Abende
  function abendText(t) {
    if (t.art !== "kurs") return "";
    if (t.serie) {
      const serie = termine.filter((x) => x.serie === t.serie);
      if (serie.length > 1) return T().abendVon(serie.indexOf(t) + 1, serie.length);
    }
    const n = Number(t.abende);
    return Number.isInteger(n) && n > 0 ? T().abende(n) : "";
  }

  function infoChips(t) {
    const chips = [];
    if (t.art === "kurs" && t.niveau) chips.push(`<span class="info-chip"><span class="ic ic-niveau" aria-hidden="true"></span>${esc(tr(t.niveau))}</span>`);
    const abend = abendText(t);
    if (abend) chips.push(`<span class="info-chip"><span class="ic ic-cal" aria-hidden="true"></span>${esc(abend)}</span>`);
    if (t.preis) chips.push(`<span class="info-chip"><span class="ic ic-geld" aria-hidden="true"></span>${esc(tr(t.preis))}</span>`);
    if (t.awareness === true) chips.push(`<span class="info-chip awareness"><span class="ic ic-herz" aria-hidden="true"></span>${esc(T().awJa)}</span>`);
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
          ${link ? `<p><a class="mehr-link" href="${esc(link)}" target="_blank" rel="noopener"><span class="ic ic-link" aria-hidden="true"></span>${esc(T().seite)}</a></p>` : ""}
          ${t.art === "kurs" && t.date >= heute ? `<p><a class="mehr-link" href="${KURS_KONTAKT}" target="_blank" rel="noopener"><span class="ic ic-post" aria-hidden="true"></span>${esc(T().kursKontakt)} <span aria-hidden="true">↗</span></a></p>` : ""}
          ${mitKalender ? `<div class="cal-add">
            <button type="button" class="cal-add-btn" data-ics="${t.id}"><span class="ic ic-cal" aria-hidden="true"></span>${esc(T().ics)}</button>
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
            ${t.date >= heute ? `<button type="button" class="cal-add-btn" data-ics="${t.id}"><span class="ic ic-cal" aria-hidden="true"></span>${esc(T().ics)}</button>` : ""}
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

  // Eingeklappter Block. Was jemand aufgeklappt hat, bleibt offen, wenn die Liste neu gebaut wird
  // (Filter, Sprache, frisch geladene Termine).
  const offen = new Set();
  const klappBlock = (schluessel, klasse, text, eintraege) => `
      <li class="${klasse}">
        <details data-block="${schluessel}"${offen.has(schluessel) ? " open" : ""}>
          <summary>${esc(text)} (${eintraege.length})</summary>
          <ul class="event-list">${eintraege.map(terminZeile).join("")}</ul>
        </details>
      </li>`;
  // „toggle“ steigt nicht auf, deshalb wird es schon auf dem Weg nach unten abgefangen
  liste.addEventListener("toggle", (ev) => {
    const block = ev.target.dataset && ev.target.dataset.block;
    if (!block || !ev.target.isConnected) return;
    if (ev.target.open) offen.add(block); else offen.delete(block);
  }, true);

  // Spätere Monate: je Monat ein eingeklappter Block, damit die Seite kurz bleibt
  function monatsBloecke(spaeter) {
    const monate = new Map();
    spaeter.forEach((t) => {
      const schluessel = t.date.getFullYear() + "-" + (t.date.getMonth() + 1);
      if (!monate.has(schluessel)) monate.set(schluessel, []);
      monate.get(schluessel).push(t);
    });
    return [...monate].map(([schluessel, eintraege]) => {
      const d = eintraege[0].date;
      const name = T().monate[d.getMonth()];
      return klappBlock(schluessel, "vorbei-block monat-block", name[0].toUpperCase() + name.slice(1) + " " + d.getFullYear(), eintraege);
    }).join("");
  }

  // ---------- Liste: dieser Monat offen, spätere Monate und schon Vorbeies eingeklappt ----------
  function renderListe() {
    // Der nächste Termin steht schon groß oben und wird hier nicht wiederholt. Verglichen wird
    // genau dieser Termin: Passt er nicht zum Filter, fehlt in der Liste deshalb nichts.
    const oben = naechsterTermin();
    const kommend = termine.filter((t) => aktiv.has(t.art) && t.date >= heute && t !== oben);
    const monatsAnfang = new Date(heute.getFullYear(), heute.getMonth(), 1);
    const vorbei = termine.filter((t) => aktiv.has(t.art) && t.date < heute && t.date >= monatsAnfang);
    const naechsterMonat = new Date(heute.getFullYear(), heute.getMonth() + 1, 1);
    let html = kommend.filter((t) => t.date < naechsterMonat).map(terminZeile).join("")
      + monatsBloecke(kommend.filter((t) => t.date >= naechsterMonat));
    if (!kommend.length) {
      const gefiltert = aktiv.size < Object.keys(ARTEN).length;
      const text = ladeFehler ? T().fehler
        : !geladen ? ""
        : !oben ? T().leer               // es gibt gar keinen kommenden Termin
        : gefiltert ? T().leerAuswahl    // nur in dieser Auswahl gibt es keinen weiteren
        : "";                            // der einzige Termin steht oben
      html = text ? `<li class="empty">${esc(text)}</li>` : "";
    }
    // Überschrift nur, wenn darunter auch kommende Termine oder ein Hinweis dazu stehen
    document.getElementById("liste-titel").hidden = !!oben || !html;
    document.getElementById("liste-titel-weitere").hidden = !oben || !html;
    if (vorbei.length) {
      html += klappBlock("vorbei", "vorbei-block", T().vorbeiMonat, vorbei.slice().reverse());
    }
    liste.innerHTML = html;
    document.getElementById("termine").hidden = !html;
  }

  // ---------- Detailfenster (auch für vergangene Termine) ----------
  const dialog = document.getElementById("termin-dialog");

  // Wachsen: Die angetippte Karte bzw. der Kalendertag wird zum Fenster und beim Schließen
  // wieder zurück (View Transitions). Der Browser verbindet dabei zwei Bilder, die nacheinander
  // denselben Namen tragen. Aussehen und Dauer stehen in style.css unter „tk-termin“.
  // Kann der Browser das nicht oder ist „Bewegung reduzieren“ an, blendet das Fenster nur ein.
  const WACHS_NAME = "tk-termin";
  const wenigBewegung = window.matchMedia("(prefers-reduced-motion: reduce)");
  let herkunft = null; // Karte oder Tag, aus dem das Fenster gewachsen ist
  let wechselNr = 0;   // nur der neueste Wechsel darf Namen vergeben und aufräumen

  function imBild(el) {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight;
  }
  const kannWachsen = (el) =>
    typeof document.startViewTransition === "function" && !wenigBewegung.matches && imBild(el);

  function wachse(von, nach, aendern) {
    const nr = ++wechselNr;
    [herkunft, dialog, von, nach].forEach((el) => { if (el) el.style.viewTransitionName = ""; });
    von.style.viewTransitionName = WACHS_NAME;
    const wechsel = document.startViewTransition(() => {
      von.style.viewTransitionName = "";
      aendern();
      if (nr === wechselNr) nach.style.viewTransitionName = WACHS_NAME;
    });
    const fertig = () => { if (nr === wechselNr) nach.style.viewTransitionName = ""; };
    wechsel.ready.catch(() => {}); // übersprungen, z. B. durch schnelles Tippen: Fenster ist trotzdem da
    wechsel.finished.then(fertig, fertig);
  }

  // fuellen() schreibt den Inhalt ins Fenster, el ist die angetippte Karte bzw. der Tag
  function oeffneFenster(fuellen, el) {
    const auf = () => { fuellen(); if (!dialog.open) dialog.showModal(); };
    const waechst = kannWachsen(el);
    dialog.classList.toggle("waechst", waechst); // schaltet das einfache Einblenden aus
    if (waechst) wachse(el, dialog, auf); else auf();
    herkunft = el || null;
  }

  function schliesseFenster() {
    if (!dialog.open) return;
    if (kannWachsen(herkunft)) wachse(dialog, herkunft, () => dialog.close());
    else dialog.close();
  }

  function oeffneDetails(t, el) {
    if (!dialog || typeof dialog.showModal !== "function") { zeige(t.id); return; }
    oeffneFenster(() => {
      const inhalt = document.getElementById("dialog-inhalt");
      inhalt.className = "dialog-inhalt type-" + t.art;
      inhalt.innerHTML = terminInhalt(t, t.date >= heute);
      tnVorbereiten(inhalt);
    }, el);
  }
  if (dialog) {
    dialog.querySelector(".dialog-zu").addEventListener("click", schliesseFenster);
    // Klick neben das Fenster schließt es
    dialog.addEventListener("click", (ev) => { if (ev.target === dialog) schliesseFenster(); });
    // Esc-Taste bzw. Zurück-Geste
    dialog.addEventListener("cancel", (ev) => {
      if (ev.target !== dialog || !ev.cancelable) return;
      ev.preventDefault();
      schliesseFenster();
    });
  }

  // Ganzer Tag angetippt: ein Termin → Details, mehrere → alle untereinander
  function oeffneTag(liste, el) {
    if (liste.length === 1) { oeffneDetails(liste[0], el); return; }
    if (!dialog || typeof dialog.showModal !== "function") { zeige(liste[0].id); return; }
    oeffneFenster(() => {
      const inhalt = document.getElementById("dialog-inhalt");
      inhalt.className = "dialog-inhalt type-" + liste[0].art;
      inhalt.innerHTML = liste.map((t) =>
        `<div class="dialog-termin type-${t.art}">${terminInhalt(t, t.date >= heute)}</div>`).join("");
      tnVorbereiten(inhalt);
    }, el);
  }

  // ---------- Nächster Termin (ganz oben) ----------
  const naechsterBox = document.getElementById("naechster");
  // Unabhängig vom Filter: oben steht immer der wirklich nächste Termin
  function naechsterTermin() { return termine.find((x) => x.date >= heute); }
  function renderNaechster() {
    if (!naechsterBox) return;
    const t = naechsterTermin();
    if (!t) { naechsterBox.hidden = true; return; }
    const tage = Math.round((t.date - heute) / 86400000);
    const wann = tage === 0 ? T().heute : tage === 1 ? T().morgen : T().nochTage(tage);
    naechsterBox.className = "naechster type-" + t.art;
    // Das vollständige Datum steht auch im Text daneben, deshalb wird das große nicht vorgelesen
    document.getElementById("naechster-datum").innerHTML = `
      <div class="karte-datum" aria-hidden="true">
        <span class="karte-tag">${t.date.getDate()}</span>
        <span class="karte-monat">${esc(T().monate[t.date.getMonth()])}<small>${esc(T().tageLang[t.date.getDay()])}</small></span>
      </div>
      <span class="naechster-wann">${esc(wann)}</span>`;
    document.getElementById("naechster-inhalt").innerHTML = `
      <span class="badge">${esc(artName(t.art))}</span>
      <h3>${esc(tr(t.titel))}</h3>
      <div class="event-meta">${esc(datumText(t.date))} · ${esc(T().zeit(t.beginn, t.ende))} · ${ortLink(t)}</div>
      ${infoChips(t)}
      ${tnBlock(t)}
      <div class="cal-add">
        <button type="button" class="cal-add-btn naechster-details" data-details="${t.id}">${esc(T().detailsAblauf)}</button>
        <button type="button" class="cal-add-btn" data-ics="${t.id}"><span class="ic ic-cal" aria-hidden="true"></span>${esc(T().ics)}</button>
      </div>`;
    naechsterBox.hidden = false;
  }

  // ---------- Teilnahme: „Interessiert“ und „Bin dabei“ ----------
  // Knöpfe, Zahlen und Texte stehen in assets/teilnahme-knoepfe.js (auch für „Angebot“).
  // Fehlt die Datei, bleiben die Knöpfe einfach weg – der Kalender funktioniert trotzdem.
  const TN = window.TKTeilnahme || { merke() {}, block: () => "", vorbereiten() {} };
  const tnBlock = (t, kurz) => TN.block(t, kurz);
  const tnVorbereiten = (bereich) => TN.vorbereiten(bereich);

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
    if (t.preis) teile.push("", /^eintritt|^kostenlos/i.test(t.preis) ? tr(t.preis) : (t.art === "kurs" ? T().icsPreis : T().icsEintritt) + t.preis);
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
    if (ev.target.closest("[data-tn-wahl]")) return; // erledigt teilnahme-knoepfe.js
    const det = ev.target.closest("[data-details]");
    if (det) {
      const t = termine.find((x) => x.id === det.dataset.details);
      if (t) oeffneDetails(t, det.closest(".event-item, .naechster"));
      return;
    }
    const btn = ev.target.closest("[data-ics]");
    if (!btn) return;
    const t = termine.find((x) => x.id === btn.dataset.ics);
    if (t) kalenderDatei(t);
  });

  function zeige(id) {
    // Der nächste Termin steht nicht in der Liste, sondern oben
    const oben = naechsterTermin();
    const el = document.getElementById(id) || (oben && oben.id === id ? naechsterBox : null);
    if (!el) return;
    const block = el.closest("details");
    if (block) block.open = true;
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

  import("./daten.js?v=5")
    .then((m) => m.ladeTermine())
    .catch(ausDatei)
    .then(uebernehmen)
    .catch(() => { ladeFehler = true; })
    .finally(render);
})();
