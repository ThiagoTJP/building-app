// src/hooks/useAuth.js
import { useState, useEffect } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { auth, provider } from "../firebase";
import { GUEST_UID } from "../data/guestStore";

const GUEST_KEY  = "guest_mode";
const GUEST_USER = { uid: GUEST_UID, isGuest: true, displayName: "Invitado" };

export function useAuth() {
  const [user, setUser]       = useState(undefined); // undefined = cargando
  const [guest, setGuest]     = useState(() => localStorage.getItem(GUEST_KEY) === "true");
  const [loading, setLoading] = useState(true);

  const setGuestMode = (on) => {
    if (on) localStorage.setItem(GUEST_KEY, "true");
    else    localStorage.removeItem(GUEST_KEY);
    setGuest(on);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (u) setGuestMode(false); // una cuenta real reemplaza al modo invitado
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, []);

  const login        = () => signInWithPopup(auth, provider);
  const enterAsGuest = () => setGuestMode(true);
  const logout       = () => (user ? signOut(auth) : setGuestMode(false));

  return { user: user ?? (guest ? GUEST_USER : null), loading, login, logout, enterAsGuest };
}
