// src/components/GuestImport.jsx
// Al iniciar sesión después de usar el modo invitado: ofrece pasar esos datos a la cuenta
import { useState } from "react";
import { CloudUpload, Loader } from "lucide-react";
import { readGuestData } from "../data/guestStore";
import { importGuestData } from "../data/importGuestData";

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export function GuestImport({ uid, email, onSkip }) {
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState(false);
  const [{ workouts, routines }] = useState(readGuestData);

  const handleImport = async () => {
    setSaving(true);
    setError(false);
    try {
      await importGuestData(uid); // al vaciar los datos locales, App pasa a la app
    } catch (err) {
      console.error("No se pudieron pasar los datos de invitado:", err);
      setError(true);
      setSaving(false);
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <CloudUpload size={40} className="auth-logo-icon" />
        <h2 className="section-title">¿Pasar tus datos a tu cuenta?</h2>
        <p className="auth-subtitle">
          Como invitado guardaste {plural(workouts.length, "entrenamiento", "entrenamientos")} y{" "}
          {plural(routines.length, "rutina", "rutinas")} en este dispositivo. Se van a sumar a los de {email}.
        </p>

        <button className="btn-primary full" onClick={handleImport} disabled={saving}>
          {saving && <Loader size={16} className="spin" />}
          {saving ? "Pasando datos…" : "Pasar a mi cuenta"}
        </button>
        <button className="btn-skip" onClick={onSkip} disabled={saving}>
          Ahora no
        </button>

        {error && (
          <p className="auth-error" role="alert">
            No se pudieron pasar los datos. Revisá tu conexión y probá de nuevo. No se perdió nada.
          </p>
        )}
        <p className="auth-disclaimer">
          Si elegís "Ahora no", quedan en este dispositivo y los ves entrando sin cuenta.
        </p>
      </div>
    </div>
  );
}
