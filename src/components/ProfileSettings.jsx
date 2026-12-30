// src/components/ProfileSettings.jsx
import { useUserPrefs } from "../hooks/useUserPrefs";
import { GoogleIcon } from "./AuthGate";
import { LogOut, Loader, UserCircle, ChevronRight, Zap, Hash, Tag, ChevronDown, ChevronUp, Timer, Flame, ArrowDownToLine, Minus } from "lucide-react";

function Toggle({ on, onToggle }) {
  return (
    <button
      className={`toggle-switch ${on ? "toggle-on" : ""}`}
      onClick={onToggle}
      role="switch"
      aria-checked={on}
    >
      <span className="toggle-thumb" />
    </button>
  );
}

export function ProfileSettings({ user, uid, onLogin, loggingIn, onLogout }) {
  const { prefs, setPref } = useUserPrefs(uid);

  return (
    <div className="section">
      <h2 className="section-title">Perfil</h2>

      {/* Tarjeta usuario */}
      <div className="profile-card">
        {user.photoURL && (
          <img src={user.photoURL} alt="avatar" className="profile-avatar" referrerPolicy="no-referrer" />
        )}
        {user.isGuest && <UserCircle size={40} className="auth-logo-icon" />}
        <div className="profile-info">
          <span className="profile-name">{user.displayName ?? "Usuario"}</span>
          <span className="profile-email">{user.isGuest ? "Sin cuenta" : user.email}</span>
        </div>
      </div>

      {/* Invitado: ofrecer pasar a una cuenta */}
      {user.isGuest && (
        <div className="guest-card">
          <p className="guest-card-text">
            Tus datos están solo en este dispositivo. Si borrás los datos del navegador o cambiás de celular, se pierden.
            Con Google quedan guardados en la nube y podés pasar lo que ya registraste.
          </p>
          <button className="btn-google" onClick={onLogin} disabled={loggingIn}>
            {loggingIn ? <Loader size={18} className="spin" /> : <GoogleIcon />}
            Continuar con Google
          </button>
        </div>
      )}

      {/* Preferencias */}
      <div className="prefs-section">
        <p className="prefs-section-title">Preferencias de Entrenamiento</p>

        {/* Toggle principal — Funciones Avanzadas */}
        <div className="pref-row">
          <div className="pref-row-left">
            <div className="pref-row-icon"><Zap size={16} /></div>
            <div className="pref-row-text">
              <span className="pref-row-label">Funciones Avanzadas</span>
              <span className="pref-row-hint">
                Activa métricas como RIR y tipos de serie (Calentamiento/Fallo).
              </span>
            </div>
          </div>
          <Toggle
            on={prefs.advancedTracking}
            onToggle={() => {
              const next = !prefs.advancedTracking;
              setPref("advancedTracking", next);
              // Si se desactiva el padre, apagar también los hijos
              if (!next) {
                setPref("showRIR", false);
                setPref("showSetType", false);
                setPref("autoTimer", false);
              }
            }}
          />
        </div>

        {/* Sub-toggles — solo visibles si advancedTracking está ON */}
        {prefs.advancedTracking && (
          <div className="pref-submenu">

            {/* RIR */}
            <div className="pref-row pref-subrow">
              <div className="pref-row-left">
                <div className="pref-row-icon pref-sub-icon"><Hash size={14} /></div>
                <div className="pref-row-text">
                  <span className="pref-row-label pref-sub-label">RIR (Reps In Reserve)</span>
                  <span className="pref-row-hint">
                    Registrá cuántas reps te quedaron en el tanque por serie.
                  </span>
                </div>
              </div>
              <Toggle
                on={prefs.showRIR}
                onToggle={() => setPref("showRIR", !prefs.showRIR)}
              />
            </div>

            {/* Tipo de serie */}
            <div className="pref-row pref-subrow">
              <div className="pref-row-left">
                <div className="pref-row-icon pref-sub-icon"><Tag size={14} /></div>
                <div className="pref-row-text">
                  <span className="pref-row-label pref-sub-label">Tipo de Serie</span>
                  <span className="pref-row-hint">
                    Marcá cada serie con un tipo específico.
                  </span>
                  {/* Leyenda de íconos */}
                  <div className="set-type-legend">
                    <div className="set-type-legend-item">
                      <span className="set-type-legend-icon" style={{ color: "var(--text-muted)" }}><Minus size={13} /></span>
                      <span><strong>Normal</strong> — Serie estándar.</span>
                    </div>
                    <div className="set-type-legend-item">
                      <span className="set-type-legend-icon" style={{ color: "#f97316" }}><Flame size={13} /></span>
                      <span><strong>Calentamiento</strong> — Peso bajo, antes de las series principales.</span>
                    </div>
                    <div className="set-type-legend-item">
                      <span className="set-type-legend-icon" style={{ color: "#ef4444" }}><Zap size={13} /></span>
                      <span><strong>Fallo</strong> — Llevás la serie hasta no poder más.</span>
                    </div>
                    <div className="set-type-legend-item">
                      <span className="set-type-legend-icon" style={{ color: "#3b82f6" }}><ArrowDownToLine size={13} /></span>
                      <span><strong>Drop-set</strong> — Bajás el peso y seguís sin descanso.</span>
                    </div>
                  </div>
                </div>
              </div>
              <Toggle
                on={prefs.showSetType}
                onToggle={() => setPref("showSetType", !prefs.showSetType)}
              />
            </div>

            {/* Auto-Timer */}
            <div className="pref-row pref-subrow">
              <div className="pref-row-left">
                <div className="pref-row-icon pref-sub-icon"><Timer size={14} /></div>
                <div className="pref-row-text">
                  <span className="pref-row-label pref-sub-label">Timer Automático</span>
                  <span className="pref-row-hint">
                    Al tocar "+ Serie" el timer arranca solo con el último tiempo usado
                  </span>
                </div>
              </div>
              <Toggle
                on={prefs.autoTimer}
                onToggle={() => setPref("autoTimer", !prefs.autoTimer)}
              />
            </div>

          </div>
        )}
      </div>

      {/* Cerrar sesión */}
      <button className="logout-btn" onClick={onLogout}>
        <LogOut size={16} />
        {user.isGuest ? "Salir del modo invitado" : "Cerrar sesión"}
        <ChevronRight size={16} className="logout-chevron" />
      </button>
    </div>
  );
}
