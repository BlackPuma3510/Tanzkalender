/*
 * Sprachen: Deutsch, Englisch, Spanisch
 * ------------------------------------------------------------
 * Texte auf den Seiten stehen als
 *   <span data-lang="de">…</span><span data-lang="en">…</span><span data-lang="es">…</span>
 * nebeneinander; per CSS wird nur die aktive Sprache angezeigt (html lang="…").
 * Dieses Skript wird im <head> geladen, damit die richtige Sprache sofort erscheint.
 * Wahl der Sprache: ?lang=en im Link > zuletzt gewählte Sprache > Sprache des Geräts > Deutsch.
 */
(function () {
  "use strict";
  const SPRACHEN = ["de", "en", "es"];

  function ermitteln() {
    let l = null;
    try { l = new URLSearchParams(location.search).get("lang"); } catch (e) { /* ignorieren */ }
    if (!SPRACHEN.includes(l)) { try { l = localStorage.getItem("tk-sprache"); } catch (e) { /* ignorieren */ } }
    if (!SPRACHEN.includes(l)) {
      const geraet = (navigator.languages && navigator.languages[0]) || navigator.language || "de";
      l = geraet.slice(0, 2).toLowerCase();
    }
    return SPRACHEN.includes(l) ? l : "de";
  }

  // Seitentitel je Sprache (Schlüssel = Dateiname)
  const TITEL = {
    "index":       ["Kalender", "Calendar", "Calendario"],
    "angebot":     ["Angebot", "What we offer", "Nuestra oferta"],
    "team":        ["Über uns", "About us", "Sobre nosotros"],
    "neu":         ["Neu hier?", "New here?", "¿Primera vez?"],
    "kontakt":     ["Kontakt", "Contact", "Contacto"],
    "impressum":   ["Impressum", "Legal notice", "Aviso legal"],
    "datenschutz": ["Datenschutz", "Privacy", "Privacidad"],
    "404":         ["Seite nicht gefunden", "Page not found", "Página no encontrada"]
  };
  const NAME = ["Latin-Tanzkalender Bayreuth und Umgebung", "Latin-Tanzkalender Bayreuth – Latin dance calendar", "Latin-Tanzkalender Bayreuth – calendario de baile latino"];

  function setzeTitel(l) {
    const seite = document.documentElement.dataset.seite ||
      (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "") || "index";
    const t = TITEL[seite];
    if (t) document.title = t[SPRACHEN.indexOf(l)] + " – " + NAME[SPRACHEN.indexOf(l)];
  }

  function setze(l, merken) {
    if (!SPRACHEN.includes(l)) return;
    document.documentElement.lang = l;
    window.TK_SPRACHE = l;
    if (merken) { try { localStorage.setItem("tk-sprache", l); } catch (e) { /* ignorieren */ } }
    setzeTitel(l);
    document.querySelectorAll(".sprache-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.sprache === l)));
    document.dispatchEvent(new CustomEvent("tk-sprache", { detail: l }));
  }

  // Ohne diese Zeile zeigt Safari auf dem iPhone beim Antippen keine :active-Zustände
  document.addEventListener("touchstart", function () {}, { passive: true });

  window.TK_SPRACHE = ermitteln();
  document.documentElement.lang = window.TK_SPRACHE;
  window.tkSetzeSprache = (l) => setze(l, true);

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".sprache-btn").forEach((b) => b.addEventListener("click", () => setze(b.dataset.sprache, true)));
    setze(window.TK_SPRACHE, false);
  });
})();
