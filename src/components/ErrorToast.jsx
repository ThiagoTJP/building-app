// src/components/ErrorToast.jsx
// Aviso breve cuando algo falla (guardar, cargar datos, iniciar sesión)
import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { onAppError } from "../data/sync";

export function ErrorToast() {
  const [error, setError] = useState(null); // { message } — objeto nuevo en cada aviso, reinicia el tiempo

  useEffect(() => onAppError((message) => setError({ message })), []);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 7000);
    return () => clearTimeout(t);
  }, [error]);

  if (!error) return null;
  return (
    <div className="error-toast" role="alert">
      <span>{error.message}</span>
      <button className="btn-icon" onClick={() => setError(null)} aria-label="Cerrar aviso"><X size={16} /></button>
    </div>
  );
}
