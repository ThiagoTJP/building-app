// src/components/WorkoutLogger.jsx
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useExercises, useRoutines, useWorkouts, updateWorkoutDoc } from "../hooks/useFirestore";
import { Plus, Trash2, CheckCircle, Loader, ChevronDown, X, Pencil, Eye, BellOff, Bell, Flame, Zap, ArrowDownToLine, Minus } from "lucide-react";
import { LastSessionHint } from "./LastSessionHint";
import { PRModal } from "./PRModal";

const getToday = () => new Date().toISOString().split("T")[0];

// ── Persistencia del formulario en localStorage ────────────────────────────
const LS_FORM_KEY = "wl_draft";

function loadDraft() {
  try {
    const raw = localStorage.getItem(LS_FORM_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveDraft(routineId, date, entries, notes) {
  try {
    localStorage.setItem(LS_FORM_KEY, JSON.stringify({ routineId, date, entries, notes }));
  } catch {}
}

function clearDraft() {
  localStorage.removeItem(LS_FORM_KEY);
}
const emptySet = () => ({ reps: "", weight: "", type: "normal", rpe: "" });


// ── Tipos de serie ─────────────────────────────────────────────────────────
const SET_TYPES = [
  { id: "normal",  label: "Normal",      icon: Minus,             cls: ""                    },
  { id: "warmup",  label: "Calentamiento", icon: Flame,           cls: "set-type-btn--warmup"  },
  { id: "failure", label: "Fallo",        icon: Zap,              cls: "set-type-btn--failure" },
  { id: "dropset", label: "Drop-set",     icon: ArrowDownToLine,  cls: "set-type-btn--dropset" },
];

function cycleType(current) {
  const ids  = SET_TYPES.map((t) => t.id);
  const next = (ids.indexOf(current ?? "normal") + 1) % ids.length;
  return ids[next];
}

// ── Modal detalle / edición ────────────────────────────────────────────────
export function WorkoutDetailModal({ workout, uid, onClose }) {
  const d   = workout.date?.toDate ? workout.date.toDate() : new Date(workout.date);
  const fmt = d.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const [editing, setEditing]   = useState(false);
  const [editDate, setEditDate]   = useState(d.toISOString().split("T")[0]);
  const [editNotes, setEditNotes]   = useState(workout.notes ?? "");
  const [editEntries, setEditEntries] = useState(
    (workout.entries ?? []).map((e) => ({
      ...e,
      sets: e.sets.map((s) => ({ reps: String(s.reps), weight: String(s.weight) })),
    }))
  );
  const [saving, setSaving]   = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSetChange = (eIdx, sIdx, field, val) =>
    setEditEntries((prev) =>
      prev.map((entry, ei) => ei !== eIdx ? entry : {
        ...entry,
        sets: entry.sets.map((s, si) => si !== sIdx ? s : { ...s, [field]: val }),
      })
    );

  const addSet    = (eIdx) => setEditEntries((prev) => prev.map((entry, ei) => ei !== eIdx ? entry : { ...entry, sets: [...entry.sets, emptySet()] }));
  const removeSet = (eIdx, sIdx) => setEditEntries((prev) => prev.map((entry, ei) => ei !== eIdx ? entry : { ...entry, sets: entry.sets.filter((_, si) => si !== sIdx) }));

  const handleSave = async () => {
    setSaving(true);
    const payload = editEntries.map((e) => ({
      exerciseId:   e.exerciseId,
      exerciseName: e.exerciseName,
      sets: e.sets.filter((s) => s.reps !== "" && s.weight !== "").map((s) => ({ reps: Number(s.reps), weight: Number(s.weight) })),
    })).filter((e) => e.sets.length > 0);
    await updateWorkoutDoc(uid, workout.id, { date: editDate, entries: payload, notes: editNotes.trim() });
    setSaving(false);
    setSuccess(true);
    setTimeout(() => { setSuccess(false); onClose(); }, 1200);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-tall" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">{workout.routineName}</span>
          <div style={{ display: "flex", gap: 6 }}>
            <button className={`btn-icon ${editing ? "active-icon" : ""}`} onClick={() => setEditing((v) => !v)} title={editing ? "Ver" : "Editar"}>
              {editing ? <Eye size={17} /> : <Pencil size={17} />}
            </button>
            <button className="btn-icon" onClick={onClose}><X size={18} /></button>
          </div>
        </div>

        {editing ? (
          <div className="field">
            <label className="label">Fecha</label>
            <input className="input" type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} />
          </div>
        ) : (
          <p className="detail-date">{fmt}</p>
        )}

        {/* Notas — vista y edición */}
        {editing ? (
          <div className="field">
            <label className="label">Notas</label>
            <textarea
              className="input notes-textarea"
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              rows={2}
              placeholder="Notas de la sesión..."
            />
          </div>
        ) : workout.notes ? (
          <div className="detail-notes">
            <span className="detail-notes-icon">📝</span>
            <p>{workout.notes}</p>
          </div>
        ) : null}

        <div className="detail-entries">
          {(editing ? editEntries : workout.entries ?? []).map((entry, eIdx) => (
            <div key={entry.exerciseId ?? eIdx} className="detail-exercise">
              <div className="detail-ex-name">{entry.exerciseName}</div>
              <div className="detail-sets-header">
                <span>Serie</span><span>Reps</span><span>Kg</span>
                {editing && <span />}
              </div>
              {(editing ? editEntries[eIdx].sets : entry.sets).map((s, sIdx) => (
                <div key={sIdx} className="detail-set-row">
                  <span className="set-number">#{sIdx + 1}</span>
                  {editing ? (
                    <>
                      <input className="input small" type="number" min="1" value={s.reps} onChange={(e) => handleSetChange(eIdx, sIdx, "reps", e.target.value)} />
                      <input className="input small" type="number" min="0" step="0.5" value={s.weight} onChange={(e) => handleSetChange(eIdx, sIdx, "weight", e.target.value)} />
                      {editEntries[eIdx].sets.length > 1 && (
                        <button className="btn-icon danger" onClick={() => removeSet(eIdx, sIdx)}><Trash2 size={13} /></button>
                      )}
                    </>
                  ) : (
                    <>
                      <span className="detail-val">{s.reps}</span>
                      <span className="detail-val">{s.weight} kg</span>
                      {/* Retrocompatible: solo muestra badges si existen */}
                      <span className="detail-badges">
                        {s.type && s.type !== "normal" && (
                          <span className={`set-badge set-badge--${s.type}`}>
                            {s.type === "warmup" ? "🔥" : s.type === "failure" ? "⚡" : "↓"}
                          </span>
                        )}
                        {s.rpe != null && (
                          <span className="set-badge set-badge--rpe">@{s.rpe}</span>
                        )}
                      </span>
                    </>
                  )}
                </div>
              ))}
              {editing && <button className="btn-ghost mt-2" onClick={() => addSet(eIdx)}><Plus size={13} /> Serie</button>}
            </div>
          ))}
        </div>

        {editing && (
          <button className="btn-primary full" onClick={handleSave} disabled={saving}>
            {saving ? <Loader size={15} className="spin" /> : <CheckCircle size={15} />}
            {saving ? "Guardando…" : success ? "¡Guardado!" : "Guardar cambios"}
          </button>
        )}
      </div>
    </div>
  );
}

// ── Componente principal ───────────────────────────────────────────────────
export function WorkoutLogger({ uid, showRIR = false, showSetType = false, autoTimer = false }) {
  const { exercises }  = useExercises(uid);
  const { routines }   = useRoutines(uid);
  const { workouts, loading, addWorkout, deleteWorkout } = useWorkouts(uid);

  // Restaurar borrador guardado al montar
  const draft = loadDraft();
  const [routineId, setRoutineId] = useState(draft?.routineId ?? "");
  const [date, setDate]           = useState(draft?.date      ?? getToday());
  const [entries, setEntries]     = useState(draft?.entries   ?? {});
  const [notes, setNotes]         = useState(draft?.notes     ?? "");
  const [notesOpen, setNotesOpen]   = useState(false);
  const [saving, setSaving]       = useState(false);
  const [success, setSuccess]     = useState(false);
  const [prRecords, setPrRecords]   = useState([]);
  const [prEnabled, setPrEnabled]   = useState(() => localStorage.getItem("pr_enabled") !== "false");
  const [detailWorkout, setDetailWorkout]   = useState(null);
  const [confirmDelete, setConfirmDelete]   = useState(null); // workoutId a eliminar

  // Guardar borrador en localStorage cada vez que cambia el formulario
  useEffect(() => {
    saveDraft(routineId, date, entries, notes);
  }, [routineId, date, entries, notes]);

  const selectedRoutine  = routines.find((r) => r.id === routineId);
  const routineExercises = selectedRoutine
    ? (selectedRoutine.exerciseIds ?? []).map((id) => exercises.find((e) => e.id === id)).filter(Boolean)
    : [];

  const handleRoutineChange = (id) => {
    setRoutineId(id);
    const routine = routines.find((r) => r.id === id);
    if (!routine) { setEntries({}); return; }
    const initial = {};
    (routine.exerciseIds ?? []).forEach((exId) => { initial[exId] = [emptySet()]; });
    setEntries(initial);
  };

  const handleSetChange = (exId, idx, field, value) =>
    setEntries((prev) => ({ ...prev, [exId]: prev[exId].map((s, i) => i === idx ? { ...s, [field]: value } : s) }));

  const addSet    = (exId) => setEntries((prev) => ({ ...prev, [exId]: [...(prev[exId] ?? []), emptySet()] }));
  const removeSet = (exId, idx) => setEntries((prev) => ({ ...prev, [exId]: prev[exId].filter((_, i) => i !== idx) }));

  const fireTimer = () => {
    if (autoTimer) window.dispatchEvent(new CustomEvent("start-timer"));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!routineId || routineExercises.length === 0) return;
    const entriesPayload = routineExercises
      .map((ex) => ({
        exerciseId:   ex.id,
        exerciseName: ex.name,
        sets: (entries[ex.id] ?? []).filter((s) => s.reps !== "" && s.weight !== "").map((s) => ({ reps: Number(s.reps), weight: Number(s.weight), type: s.type ?? "normal", rpe: s.rpe !== "" ? Number(s.rpe) : null })),
      }))
      .filter((e) => e.sets.length > 0);
    if (entriesPayload.length === 0) return;

    // ── Detectar récords personales ──────────────────────────────────────
    const newRecords = [];
    entriesPayload.forEach((entry) => {
      const newMax = Math.max(...entry.sets.map((s) => s.weight));
      // Buscar el máximo histórico anterior para este ejercicio
      let prevMax = 0;
      workouts.forEach((w) => {
        const match = (w.entries ?? []).find((e) => e.exerciseId === entry.exerciseId);
        if (match?.sets?.length) {
          const m = Math.max(...match.sets.map((s) => s.weight ?? 0));
          if (m > prevMax) prevMax = m;
        }
      });
      if (newMax > prevMax && prevMax > 0) {
        newRecords.push({ exerciseName: entry.exerciseName, prevMax, newMax });
      }
    });

    setSaving(true);
    await addWorkout({ routineId, routineName: selectedRoutine.name, date, entries: entriesPayload, notes: notes.trim() });
    setSaving(false);
    setSuccess(true);
    setEntries({});
    setNotes("");
    setRoutineId("");
    clearDraft();
    setTimeout(() => setSuccess(false), 2500);
    if (newRecords.length && prEnabled) setPrRecords(newRecords);
  };

  const togglePR = () => {
    const next = !prEnabled;
    setPrEnabled(next);
    localStorage.setItem("pr_enabled", String(next));
  };

  return (
    <div className="section">
      <div className="section-header">
        <h2 className="section-title">Registrar Entrenamiento</h2>
        <button
          className={`pr-toggle-btn ${prEnabled ? "pr-toggle-on" : "pr-toggle-off"}`}
          onClick={togglePR}
          title={prEnabled ? "Desactivar notificaciones de récord" : "Activar notificaciones de récord"}
        >
          {prEnabled ? <Bell size={14} /> : <BellOff size={14} />}
          {prEnabled ? "Récords ON" : "Récords OFF"}
        </button>
      </div>

      {/* ── Formulario ── */}
      <form onSubmit={handleSubmit} className="log-form">
        <div className="field">
          <label className="label">Rutina</label>
          <div className="select-wrap">
            <select className="input select" value={routineId} onChange={(e) => handleRoutineChange(e.target.value)} required>
              <option value="">— Seleccioná una rutina —</option>
              {routines.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            <ChevronDown size={16} className="select-icon" />
          </div>
        </div>

        <div className="field">
          <label className="label">Fecha</label>
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>

        {routineId && routineExercises.length === 0 && (
          <p className="empty-state" style={{ padding: "4px 0" }}>
            Esta rutina no tiene ejercicios. Agregalos en la pestaña Rutinas.
          </p>
        )}

        {routineExercises.map((ex) => (
          <div key={ex.id} className="exercise-block">
            <div className="exercise-block-title">{ex.name}</div>

            {/* ← Historial de la última sesión para este ejercicio */}
            <LastSessionHint exerciseId={ex.id} workouts={workouts} />

            <div className="sets-list">
              {(entries[ex.id] ?? [emptySet()]).map((s, idx) => (
                <div key={idx} className={`set-row ${(showRIR || showSetType) ? "set-row-adv" : ""}`}>
                  <span className="set-number">#{idx + 1}</span>

                  {/* Botón tipo de serie — solo en modo avanzado */}
                  {showSetType && (() => {
                    const t = SET_TYPES.find((t) => t.id === (s.type ?? "normal")) ?? SET_TYPES[0];
                    const Icon = t.icon;
                    return (
                      <button
                        type="button"
                        className={`set-type-btn ${t.cls}`}
                        onClick={() => handleSetChange(ex.id, idx, "type", cycleType(s.type))}
                        title={t.label}
                      >
                        <Icon size={14} />
                      </button>
                    );
                  })()}

                  <div className="set-inputs">
                    <input className="input small" type="number" min="1" placeholder="Reps"
                      value={s.reps} onChange={(e) => handleSetChange(ex.id, idx, "reps", e.target.value)} />
                    <input className="input small" type="number" min="0" step="0.5" placeholder="Kg"
                      value={s.weight} onChange={(e) => handleSetChange(ex.id, idx, "weight", e.target.value)} />
                  </div>

                  {/* Input RIR — solo si showRIR está activo */}
                  {showRIR && (
                    <input
                      className="input rpe-input"
                      type="number"
                      min="0"
                      max="10"
                      step="0.5"
                      placeholder="RIR"
                      title="Reps In Reserve (0-5)"
                      value={s.rpe}
                      onChange={(e) => handleSetChange(ex.id, idx, "rpe", e.target.value)}
                    />
                  )}

                  {(entries[ex.id] ?? []).length > 1 && (
                    <button type="button" className="btn-icon danger" onClick={() => removeSet(ex.id, idx)}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button type="button" className="btn-ghost mt-2" onClick={() => { addSet(ex.id); fireTimer(); }}>
              <Plus size={13} /> Serie
            </button>
          </div>
        ))}

        {/* ── Notas de la sesión (colapsable) ── */}
        <div className="notes-accordion">
          <button
            type="button"
            className="notes-accordion-toggle"
            onClick={() => setNotesOpen((v) => !v)}
          >
            <span className="notes-accordion-label">
              Notas de la sesión
              {notes && <span className="notes-has-dot" />}
            </span>
            <ChevronDown
              size={15}
              className={`notes-accordion-arrow ${notesOpen ? "notes-arrow-open" : ""}`}
            />
          </button>
          {notesOpen && (
            <textarea
              className="input notes-textarea"
              placeholder="¿Cómo te sentiste hoy? ¿Dormiste bien? ¿Algo que quieras recordar..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              autoFocus
            />
          )}
        </div>

        <button className="btn-primary full" type="submit" disabled={saving || routineExercises.length === 0}>
          {saving ? <Loader size={16} className="spin" /> : <CheckCircle size={16} />}
          {saving ? "Guardando…" : success ? "¡Guardado!" : "Guardar entrenamiento"}
        </button>
      </form>

      {/* ── Historial ── */}
      <h3 className="subsection-title">Historial</h3>
      {loading ? (
        <div className="loading-state"><Loader size={20} className="spin" /></div>
      ) : workouts.length === 0 ? (
        <p className="empty-state">Aún no registraste ningún entrenamiento.</p>
      ) : (
        <ul className="workout-list">
          {workouts.map((w) => {
            const d         = w.date?.toDate ? w.date.toDate() : new Date(w.date);
            const totalSets = (w.entries ?? []).reduce((sum, e) => sum + (e.sets?.length ?? 0), 0);
            return (
              <li key={w.id} className="workout-item">
                <button className="workout-item-btn" onClick={() => setDetailWorkout(w)}>
                  <div className="workout-info">
                    <span className="workout-name">{w.routineName}</span>
                    <span className="workout-meta">
                      {d.toLocaleDateString("es-AR")} · {w.entries?.length ?? 0} ejercicios · {totalSets} series
                    </span>
                    {w.notes && (
                      <span className="workout-notes-preview">📝 {w.notes}</span>
                    )}
                  </div>
                  <Eye size={15} className="workout-eye" />
                </button>
                <button className="btn-icon danger" onClick={() => setConfirmDelete(w.id)} title="Eliminar">
                  <Trash2 size={14} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {detailWorkout && (
        <WorkoutDetailModal workout={detailWorkout} uid={uid} onClose={() => setDetailWorkout(null)} />
      )}

      <PRModal records={prRecords} onClose={() => setPrRecords([])} onDisable={togglePR} />

      {/* Modal confirmación de eliminación */}
      {confirmDelete && createPortal(
        <div className="modal-overlay" onClick={() => setConfirmDelete(null)}>
          <div className="modal confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="confirm-icon"><Trash2 size={28} /></div>
            <h3 className="confirm-title">¿Eliminar entrenamiento?</h3>
            <p className="confirm-text">Esta acción no se puede deshacer.</p>
            <div className="confirm-actions">
              <button className="btn-ghost confirm-cancel" onClick={() => setConfirmDelete(null)}>
                Cancelar
              </button>
              <button
                className="btn-danger"
                onClick={() => { deleteWorkout(confirmDelete); setConfirmDelete(null); }}
              >
                <Trash2 size={14} /> Eliminar
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
