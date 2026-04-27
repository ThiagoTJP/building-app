// src/components/RestTimer.jsx
import { useState, useEffect, useRef, useCallback } from "react";
import { Timer, X, Play, RotateCcw, Plus, Minus } from "lucide-react";

const PRESETS = [
  { label: "45s",  secs: 45  },
  { label: "60s",  secs: 60  },
  { label: "90s",  secs: 90  },
  { label: "2min", secs: 120 },
];

export function RestTimer() {
  const [open, setOpen]           = useState(false);
  const [preset, setPreset]       = useState(90);
  const [remaining, setRemaining] = useState(null);
  const [running, setRunning]     = useState(false);
  const [customMode, setCustomMode] = useState(false);   // mostrar editor custom
  const [customMins, setCustomMins] = useState(3);       // minutos
  const [customSecs, setCustomSecs] = useState(0);       // segundos
  const intervalRef                 = useRef(null);

  // Ref para siempre tener la versión más reciente de start() sin closure stale
  const startRef = useRef(null);

  // Escuchar evento externo "start-timer" (disparado por "+ Serie")
  useEffect(() => {
    const handler = () => {
      const lastSecs = parseInt(localStorage.getItem("timer_last_secs") || "90", 10);
      if (startRef.current) startRef.current(lastSecs);
    };
    window.addEventListener("start-timer", handler);
    return () => window.removeEventListener("start-timer", handler);
  }, []); // solo se registra una vez, pero usa startRef que siempre apunta a start()

  useEffect(() => {
    if (running && remaining > 0) {
      intervalRef.current = setInterval(() => {
        setRemaining((r) => {
          if (r <= 1) {
            clearInterval(intervalRef.current);
            setRunning(false);
            if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]);
            return 0;
          }
          return r - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [running]);

  const start = (secs) => {
    clearInterval(intervalRef.current);
    setPreset(secs);
    setRemaining(secs);
    setRunning(true);
    setOpen(true);
    setCustomMode(false);
    localStorage.setItem("timer_last_secs", String(secs));
  };

  // Mantener startRef actualizado en cada render
  startRef.current = start;

  const startCustom = () => {
    const total = customMins * 60 + customSecs;
    if (total <= 0) return;
    start(total);
  };

  const reset = () => {
    clearInterval(intervalRef.current);
    setRunning(false);
    setRemaining(null);
  };

  const adjustCustom = (field, delta) => {
    if (field === "mins") {
      setCustomMins((v) => Math.max(0, Math.min(99, v + delta)));
    } else {
      setCustomSecs((v) => {
        const next = v + delta;
        if (next < 0) {
          setCustomMins((m) => Math.max(0, m - 1));
          return 55;
        }
        if (next >= 60) {
          setCustomMins((m) => Math.min(99, m + 1));
          return 0;
        }
        return next;
      });
    }
  };

  const pad      = (n) => String(n).padStart(2, "0");
  const fmt      = (s) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
  const display  = remaining !== null ? fmt(remaining) : fmt(preset);
  const finished = remaining === 0;
  const R        = 26;
  const C        = 2 * Math.PI * R;
  const arc      = C * (remaining !== null ? remaining / preset : 1);

  // Label del preset activo (puede ser uno fijo o custom)
  const isPreset  = PRESETS.some((p) => p.secs === preset);
  const presetLabel = isPreset ? null : `${pad(Math.floor(preset/60))}:${pad(preset%60)}`;

  return (
    <div className="timer-wrap">
      {/* Botón en el header */}
      <button
        className={`timer-btn ${running ? "timer-btn-running" : ""} ${finished ? "timer-btn-done" : ""}`}
        onClick={() => setOpen((v) => !v)}
        title="Temporizador de descanso"
      >
        <Timer size={16} />
        <span className="timer-btn-label">
          {running || finished ? display : "Timer"}
        </span>
      </button>

      {open && (
        <>
          <div className="timer-overlay" onClick={() => setOpen(false)} />

          <div className="timer-panel">
            <div className="timer-panel-header">
              <span className="timer-panel-title">Descanso</span>
              <button className="btn-icon" onClick={() => setOpen(false)}>
                <X size={15} />
              </button>
            </div>

            {/* Círculo de progreso */}
            <div className="timer-circle-wrap">
              <svg width="76" height="76" viewBox="0 0 76 76">
                <circle cx="38" cy="38" r={R} fill="none" stroke="var(--border)" strokeWidth="5" />
                <circle
                  cx="38" cy="38" r={R}
                  fill="none"
                  stroke={finished ? "var(--success)" : "var(--accent)"}
                  strokeWidth="5"
                  strokeDasharray={`${arc} ${C}`}
                  strokeLinecap="round"
                  transform="rotate(-90 38 38)"
                  style={{ transition: "stroke-dasharray 0.9s linear" }}
                />
              </svg>
              <span className="timer-display">
                {finished ? "¡Listo!" : display}
              </span>
            </div>

            {/* Presets fijos */}
            <div className="timer-presets">
              {PRESETS.map((p) => (
                <button
                  key={p.secs}
                  className={`pill ${preset === p.secs && !customMode ? "active" : ""}`}
                  onClick={() => { start(p.secs); }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Sección tiempo personalizado */}
            <div className="timer-custom-section">
              <button
                className="timer-custom-toggle"
                onClick={() => setCustomMode((v) => !v)}
              >
                <span>Personalizado</span>
                {presetLabel && !customMode && (
                  <span className="timer-custom-badge">{presetLabel}</span>
                )}
                <span className="timer-custom-arrow">{customMode ? "▲" : "▼"}</span>
              </button>

              {customMode && (
                <div className="timer-custom-editor">
                  {/* Minutos */}
                  <div className="timer-custom-unit">
                    <button className="timer-adj-btn" onClick={() => adjustCustom("mins", 1)}><Plus size={13} /></button>
                    <div className="timer-custom-val">
                      <span className="timer-custom-num">{pad(customMins)}</span>
                      <span className="timer-custom-label">min</span>
                    </div>
                    <button className="timer-adj-btn" onClick={() => adjustCustom("mins", -1)}><Minus size={13} /></button>
                  </div>

                  <span className="timer-custom-colon">:</span>

                  {/* Segundos */}
                  <div className="timer-custom-unit">
                    <button className="timer-adj-btn" onClick={() => adjustCustom("secs", 5)}><Plus size={13} /></button>
                    <div className="timer-custom-val">
                      <span className="timer-custom-num">{pad(customSecs)}</span>
                      <span className="timer-custom-label">seg</span>
                    </div>
                    <button className="timer-adj-btn" onClick={() => adjustCustom("secs", -5)}><Minus size={13} /></button>
                  </div>

                  <button
                    className="btn-primary timer-custom-start"
                    onClick={startCustom}
                    disabled={customMins === 0 && customSecs === 0}
                  >
                    <Play size={13} />
                  </button>
                </div>
              )}
            </div>

            {/* Acciones */}
            {!running && remaining === null && !customMode && (
              <button className="btn-primary full" onClick={() => start(preset)}>
                <Play size={13} /> Iniciar
              </button>
            )}
            {(running || remaining !== null) && (
              <button className="btn-ghost full" onClick={reset}>
                <RotateCcw size={13} /> Reiniciar
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
