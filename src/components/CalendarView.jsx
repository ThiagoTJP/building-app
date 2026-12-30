// src/components/CalendarView.jsx
import { useState, useMemo } from "react";
import { useWorkouts } from "../hooks/useFirestore";
import { WorkoutDetailModal } from "./WorkoutLogger";
import { addDays, dayKey, dayToDate, todayKey, weekStart, workoutDay, formatDay } from "../utils/dates";
import { Flame, ChevronDown, ChevronRight, X } from "lucide-react";

const DAYS   = ["L","M","X","J","V","S","D"];
const MONTHS = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

export function CalendarView({ uid }) {
  const { workouts } = useWorkouts(uid);
  const now = new Date();
  const [year,  setYear]  = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  // Workout seleccionado para ver detalle
  const [selectedWorkout, setSelectedWorkout] = useState(null);
  // Día con más de un entrenamiento: primero se elige cuál ver
  const [selectedDay, setSelectedDay] = useState(null);

  const yearRange = useMemo(() => {
    if (!workouts.length) return [now.getFullYear()];
    const years = workouts.map((w) => dayToDate(workoutDay(w)).getFullYear());
    const min = Math.min(...years);
    const max = now.getFullYear();
    const range = [];
    for (let y = max; y >= min; y--) range.push(y);
    return range;
  }, [workouts]);

  // Día → entrenamientos de ese día
  const workoutsByDay = useMemo(() => {
    const map = {};
    workouts.forEach((w) => { (map[workoutDay(w)] ??= []).push(w); });
    return map;
  }, [workouts]);

  // Semanas seguidas con al menos un entrenamiento: los días de descanso no la cortan.
  // Si en esta semana todavía no entrenaste, se cuenta hasta la anterior: la semana no terminó.
  const streak = useMemo(() => {
    const weeks = new Set(Object.keys(workoutsByDay).map(weekStart));
    let week = weekStart(todayKey());
    if (!weeks.has(week)) week = addDays(week, -7);
    let count = 0;
    while (weeks.has(week)) {
      count++;
      week = addDays(week, -7);
    }
    return count;
  }, [workoutsByDay]);

  const keyOf       = (d) => dayKey(new Date(year, month, d));
  const monthPrefix = keyOf(1).slice(0, 7);
  const monthTotal  = Object.keys(workoutsByDay).filter((key) => key.startsWith(monthPrefix)).length;
  const startDow    = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr    = todayKey();

  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const handleDayClick = (key) => {
    const list = workoutsByDay[key];
    if (list.length === 1) setSelectedWorkout(list[0]);
    else                   setSelectedDay(key);
  };

  return (
    <div className="section">
      <h2 className="section-title">Calendario</h2>

      {/* Stats */}
      <div className="cal-stats">
        <div className="cal-stat">
          <Flame size={18} className="cal-stat-icon" />
          <span className="cal-stat-num">{streak}</span>
          <span className="cal-stat-label">{streak === 1 ? "semana seguida" : "semanas seguidas"}</span>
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
          const key     = keyOf(d);
          const trained = !!workoutsByDay[key];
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

      {/* Elegir entre varios entrenamientos del mismo día */}
      {selectedDay && (
        <div className="modal-overlay" onClick={() => setSelectedDay(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{formatDay(selectedDay, { day: "numeric", month: "long" })}</span>
              <button className="btn-icon" onClick={() => setSelectedDay(null)}><X size={18} /></button>
            </div>
            <ul className="picker-list">
              {(workoutsByDay[selectedDay] ?? []).map((w) => (
                <li key={w.id}>
                  <button className="picker-item" onClick={() => { setSelectedDay(null); setSelectedWorkout(w); }}>
                    <span className="picker-item-name">{w.routineName}</span>
                    <span className="picker-item-meta">
                      <span className="picker-count">{w.entries?.length ?? 0} ejercicios</span>
                    </span>
                    <ChevronRight size={15} className="picker-arrow" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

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
