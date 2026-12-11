(function () {
  "use strict";

  const ARTEN = {
    salsa:  { name: "Salsa Abend" },
    fiesta: { name: "Fiesta Latina" },
    kurs:   { name: "Tanzkurs" },
    extern: { name: "Externe Veranstaltung" }
  };

  const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli",
    "August", "September", "Oktober", "November", "Dezember"];
  const MONATE_KURZ = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const TAGE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
  const TAGE_LANG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];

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
      .map((t, i) => ({ ...t, id: "termin-" + i, date: parse(t.datum) }))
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
  Object.entries(ARTEN).forEach(([id, art]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip type-" + id;
    b.setAttribute("aria-pressed", "true");
    b.innerHTML = `<span class="dot"></span>${esc(art.name)}`;
    b.addEventListener("click", () => {
      if (aktiv.has(id)) aktiv.delete(id); else aktiv.add(id);
      b.setAttribute("aria-pressed", aktiv.has(id) ? "true" : "false");
      render();
    });
    legende.appendChild(b);
  });

  // ---------- Monatsansicht ----------
  function renderKalender() {
    titel.textContent = `${MONATE[ansicht.getMonth()]} ${ansicht.getFullYear()}`;
    grid.innerHTML = TAGE.map((t) => `<div class="cal-dow">${t}</div>`).join("");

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

      (proTag[key(d)] || []).forEach((t) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "cal-event type-" + t.art;
        b.title = `${t.titel} · ${t.beginn} Uhr · ${t.ort}`;
        b.textContent = `${t.beginn} ${t.titel}`;
        if (t.date < heute) b.classList.add("vorbei");
        b.addEventListener("click", () => oeffneDetails(t));
        zelle.appendChild(b);
      });
      grid.appendChild(zelle);
    }
  }

  // ---------- Darstellung eines Termins ----------
  const sichererLink = (u) => (/^https?:\/\/[^\s"<>]+$/i.test(u || "") ? u : "");

  function infoChips(t) {
    const chips = [];
    if (t.preis) chips.push(`<span class="info-chip">💶 ${esc(t.preis)}</span>`);
    if (t.awareness === true) chips.push(`<span class="info-chip awareness">💜 Awareness-Team vor Ort</span>`);
    if (t.awareness === false) chips.push(`<span class="info-chip">Kein Awareness-Team</span>`);
    return chips.length ? `<div class="info-chips">${chips.join("")}</div>` : "";
  }

  function terminInhalt(t, mitKalender) {
    const link = sichererLink(t.link);
    const titel = link
      ? `<a class="titel-link" href="${esc(link)}" target="_blank" rel="noopener">${esc(t.titel)} <span aria-hidden="true">↗</span></a>`
      : esc(t.titel);
    return `
          <span class="badge">${esc(ARTEN[t.art].name)}</span>${t.date < heute ? ' <span class="badge vorbei-badge">vorbei</span>' : ""}
          <h3>${titel}</h3>
          <div class="event-meta">
            ${TAGE_LANG[t.date.getDay()]}, ${t.date.getDate()}. ${MONATE[t.date.getMonth()]} ${t.date.getFullYear()} ·
            ${t.ende ? esc(t.beginn) + "–" + esc(t.ende) : "ab " + esc(t.beginn)} Uhr · ${esc(t.ort)}
          </div>
          ${infoChips(t)}
          ${Array.isArray(t.ablauf) && t.ablauf.length ? `<ul class="ablauf">${t.ablauf.map(([zeit, was]) =>
            `<li><span class="zeit">${esc(zeit)}</span><span>${esc(was)}</span></li>`).join("")}</ul>` : ""}
          ${t.beschreibung ? `<p class="beschreibung">${esc(t.beschreibung)}</p>` : ""}
          ${link ? `<p><a class="mehr-link" href="${esc(link)}" target="_blank" rel="noopener">🔗 Zur Seite der Veranstaltung</a></p>` : ""}
          ${mitKalender ? `<div class="cal-add">
            <button type="button" class="cal-add-btn" data-ics="${t.id}">📅 In Kalender speichern</button>
            <a class="cal-add-btn" href="${esc(googleLink(t))}" target="_blank" rel="noopener">Google Kalender</a>
          </div>` : ""}`;
  }

  const terminZeile = (t) => `
      <li class="event-item type-${t.art}${t.date < heute ? " ist-vorbei" : ""}" id="${t.id}">
        <div class="event-date">
          <span class="d">${t.date.getDate()}</span>
          <span class="m">${MONATE_KURZ[t.date.getMonth()]}</span>
        </div>
        <div>${terminInhalt(t, t.date >= heute)}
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
        ? `<li class="empty">Die Termine konnten gerade nicht geladen werden. Bitte lade die Seite neu.</li>`
        : `<li class="empty">Aktuell sind keine kommenden Termine eingetragen.</li>`;
    }
    if (vorbei.length) {
      html += `
      <li class="vorbei-block">
        <details>
          <summary>Diesen Monat schon vorbei (${vorbei.length})</summary>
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
    dialog.showModal();
  }
  if (dialog) {
    dialog.querySelector(".dialog-zu").addEventListener("click", () => dialog.close());
    // Klick neben das Fenster schließt es
    dialog.addEventListener("click", (ev) => { if (ev.target === dialog) dialog.close(); });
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
      teile.push("Ablauf:", ...t.ablauf.map(([z, w]) => (z ? z + " " : "") + w));
    }
    if (t.preis) teile.push("", /^eintritt/i.test(t.preis) ? t.preis : "Eintritt: " + t.preis);
    if (t.awareness === true) teile.push("Awareness-Team vor Ort");
    if (t.beschreibung) teile.push("", t.beschreibung);
    if (sichererLink(t.link)) teile.push("", "Mehr Infos: " + t.link);
    teile.push("", "Alle Termine: " + location.href.split("#")[0].replace(/[^/]*$/, ""));
    return teile.join("\n").trim();
  }

  function googleLink(t) {
    const { start, ende } = zeitraum(t);
    const q = new URLSearchParams({
      action: "TEMPLATE", text: t.titel, dates: start + "/" + ende,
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
      "SUMMARY:" + txt(t.titel), "LOCATION:" + txt(t.ort), "DESCRIPTION:" + txt(beschreibungText(t)),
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

  function render() { renderKalender(); renderListe(); }

  document.getElementById("cal-prev").addEventListener("click", () => {
    ansicht = new Date(ansicht.getFullYear(), ansicht.getMonth() - 1, 1); renderKalender();
  });
  document.getElementById("cal-next").addEventListener("click", () => {
    ansicht = new Date(ansicht.getFullYear(), ansicht.getMonth() + 1, 1); renderKalender();
  });
  document.getElementById("cal-today").addEventListener("click", () => {
    ansicht = new Date(heute.getFullYear(), heute.getMonth(), 1); renderKalender();
  });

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
