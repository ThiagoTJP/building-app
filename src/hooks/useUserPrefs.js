// src/hooks/useUserPrefs.js
import { useState, useEffect } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { GUEST_UID, watchGuestData, setGuestPref } from "../data/guestStore";
import { send } from "../data/sync";

// Documento único por usuario: /users/{uid}/prefs/settings
function prefsDoc(uid) {
  return doc(db, "users", uid, "prefs", "settings");
}

// Valores por defecto
const DEFAULTS = {
  advancedTrackingEnabled: false,
  showRIR:     false,
  showSetType: false,
};

function lsGet(key, fallback) {
  const v = localStorage.getItem(key);
  if (v === null) return fallback;
  return v === "true";
}

export function useUserPrefs(uid) {
  const [prefs, setPrefs] = useState(() => ({
    advancedTracking: lsGet("adv_tracking",  false),
    showRIR:          lsGet("show_rir",      false),
    showSetType:      lsGet("show_set_type", false),
    autoTimer:        lsGet("auto_timer",    false),
  }));

  // Sync desde Firestore (cross-device) o desde el dispositivo si es invitado
  useEffect(() => {
    if (!uid) return;
    const apply = (d) => {
      const next = {
        advancedTracking: d.advancedTrackingEnabled ?? false,
        showRIR:          d.showRIR     ?? false,
        showSetType:      d.showSetType ?? false,
        autoTimer:        d.autoTimer    ?? false,
      };
      setPrefs(next);
      localStorage.setItem("adv_tracking",   String(next.advancedTracking));
      localStorage.setItem("show_rir",        String(next.showRIR));
      localStorage.setItem("show_set_type",   String(next.showSetType));
      localStorage.setItem("auto_timer",       String(next.autoTimer));
    };
    if (uid === GUEST_UID) return watchGuestData((data) => apply(data.prefs));
    return onSnapshot(prefsDoc(uid), (snap) => {
      if (snap.exists()) apply(snap.data());
    }, (err) => console.error("No se pudieron cargar las preferencias:", err));
  }, [uid]);

  // Escribir una sola preferencia
  const setPref = async (key, val) => {
    // Mapa de key → campo Firestore
    const fsKey = { advancedTracking: "advancedTrackingEnabled", showRIR: "showRIR", showSetType: "showSetType", autoTimer: "autoTimer" }[key];
    const lsKey = { advancedTracking: "adv_tracking", showRIR: "show_rir", showSetType: "show_set_type", autoTimer: "auto_timer" }[key];

    // Optimistic update
    setPrefs((prev) => ({ ...prev, [key]: val }));
    localStorage.setItem(lsKey, String(val));
    if (uid === GUEST_UID) return setGuestPref(fsKey, val);
    send(() => setDoc(prefsDoc(uid), { [fsKey]: val }, { merge: true }));
  };

  return { prefs, setPref };
}
