// src/components/RestTimer.jsx
import { useState, useEffect, useRef } from "react";
import { Timer, X, Play, RotateCcw, Plus, Minus } from "lucide-react";

const PRESETS = [
  { label: "45s",  secs: 45  },
  { label: "60s",  secs: 60  },
  { label: "90s",  secs: 90  },
  { label: "2min", secs: 120 },
];

// Aviso sonoro. El navegador solo permite sonido si el audio se crea al tocar la pantalla,
// por eso se prepara al iniciar el timer y no al terminar.
function createAlarm() {
  const Context = window.AudioContext ?? window.webkitAudioContext;
  if (!Context) return null;
  const ctx   = new Context();
  const close = () => { if (ctx.state !== "closed") ctx.close(); };
  return {
    ring() {
      [0, 0.25, 0.5].forEach((delay) => {
        const osc  = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = 880;
        gain.gain.value     = 0.2;
        osc.connect(gain).connect(ctx.destination);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + 0.15);
      });
      setTimeout(close, 1500);
    },
    close,
  };
}

export function RestTimer() {
  const [open, setOpen]           = useState(false);
  const [preset, setPreset]       = useState(90);
  const [remaining, setRemaining] = useState(null);
  const [endAt, setEndAt]         = useState(null);   // hora de fin (ms); null = detenido
  const [customMode, setCustomMode] = useState(false);   // mostrar editor custom
  const [customMins, setCustomMins] = useState(3);       // minutos
  const [customSecs, setCustomSecs] = useState(0);       // segundos
  const alarmRef                    = useRef(null);
  const running                     = endAt !== null;

  // Ref para siempre tener la versión más reciente de start() sin closure stale
  const startRef = useRef(null);

  // Escuchar evento externo "start-timer" (disparado por "+ Serie")
  useEffect(() => {
    const handler = () => {
      const lastSecs = parseInt(localStorage.getItem("timer_last_secs") || "90", 10);
      if (startRef.current) startRef.current(lastSecs, { showPanel: false }); // no tapar el formulario
    };
    window.addEventListener("start-timer", handler);
    return () => window.removeEventListener("start-timer", handler);
  }, []); // solo se registra una vez, pero usa startRef que siempre apunta a start()

  // Se compara contra la hora de fin en lugar de restar segundos: con la pantalla bloqueada
  // el navegador frena los intervalos y la cuenta se atrasaba
  useEffect(() => {
    if (endAt === null) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setRemaining(left);
      if (left > 0) return;
      setEndAt(null);
      navigator.vibrate?.([200, 100, 200, 100, 400]);
      alarmRef.current?.ring();
    };
    const id = setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [endAt]);

  const start = (secs, { showPanel = true } = {}) => {
    alarmRef.current?.close();
    alarmRef.current = createAlarm();
    setPreset(secs);
    setRemaining(secs);
    setEndAt(Date.now() + secs * 1000);
    if (showPanel) setOpen(true);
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
    alarmRef.current?.close();
    alarmRef.current = null;
    setEndAt(null);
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
