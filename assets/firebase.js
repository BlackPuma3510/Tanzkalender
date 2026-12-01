// Firebase-Grundeinrichtung – diese Werte sind öffentlich (kein Geheimnis).
// Geschützt werden die Daten durch die Sicherheitsregeln in der Firebase-Konsole.
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

export const app = initializeApp({
  apiKey: "AIzaSyCD87jcZSP-acIA2wQwd69cnDaWfNjsUx4",
  authDomain: "tanzkalender-163d7.firebaseapp.com",
  projectId: "tanzkalender-163d7",
  storageBucket: "tanzkalender-163d7.firebasestorage.app",
  messagingSenderId: "835054008498",
  appId: "1:835054008498:web:a53bb80b162f52cc79b1ab"
});
