// src/components/ProgressChart.jsx
import { useState, useMemo } from "react";
import { useExercises, useWorkouts } from "../hooks/useFirestore";
import {
  ComposedChart, Line, Bar,
  XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { ChevronDown, Loader } from "lucide-react";
import { workoutDay, weekStart, formatDay } from "../utils/dates";
import { workingSets, maxWeight } from "../utils/sets";

// ── Constantes ─────────────────────────────────────────────────────────────

const PERIODS = [
  { id: "day",   label: "Día"    },
  { id: "week",  label: "Semana" },
  { id: "month", label: "Mes"    },
  { id: "year",  label: "Año"    },
];

const PALETTE = [
  { id: "gold",    hex: "#D4AF37", label: "Dorado"       },
  { id: "blue",    hex: "#3B82F6", label: "Azul eléctrico" },
  { id: "green",   hex: "#39FF14", label: "Verde neón"   },
  { id: "purple",  hex: "#A855F7", label: "Violeta"      },
  { id: "coral",   hex: "#FF6B6B", label: "Coral"        },
];

// ── Helpers ─────────────────────────────────────────────────────────────────

// day es "AAAA-MM-DD"; las claves ordenan igual que las fechas
function groupKey(day, period) {
  if (period === "day")   return day;
  if (period === "week")  return weekStart(day);
  if (period === "month") return day.slice(0, 7);
  return day.slice(0, 4);
}

function formatLabel(key, period) {
  if (period === "day")   return formatDay(key, { day: "2-digit", month: "short" });
  if (period === "week")  return `Sem ${formatDay(key, { day: "2-digit", month: "short" })}`;
  if (period === "month") return formatDay(`${key}-01`, { month: "short", year: "2-digit" });
  return key;
}

// hex con alpha para fill de barras
function hexAlpha(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

// ── Tooltip personalizado ──────────────────────────────────────────────────

function CustomTooltip({ active, payload, label, color }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip" style={{ borderColor: color }}>
      <p className="chart-tooltip-label" style={{ color }}>{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="chart-tooltip-row">
          <span className="chart-tooltip-dot" style={{ background: entry.color || color }} />
          <span className="chart-tooltip-name">{entry.name}:</span>
          <span className="chart-tooltip-val">
            {entry.value}{entry.dataKey === "kg" ? " kg" : " reps"}
          </span>
        </p>
      ))}
    </div>
  );
}

// ── Componente principal ───────────────────────────────────────────────────

export function ProgressChart({ uid }) {
  const { exercises }         = useExercises(uid);
  const { workouts, loading } = useWorkouts(uid);

  const [exerciseId, setExerciseId] = useState("");
  const [period, setPeriod]         = useState("month");
  const [color, setColor]           = useState(PALETTE[0].hex);  // dorado por defecto
  const [showKg, setShowKg]         = useState(true);
  const [showReps, setShowReps]     = useState(true);

  // Ejercicios borrados que siguen en el historial: su progreso se puede seguir viendo
  const deletedExercises = useMemo(() => {
    const known = new Set(exercises.map((ex) => ex.id));
    const found = new Map();
    workouts.forEach((w) => (w.entries ?? []).forEach((e) => {
      if (!known.has(e.exerciseId) && !found.has(e.exerciseId)) found.set(e.exerciseId, e.exerciseName);
    }));
    return exercises.length ? [...found] : []; // sin la lista cargada, todos parecerían borrados
  }, [workouts, exercises]);

  // ── Procesar datos ──────────────────────────────────────────────────────

  const chartData = useMemo(() => {
    if (!exerciseId) return [];

    const groups = {};

    workouts.forEach((w) => {
      const entry = (w.entries ?? []).find((e) => e.exerciseId === exerciseId);
      const sets  = workingSets(entry?.sets);
      if (!sets.length) return;

      const key      = groupKey(workoutDay(w), period);
      const maxKg    = maxWeight(sets);
      const totalRep = sets.reduce((sum, s) => sum + (s.reps ?? 0), 0);

      if (!groups[key]) groups[key] = { key, kgVals: [], repVals: [] };
      groups[key].kgVals.push(maxKg);
      groups[key].repVals.push(totalRep);
    });

    return Object.values(groups)
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((g) => ({
        label: formatLabel(g.key, period),
        kg:    Math.max(...g.kgVals),
        reps:  g.repVals.reduce((s, v) => s + v, 0),
      }));
  }, [workouts, exerciseId, period]);

  // ── Render ──────────────────────────────────────────────────────────────

  const colorDim   = hexAlpha(color, 0.18);
  const colorMid   = hexAlpha(color, 0.55);
  const colorLight = hexAlpha(color, 0.85);

  return (
    <div className="section">
      <h2 className="section-title">Progreso</h2>

      {/* ── Panel de controles ── */}
      <div className="chart-controls">

        {/* Ejercicio */}
        <div className="field">
          <label className="label">Ejercicio</label>
          <div className="select-wrap">
            <select
              className="input select"
              value={exerciseId}
              onChange={(e) => setExerciseId(e.target.value)}
            >
              <option value="">— Seleccioná —</option>
              {exercises.map((ex) => (
                <option key={ex.id} value={ex.id}>{ex.name}</option>
              ))}
              {deletedExercises.map(([id, name]) => (
                <option key={id} value={id}>{name} (borrado)</option>
              ))}
            </select>
            <ChevronDown size={16} className="select-icon" />
          </div>
        </div>

        {/* Período */}
        <div className="field">
          <label className="label">Agrupar por</label>
          <div className="pill-group">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                className={`pill ${period === p.id ? "active" : ""}`}
                style={period === p.id ? { borderColor: color, color, background: hexAlpha(color, 0.12) } : {}}
                onClick={() => setPeriod(p.id)}
              >{p.label}</button>
            ))}
          </div>
        </div>

        {/* Toggles qué mostrar */}
        <div className="field">
          <label className="label">Mostrar</label>
          <div className="pill-group">
            <button
              className={`pill ${showKg ? "active" : ""}`}
              style={showKg ? { borderColor: color, color, background: hexAlpha(color, 0.12) } : {}}
              onClick={() => { if (showReps || !showKg) setShowKg((v) => !v); }}
            >
              Peso (kg)
            </button>
            <button
              className={`pill ${showReps ? "active" : ""}`}
              style={showReps ? { borderColor: color, color, background: hexAlpha(color, 0.12) } : {}}
              onClick={() => { if (showKg || !showReps) setShowReps((v) => !v); }}
            >
              Repeticiones
            </button>
          </div>
        </div>

        {/* Paleta de colores */}
        <div className="field">
          <label className="label">Color del gráfico</label>
          <div className="palette-row">
            {PALETTE.map((p) => (
              <button
                key={p.id}
                className={`palette-dot ${color === p.hex ? "palette-dot-active" : ""}`}
                style={{ background: p.hex, boxShadow: color === p.hex ? `0 0 0 3px #111, 0 0 0 5px ${p.hex}` : "none" }}
                title={p.label}
                onClick={() => setColor(p.hex)}
              />
            ))}
            {/* Input color libre */}
            <label className="palette-custom" title="Color personalizado">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="palette-color-input"
              />
              <span className="palette-custom-icon" style={{ borderColor: color, color }}>+</span>
            </label>
          </div>
        </div>
      </div>

      {/* ── Gráfico ── */}
      {loading ? (
        <div className="loading-state"><Loader size={24} className="spin" /></div>
      ) : !exerciseId ? (
        <p className="empty-state">Seleccioná un ejercicio para ver su progreso.</p>
      ) : chartData.length === 0 ? (
        <p className="empty-state">No hay datos para este ejercicio todavía.</p>
      ) : (
        <div className="chart-wrapper">
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={hexAlpha(color, 0.12)} vertical={false} />

              {/* Eje X */}
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: hexAlpha(color, 0.6) }}
                tickLine={false}
                axisLine={{ stroke: hexAlpha(color, 0.2) }}
              />

              {/* Eje Y izquierdo — Kg */}
              <YAxis
                yAxisId="kg"
                orientation="left"
                tick={{ fontSize: 11, fill: hexAlpha(color, 0.6) }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `${v}kg`}
                hide={!showKg}
              />

              {/* Eje Y derecho — Reps */}
              <YAxis
                yAxisId="reps"
                orientation="right"
                tick={{ fontSize: 11, fill: hexAlpha(color, 0.4) }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `${v}r`}
                hide={!showReps}
              />

              <Tooltip
                content={<CustomTooltip color={color} />}
                cursor={{ fill: hexAlpha(color, 0.07) }}
              />

              <Legend
                wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                formatter={(value) => (
                  <span style={{ color: hexAlpha(color, 0.7) }}>{value}</span>
                )}
              />

              {/* Barras — Repeticiones (fondo) */}
              {showReps && (
                <Bar
                  yAxisId="reps"
                  dataKey="reps"
                  name="Repeticiones"
                  fill={colorDim}
                  stroke={colorMid}
                  strokeWidth={1}
                  radius={[4, 4, 0, 0]}
                />
              )}

              {/* Línea — Peso kg (encima) */}
              {showKg && (
                <Line
                  yAxisId="kg"
                  type="monotone"
                  dataKey="kg"
                  name="Peso máx."
                  stroke={color}
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: color, stroke: "#111", strokeWidth: 2 }}
                  activeDot={{ r: 7, fill: color, stroke: "#111", strokeWidth: 2 }}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Leyenda manual de ejes cuando ambos están activos */}
      {exerciseId && chartData.length > 0 && showKg && showReps && (
        <div className="chart-axis-legend">
          <span style={{ color }}><strong>─</strong> Eje izq: Peso máx. (kg)</span>
          <span style={{ color: colorMid }}><strong>▪</strong> Eje der: Reps totales</span>
        </div>
      )}
    </div>
  );
}
