/*
 * Kontaktformular – schickt die Nachricht im Hintergrund an Form.taxi,
 * damit die Besucher auf unserer Seite bleiben. Ohne JavaScript funktioniert
 * das Formular trotzdem (normales Absenden an Form.taxi).
 */
(function () {
  "use strict";
  const form = document.getElementById("kontakt-form");
  if (!form) return;
  const knopf = document.getElementById("k-senden");
  const meldung = document.getElementById("k-meldung");

  const TEXTE = {
    de: {
      sendet: "Wird gesendet …",
      ok: "Danke! Deine Nachricht ist bei uns angekommen. Wir melden uns per E-Mail bei dir.",
      fehler: "Das hat leider nicht geklappt. Versuch es bitte noch einmal oder schreib uns an tanzkalender@outlook.de.",
      fehlt: "Bitte gib deine E-Mail-Adresse und eine Nachricht ein.",
      bald: "Das Formular wird gerade eingerichtet. Schreib uns bis dahin bitte an tanzkalender@outlook.de."
    },
    en: {
      sendet: "Sending …",
      ok: "Thank you! We've received your message and will reply by email.",
      fehler: "Sorry, that didn't work. Please try again or email us at tanzkalender@outlook.de.",
      fehlt: "Please enter your email address and a message.",
      bald: "The form is being set up. Until then, please email us at tanzkalender@outlook.de."
    },
    es: {
      sendet: "Enviando …",
      ok: "¡Gracias! Hemos recibido tu mensaje y te responderemos por correo.",
      fehler: "Lo sentimos, no ha funcionado. Inténtalo de nuevo o escríbenos a tanzkalender@outlook.de.",
      fehlt: "Escribe tu correo electrónico y un mensaje.",
      bald: "Estamos preparando el formulario. Mientras tanto, escríbenos a tanzkalender@outlook.de."
    }
  };
  const t = (k) => (TEXTE[window.TK_SPRACHE] || TEXTE.de)[k];

  function zeige(text, art) {
    meldung.textContent = text;
    meldung.className = "f-meldung" + (art ? " " + art : "");
  }

  const eingerichtet = !form.action.includes("FORMULAR_CODE");
  if (!eingerichtet) {
    knopf.disabled = true;
    zeige(t("bald"), "fehler");
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!eingerichtet) { zeige(t("bald"), "fehler"); return; }
    if (!form.checkValidity()) { form.reportValidity(); zeige(t("fehlt"), "fehler"); return; }

    knopf.disabled = true;
    zeige(t("sendet"), "");
    try {
      const antwort = await fetch(form.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form)
      });
      let daten = {};
      try { daten = await antwort.json(); } catch (err) { /* keine JSON-Antwort */ }
      if (antwort.ok && daten.success) {
        form.reset();
        zeige(t("ok"), "ok");
      } else {
        zeige(t("fehler"), "fehler");
      }
    } catch (err) {
      zeige(t("fehler"), "fehler");
    } finally {
      knopf.disabled = false;
    }
  });
})();
