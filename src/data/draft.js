// src/data/draft.js
// Entrenamiento a medio cargar. Cada cuenta (y el modo invitado) tiene el suyo en el dispositivo.

import { GUEST_UID } from "./guestStore";

const draftKey = (uid) => `wl_draft_${uid}`;

// Versiones anteriores guardaban un único borrador para todas las cuentas
const LEGACY_KEY = "wl_draft";

export function loadDraft(uid) {
  try {
    const legacy = uid === GUEST_UID ? null : localStorage.getItem(LEGACY_KEY);
    if (legacy !== null) {
      localStorage.removeItem(LEGACY_KEY);
      if (localStorage.getItem(draftKey(uid)) === null) localStorage.setItem(draftKey(uid), legacy);
    }
    return JSON.parse(localStorage.getItem(draftKey(uid)) || "null");
  } catch { return null; }
}

export function saveDraft(uid, draft) {
  try { localStorage.setItem(draftKey(uid), JSON.stringify(draft)); } catch {}
}

export const clearDraft = (uid) => localStorage.removeItem(draftKey(uid));
