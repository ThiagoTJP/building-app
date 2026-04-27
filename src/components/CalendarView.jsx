// src/components/CalendarView.jsx
import { useState, useMemo } from "react";
import { useWorkouts } from "../hooks/useFirestore";
import { WorkoutDetailModal } from "./WorkoutLogger";
import { Flame, ChevronDown } from "lucide-react";

const DAYS   = ["L","M","X","J","V","S","D"];
const MONTHS = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

export function CalendarView({ uid }) {
  const { workouts } = useWorkouts(uid);
  const now = new Date();
  const [year,  setYear]  = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  // Workout seleccionado para ver detalle
  const [selectedWorkout, setSelectedWorkout] = useState(null);

  const yearRange = useMemo(() => {
    if (!workouts.length) return [now.getFullYear()];
    const years = workouts.map((w) => {
      const d = w.date?.toDate ? w.date.toDate() : new Date(w.date);
      return d.getFullYear();
    });
    const min = Math.min(...years);
    const max = now.getFullYear();
    const range = [];
    for (let y = max; y >= min; y--) range.push(y);
    return range;
  }, [workouts]);

  // Map de fecha → workout para lookup O(1)
  const workoutByDay = useMemo(() => {
    const map = {};
    workouts.forEach((w) => {
      const d = w.date?.toDate ? w.date.toDate() : new Date(w.date);
      const key = d.toISOString().split("T")[0];
      // Si hay varios en el mismo día, quedarse con el más reciente
      if (!map[key]) map[key] = w;
    });
    return map;
  }, [workouts]);

  const trainedDays = useMemo(() => {
    const s = new Set();
    workouts.forEach((w) => {
      const d = w.date?.toDate ? w.date.toDate() : new Date(w.date);
      if (d.getFullYear() === year && d.getMonth() === month)
        s.add(d.toISOString().split("T")[0]);
    });
    return s;
  }, [workouts, year, month]);

  const streak = useMemo(() => {
    const trained = new Set(workouts.map((w) => {
      const d = w.date?.toDate ? w.date.toDate() : new Date(w.date);
      return d.toISOString().split("T")[0];
    }));
    let count = 0;
    const cursor = new Date();
    while (trained.has(cursor.toISOString().split("T")[0])) {
      count++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  }, [workouts]);

  const monthTotal  = trainedDays.size;
  const startDow    = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr    = now.toISOString().split("T")[0];
  const dayKey = (d) => `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;

  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const handleDayClick = (key) => {
    const w = workoutByDay[key];
    if (w) setSelectedWorkout(w);
  };

  return (
    <div className="section">
      <h2 className="section-title">Calendario</h2>

      {/* Stats */}
      <div className="cal-stats">
        <div className="cal-stat">
          <Flame size={18} className="cal-stat-icon" />
          <span className="cal-stat-num">{streak}</span>
          <span className="cal-stat-label">días seguidos</span>
        </div>
        <div className="cal-stat-divider" />
        <div className="cal-stat">
          <span className="cal-stat-num">{monthTotal}</span>
          <span className="cal-stat-label">este mes</span>
        </div>
        <div className="cal-stat-divider" />
        <div className="cal-stat">
          <span className="cal-stat-num">{workouts.length}</span>
          <span className="cal-stat-label">total</span>
        </div>
      </div>

      {/* Navegación */}
      <div className="cal-nav">
        <div className="select-wrap cal-select-wrap">
          <select className="input select cal-select" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {MONTHS.map((m, i) => <option key={i} value={i}>{m}</option>)}
          </select>
          <ChevronDown size={14} className="select-icon" />
        </div>
        <div className="select-wrap cal-select-wrap">
          <select className="input select cal-select" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {yearRange.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <ChevronDown size={14} className="select-icon" />
        </div>
      </div>

      {/* Grilla */}
      <div className="cal-grid">
        {DAYS.map((d) => (
          <div key={d} className="cal-day-header">{d}</div>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <div key={`e${i}`} />;
          const key     = dayKey(d);
          const trained = trainedDays.has(key);
          const isToday = key === todayStr;
          return (
            <div
              key={key}
              className={`cal-day ${trained ? "cal-day-trained" : ""} ${isToday ? "cal-day-today" : ""} ${trained ? "cal-day-clickable" : ""}`}
              onClick={() => trained && handleDayClick(key)}
              title={trained ? "Ver entrenamiento" : undefined}
            >
              {d}
              {trained && <span className="cal-day-dot" />}
            </div>
          );
        })}
      </div>

      {/* Leyenda */}
      <div className="cal-legend">
        <span className="cal-legend-dot trained" /><span>Entrenado</span>
        <span className="cal-legend-dot today" /><span>Hoy</span>
        <span style={{ color: "var(--text-muted)", fontSize: 11 }}>· Tocá un día para ver el detalle</span>
      </div>

      {/* Modal detalle del workout */}
      {selectedWorkout && (
        <WorkoutDetailModal
          workout={selectedWorkout}
          uid={uid}
          onClose={() => setSelectedWorkout(null)}
        />
      )}
    </div>
  );
}
