/*
 * Fotos werden beim Erscheinen einmal aufgedeckt (Kopfbild und Teamfotos).
 * ------------------------------------------------------------
 * Dieses Skript wird im <head> geladen: Es setzt sofort die Klasse „fotos-aufdecken“ am <html>.
 * Nur mit dieser Klasse versteckt style.css die Fotos bis zu ihrem Auftritt. Ohne JavaScript,
 * in sehr alten Browsern und bei „Bewegung reduzieren“ sind sie deshalb einfach da.
 */
(function () {
  "use strict";
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.documentElement.classList.add("fotos-aufdecken");

  // Erst aufdecken, wenn das Foto geladen ist – aber nie länger als 3 Sekunden warten
  function wennGeladen(bild, weiter) {
    const geladen = bild.decode ? bild.decode() : Promise.resolve();
    const spaetestens = new Promise((fertig) => setTimeout(fertig, 3000));
    Promise.race([geladen, spaetestens]).then(weiter, weiter);
  }
  const zeige = (el) => el.classList.add("foto-da");

  document.addEventListener("DOMContentLoaded", () => {
    // Kopfbild: ist ein Hintergrundbild, die Adresse steht in style.css
    const kopf = document.querySelector(".site-header.mit-foto");
    if (kopf) {
      const url = /url\("?([^")]+)"?\)/.exec(getComputedStyle(kopf, "::before").backgroundImage);
      if (url) {
        const bild = new Image();
        bild.src = url[1];
        wennGeladen(bild, () => zeige(kopf));
      } else zeige(kopf);
    }

    // Teamfotos: sobald sie beim Scrollen ins Bild kommen
    const waechter = new IntersectionObserver((eintraege) => {
      eintraege.filter((e) => e.isIntersecting).forEach((e) => {
        waechter.unobserve(e.target);
        wennGeladen(e.target, () => zeige(e.target));
      });
    }, { threshold: 0.35 });
    document.querySelectorAll("img.avatar").forEach((foto) => waechter.observe(foto));
  });
})();
