/*
 * Team-Bereich: Termin-Assistent
 * ------------------------------------------------------------
 * Fragt Schritt für Schritt alle Angaben zu einem Termin ab und
 * speichert sie direkt in assets/termine.json im GitHub-Repository.
 * GitHub Pages veröffentlicht die Änderung danach automatisch.
 */
(function () {
  "use strict";

  const CONFIG = {
    owner: "BlackPuma3510",
    repo: "Tanzkalender",
    branch: "main",
    pfad: "assets/termine.json"
  };

  const ARTEN = {
    salsa:  { name: "Salsa Abend",           beginn: "21:00", standardAblauf: true },
    fiesta: { name: "Fiesta Latina",         beginn: "21:00", standardAblauf: true },
    kurs:   { name: "Tanzkurs",              beginn: "19:00", standardAblauf: false },
    extern: { name: "Externe Veranstaltung", beginn: "20:00", standardAblauf: false }
  };

  const TAGE_KURZ = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  const TEAM = ["Sven", "Jessica", "Jonny"];

  // ---------- Hilfsfunktionen ----------
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const heuteISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const datumLang = (s) => { const d = parse(s); return `${TAGE_KURZ[d.getDay()]}, ${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; };
  const datumKurz = (s) => { const d = parse(s); return `${TAGE_KURZ[d.getDay()]} ${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`; };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const speicher = {
    get(k) { try { return localStorage.getItem(k) ?? sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v, dauerhaft) {
      try { (dauerhaft ? localStorage : sessionStorage).setItem(k, v); } catch (e) { /* ignorieren */ }
    },
    clear() {
      try { ["tk-token", "tk-name"].forEach((k) => { localStorage.removeItem(k); sessionStorage.removeItem(k); }); } catch (e) { /* ignorieren */ }
    }
  };

  // UTF-8-sicheres Base64
  function zuBase64(text) {
    const bytes = new TextEncoder().encode(text);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function ausBase64(b64) {
    const bin = atob(b64.replace(/\s/g, ""));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  // ---------- GitHub ----------
  let token = null;
  let name = null;

  async function gh(pfad, optionen = {}) {
    const r = await fetch("https://api.github.com" + pfad, {
      ...optionen,
      cache: "no-store",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer " + token,
        ...(optionen.body ? { "Content-Type": "application/json" } : {})
      }
    });
    if (!r.ok) {
      const fehler = new Error("GitHub " + r.status);
      fehler.status = r.status;
      throw fehler;
    }
    return r.json();
  }

  async function ladeDaten() {
    const antwort = await gh(`/repos/${CONFIG.owner}/${CONFIG.repo}/contents/${CONFIG.pfad}?ref=${CONFIG.branch}&t=${Date.now()}`);
    const daten = JSON.parse(ausBase64(antwort.content));
    if (!Array.isArray(daten.termine)) daten.termine = [];
    if (!Array.isArray(daten.ablaufStandard)) daten.ablaufStandard = [];
    return { daten, sha: antwort.sha };
  }

  // Lädt die aktuelle Datei, wendet die Änderung an und speichert.
  // Hat jemand anderes gleichzeitig gespeichert, wird es einmal neu versucht.
  async function aendern(aenderung, nachricht) {
    for (let versuch = 0; versuch < 2; versuch++) {
      const { daten, sha } = await ladeDaten();
      aenderung(daten);
      daten.termine.sort((a, b) => (a.datum + (a.beginn || "")).localeCompare(b.datum + (b.beginn || "")));
      try {
        await gh(`/repos/${CONFIG.owner}/${CONFIG.repo}/contents/${CONFIG.pfad}`, {
          method: "PUT",
          body: JSON.stringify({
            message: `${nachricht} (von ${name})`,
            content: zuBase64(JSON.stringify(daten, null, 2) + "\n"),
            sha,
            branch: CONFIG.branch
          })
        });
        return;
      } catch (e) {
        if ((e.status === 409 || e.status === 422) && versuch === 0) continue;
        throw e;
      }
    }
  }

  // ---------- Anmeldung ----------
  async function pruefeToken() {
    const repo = await gh(`/repos/${CONFIG.owner}/${CONFIG.repo}`);
    if (!repo.permissions || !repo.permissions.push) {
      const e = new Error("keine Schreibrechte"); e.status = 403; throw e;
    }
  }

  function zeigeLogin(meldung) {
    $("login").hidden = false;
    $("assistent").hidden = true;
    $("login-fehler").textContent = meldung || "";
  }

  async function starteAssistent() {
    $("login").hidden = true;
    $("assistent").hidden = false;
    $("wer").textContent = name;
    $("chat").innerHTML = "";
    bot(`Hallo ${name}! 👋 Ich bin euer Termin-Assistent.`);
    hauptmenue();
  }

  $("login-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const n = $("login-name").value.trim();
    const t = $("login-token").value.trim();
    if (!n || !t) { $("login-fehler").textContent = "Bitte Name und Zugangsschlüssel eingeben."; return; }
    $("login-fehler").textContent = "Prüfe Zugang …";
    token = t; name = n;
    try {
      await pruefeToken();
      const dauerhaft = $("login-merken").checked;
      speicher.set("tk-token", t, dauerhaft);
      speicher.set("tk-name", n, dauerhaft);
      $("login-token").value = "";
      starteAssistent();
    } catch (e) {
      token = null;
      $("login-fehler").textContent = e.status === 401
        ? "Der Zugangsschlüssel ist ungültig oder abgelaufen."
        : e.status === 403 || e.status === 404
          ? "Dieser Zugangsschlüssel hat keine Schreibrechte für den Tanzkalender."
          : "Keine Verbindung zu GitHub. Bitte prüfe deine Internetverbindung.";
    }
  });

  $("logout").addEventListener("click", () => {
    speicher.clear(); token = null; name = null;
    zeigeLogin("Du bist abgemeldet.");
  });

  // ---------- Chat-Oberfläche ----------
  const chat = $("chat");
  const eingabe = $("eingabe");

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
    const art = ARTEN[t.art];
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
    if (e && e.status === 401) return "Dein Zugangsschlüssel ist ungültig oder abgelaufen. Bitte melde dich neu an.";
    if (e && (e.status === 403 || e.status === 404)) return "Keine Berechtigung zum Speichern. Bitte prüfe deinen Zugangsschlüssel.";
    return "Das hat leider nicht geklappt – bitte prüfe deine Internetverbindung und versuche es nochmal.";
  }

  // ---------- Abläufe ----------
  async function hauptmenue() {
    const wahl = await frage("Was möchtest du tun?", {
      knoepfe: [
        { label: "➕ Neuen Termin eintragen", wert: "neu" },
        { label: "✏️ Termin ändern", wert: "aendern" },
        { label: "🗑️ Termin löschen", wert: "loeschen" }
      ]
    });
    try {
      if (wahl === "neu") await neuerTermin();
      else if (wahl === "aendern") await terminAendern();
      else if (wahl === "loeschen") await terminLoeschen();
    } catch (e) {
      bot("⚠️ " + fehlerMeldung(e));
    }
    hauptmenue();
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

    // Einheitliche Reihenfolge der Felder in der Datei
    const sauber = { datum: t.datum, beginn: t.beginn };
    if (t.ende) sauber.ende = t.ende;
    Object.assign(sauber, { art: t.art, titel: t.titel, ort: t.ort });
    if (t.ablauf && t.ablauf.length) sauber.ablauf = t.ablauf;
    if (t.beschreibung) sauber.beschreibung = t.beschreibung;
    return sauber;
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
    bot(`✅ ${esc(text)}<br>In ca. 1–2 Minuten ist es auf der Seite für alle sichtbar. <a href="index.html" target="_blank" rel="noopener">Kalender öffnen</a>`, true);
  }

  async function warte(text, aufgabe) {
    const hinweis = bot(text);
    hinweis.classList.add("laedt");
    try { return await aufgabe(); } finally { hinweis.classList.remove("laedt"); }
  }

  async function neuerTermin() {
    const { daten } = await warte("Einen Moment, ich lade die aktuellen Termine …", ladeDaten);
    const t = await bestaetigen(await terminAbfragen(null, daten), daten);
    if (!t) return;
    await warte("Speichere …", () => aendern((d) => d.termine.push(t),
      `Termin eingetragen: ${t.titel} am ${datumLang(t.datum)}`));
    erfolg(`Gespeichert: „${t.titel}“ am ${datumLang(t.datum)}.`);
  }

  async function terminWaehlen(daten, frageText) {
    const heute = heuteISO();
    const kommend = daten.termine.filter((t) => t.datum >= heute);
    if (!kommend.length) { bot("Es sind keine kommenden Termine eingetragen."); return null; }
    const wahl = await frage(frageText, {
      knoepfe: kommend.map((t) => ({
        label: `${datumKurz(t.datum)} · ${t.titel}`, wert: t
      })).concat([{ label: "↩︎ Zurück", wert: null, klasse: "leise" }])
    });
    return wahl;
  }

  const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function ersetze(daten, original, neu) {
    const i = daten.termine.findIndex((x) => gleich(x, original));
    if (i < 0) { const e = new Error("nicht gefunden"); e.nichtGefunden = true; throw e; }
    if (neu) daten.termine[i] = neu; else daten.termine.splice(i, 1);
  }

  async function terminAendern() {
    const { daten } = await warte("Einen Moment, ich lade die aktuellen Termine …", ladeDaten);
    const original = await terminWaehlen(daten, "Welchen Termin möchtest du ändern?");
    if (!original) return;
    bot("Ich gehe die Angaben mit dir durch – bei jeder Frage ist der bisherige Wert schon eingetragen.");
    const t = await bestaetigen(await terminAbfragen(original, daten), daten);
    if (!t) return;
    try {
      await warte("Speichere …", () => aendern((d) => ersetze(d, original, t),
        `Termin geändert: ${t.titel} am ${datumLang(t.datum)}`));
    } catch (e) {
      if (e.nichtGefunden) { bot("⚠️ Der Termin wurde inzwischen von jemand anderem geändert oder gelöscht. Bitte nochmal von vorne."); return; }
      throw e;
    }
    erfolg(`Geändert: „${t.titel}“ am ${datumLang(t.datum)}.`);
  }

  async function terminLoeschen() {
    const { daten } = await warte("Einen Moment, ich lade die aktuellen Termine …", ladeDaten);
    const original = await terminWaehlen(daten, "Welchen Termin möchtest du löschen?");
    if (!original) return;
    const ok = await frage("Diesen Termin wirklich löschen?" + vorschau(original), {
      html: true,
      knoepfe: [{ label: "🗑️ Ja, löschen", wert: true, klasse: "gefahr" }, { label: "Nein, behalten", wert: false }]
    });
    if (!ok) { bot("Okay, der Termin bleibt."); return; }
    try {
      await warte("Lösche …", () => aendern((d) => ersetze(d, original, null),
        `Termin gelöscht: ${original.titel} am ${datumLang(original.datum)}`));
    } catch (e) {
      if (e.nichtGefunden) { bot("⚠️ Der Termin wurde inzwischen schon geändert oder gelöscht."); return; }
      throw e;
    }
    erfolg(`Gelöscht: „${original.titel}“ am ${datumLang(original.datum)}.`);
  }

  // ---------- Start ----------
  const liste = $("team-namen");
  TEAM.forEach((n) => { const o = document.createElement("option"); o.value = n; liste.appendChild(o); });

  token = speicher.get("tk-token");
  name = speicher.get("tk-name");
  if (token && name) {
    pruefeToken().then(starteAssistent).catch((e) => {
      if (e.status === 401 || e.status === 403 || e.status === 404) { speicher.clear(); zeigeLogin("Bitte melde dich neu an."); }
      else starteAssistent(); // z. B. kurz offline – Fehler zeigt sich beim Speichern
    });
  } else {
    zeigeLogin();
  }
})();
