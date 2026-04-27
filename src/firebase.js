// src/firebase.js
import { initializeApp }                     from "firebase/app";
import { getFirestore, enableIndexedDbPersistence } from "firebase/firestore";
import { getAuth, GoogleAuthProvider }       from "firebase/auth";

const firebaseConfig = {
  apiKey:            "AIzaSyAnMGiy6IGuzR-F4Z0IB4loIeWRWnszOuw",
  authDomain:        "building-b21eb.firebaseapp.com",
  projectId:         "building-b21eb",
  storageBucket:     "building-b21eb.firebasestorage.app",
  messagingSenderId: "575027156686",
  appId:             "1:575027156686:web:d18f01cdb102e5785c229f",
};

const app = initializeApp(firebaseConfig);

// ── Firestore con persistencia offline ──────────────────────────────────────
export const db = getFirestore(app);

enableIndexedDbPersistence(db).catch((err) => {
  if (err.code === "failed-precondition") {
    // Múltiples pestañas abiertas — solo funciona en una a la vez
    console.warn("Offline persistence: múltiples pestañas activas.");
  } else if (err.code === "unimplemented") {
    // Browser no soporta IndexedDB
    console.warn("Offline persistence no disponible en este browser.");
  }
});

// ── Auth con Google ──────────────────────────────────────────────────────────
export const auth     = getAuth(app);
export const provider = new GoogleAuthProvider();
