// src/components/RoutineManager.jsx
import { useState } from "react";
import { useExercises, useRoutines } from "../hooks/useFirestore";
import { CATEGORIES, DEFAULT_EXERCISES } from "../data/defaultExercises";
import { TEMPLATES, LEVEL_COLORS } from "../constants/templates";
import { ConfirmModal } from "./ConfirmModal";
import { Trash2, Plus, Loader, ChevronDown, ChevronUp, X, ChevronRight, Check, Sparkles } from "lucide-react";

// ── Modal agregar ejercicios ───────────────────────────────────────────────
function AddExerciseModal({ exercises, alreadyAdded, onAdd, onClose }) {
  const [step, setStep]             = useState(1);
  const [selectedCat, setSelectedCat] = useState(null);

  const grouped = exercises.reduce((acc, ex) => {
    const cat = ex.category || "Personalizado";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(ex);
    return acc;
  }, {});

  const orderedCats = [
    ...CATEGORIES.filter((c) => grouped[c]),
    ...(grouped["Personalizado"] ? ["Personalizado"] : []),
  ];

  const exercisesInCat = grouped[selectedCat] ?? [];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-header-left">
            {step === 2 && (
              <button className="btn-icon" onClick={() => setStep(1)}>
                <ChevronRight size={18} style={{ transform: "rotate(180deg)" }} />
              </button>
            )}
            <span className="modal-title">
              {step === 1 ? "Elegí una categoría" : selectedCat}
            </span>
          </div>
          <button className="btn-icon" onClick={onClose}><X size={18} /></button>
        </div>

        {step === 1 && (
          <ul className="picker-list">
            {orderedCats.map((cat) => {
              const total = grouped[cat]?.length ?? 0;
              const added = grouped[cat]?.filter((ex) => alreadyAdded.includes(ex.id)).length ?? 0;
              return (
                <li key={cat}>
                  <button className="picker-item" onClick={() => { setSelectedCat(cat); setStep(2); }}>
                    <span className="picker-item-name">{cat}</span>
                    <span className="picker-item-meta">
                      {added > 0 && <span className="picker-badge">{added} agregado{added !== 1 ? "s" : ""}</span>}
                      <span className="picker-count">{total}</span>
                    </span>
                    <ChevronRight size={15} className="picker-arrow" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {step === 2 && (
          <ul className="picker-list">
            {exercisesInCat.map((ex) => {
              const isAdded = alreadyAdded.includes(ex.id);
              return (
                <li key={ex.id}>
                  <button
                    className={`picker-item ${isAdded ? "picker-item-added" : ""}`}
                    onClick={() => !isAdded && onAdd(ex)}
                    disabled={isAdded}
                  >
                    <span className="picker-item-name">{ex.name}</span>
                    {isAdded
                      ? <span className="picker-added-label"><Check size={13} /> Agregado</span>
                      : <span className="picker-add-btn"><Plus size={13} /> Agregar</span>
                    }
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}


// Normaliza texto para comparación: minúsculas y sin tildes
function normalize(str) {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

// Busca un ejercicio por nombre exacto, luego normalizado, luego por originalName
function findExercise(exercises, name) {
  return (
    exercises.find((e) => e.name === name) ??
    exercises.find((e) => normalize(e.name) === normalize(name)) ??
    exercises.find((e) => e.originalName && normalize(e.originalName) === normalize(name))
  );
}

// ── Card de plantilla ──────────────────────────────────────────────────────
function TemplateCard({ template, exercises, onUse }) {
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving]     = useState(false);
  const [done, setDone]         = useState(false);

  const levelStyle = LEVEL_COLORS[template.level] ?? LEVEL_COLORS["Intermedio"];

  // Resolver nombres a objetos ejercicio
  const resolved = template.exerciseNames.map((name) =>
    findExercise(exercises, name)
  ).filter(Boolean);
  const missing = template.exerciseNames.length - resolved.length;

  const handleUse = async () => {
    setSaving(true);
    await onUse(template, resolved.map((e) => e.id));
    setSaving(false);
    setDone(true);
    setTimeout(() => setDone(false), 2000);
  };

  return (
    <div className="tpl-card">
      {/* Header */}
      <button className="tpl-card-header" onClick={() => setExpanded((v) => !v)}>
        <span className="tpl-emoji">{template.emoji}</span>
        <div className="tpl-info">
          <div className="tpl-name-row">
            <span className="tpl-name">{template.name}</span>
            <span
              className="tpl-level"
              style={{ color: levelStyle.color, background: levelStyle.bg, borderColor: levelStyle.border }}
            >
              {template.level}
            </span>
          </div>
          <span className="tpl-desc">{template.description}</span>
          <span className="tpl-count">{template.exerciseNames.length} ejercicios</span>
        </div>
        {expanded ? <ChevronUp size={16} className="tpl-chevron" /> : <ChevronDown size={16} className="tpl-chevron" />}
      </button>

      {/* Ejercicios expandibles */}
      {expanded && (
        <div className="tpl-exercises">
          <ul className="tpl-ex-list">
            {template.exerciseNames.map((name, i) => {
              const found = findExercise(exercises, name);
              return (
                <li key={i} className="tpl-ex-item">
                  {(() => {
                    // Categoría: primero del ejercicio en Firestore, si no del default hardcodeado
                    const defaultEx = DEFAULT_EXERCISES.find((d) =>
                      normalize(d.name) === normalize(name)
                    );
                    const category = found?.category ?? defaultEx?.category ?? "";
                    const displayName = found?.name ?? name;
                    return (
                      <>
                        {category && <span className="tpl-ex-cat">{category}</span>}
                        <span className={`tpl-ex-name ${!found ? "tpl-ex-missing" : ""}`}>
                          {displayName}
                        </span>
                      </>
                    );
                  })()}
                </li>
              );
            })}
          </ul>

          {resolved.length > 0 && missing > 0 && (
            <p className="tpl-missing-hint">
              {missing === 1
                ? "El ejercicio tachado no se va a agregar porque lo borraste de tu lista."
                : `Los ${missing} ejercicios tachados no se van a agregar porque los borraste de tu lista.`}
            </p>
          )}

          <button
            className={`btn-primary full tpl-use-btn ${done ? "tpl-use-done" : ""}`}
            onClick={handleUse}
            disabled={saving || done || resolved.length === 0}
          >
            {saving ? (
              <><Loader size={15} className="spin" /> Guardando…</>
            ) : done ? (
              <><Check size={15} /> ¡Agregada a Mis Rutinas!</>
            ) : (
              <><Plus size={15} /> Agregar a Mis Rutinas</>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

// ── Componente principal ───────────────────────────────────────────────────
export function RoutineManager({ uid, onNavigateToMyRoutines }) {
  const { exercises }  = useExercises(uid);
  const { routines, loading, addRoutine, updateRoutine, deleteRoutine } = useRoutines(uid);

  const [tab, setTab]               = useState("mine");   // "mine" | "templates"
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName]             = useState("");
  const [saving, setSaving]         = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [showPickerFor, setShowPickerFor] = useState(null);
  const [confirmRoutine, setConfirmRoutine] = useState(null); // rutina a eliminar

  const handleCreate = async () => {
    if (!name.trim()) return;
    setSaving(true);
    await addRoutine(name.trim());
    setName("");
    setSaving(false);
    setShowCreateForm(false);
  };

  const handleAddExercise = async (routine, ex) => {
    const current = routine.exerciseIds ?? [];
    if (current.includes(ex.id)) return;
    await updateRoutine(routine.id, [...current, ex.id]);
  };

  const handleRemoveExercise = async (routine, exId) => {
    const updated = (routine.exerciseIds ?? []).filter((id) => id !== exId);
    await updateRoutine(routine.id, updated);
  };

  // Clona una plantilla como rutina personal del usuario
  const handleUseTemplate = async (template, exerciseIds) => {
    await addRoutine(template.name, exerciseIds);
    // Pequeña pausa para que el usuario vea el ✓ antes de cambiar de tab
    setTimeout(() => setTab("mine"), 1200);
  };

  return (
    <div className="section">
      {/* Tab switcher */}
      <div className="routine-tabs">
        <button
          className={`routine-tab ${tab === "mine" ? "active" : ""}`}
          onClick={() => setTab("mine")}
        >
          Mis Rutinas
          {routines.length > 0 && (
            <span className="routine-tab-badge">{routines.length}</span>
          )}
        </button>
        <button
          className={`routine-tab ${tab === "templates" ? "active" : ""}`}
          onClick={() => setTab("templates")}
        >
          <Sparkles size={13} />
          Plantillas
        </button>
      </div>

      {/* ── Vista: Mis Rutinas ── */}
      {tab === "mine" && (
        <>
          <div className="section-header">
            <span className="tpl-sub-hint">
              {routines.length === 0
                ? "Creá tu primera rutina o usá una plantilla"
                : `${routines.length} rutina${routines.length !== 1 ? "s" : ""}`}
            </span>
            <button className="btn-primary" onClick={() => setShowCreateForm(true)}>
              <Plus size={15} /> Crear
            </button>
          </div>

          {/* Modal crear rutina */}
          {showCreateForm && (
            <div className="modal-overlay" onClick={() => setShowCreateForm(false)}>
              <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                  <span className="modal-title">Nueva rutina</span>
                  <button className="btn-icon" onClick={() => setShowCreateForm(false)}><X size={18} /></button>
                </div>
                <div className="modal-form">
                  <div className="field">
                    <label className="label">Nombre de la rutina</label>
                    <input
                      className="input"
                      placeholder="Ej: Push, Pull, Piernas…"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <button className="btn-primary full" onClick={handleCreate} disabled={saving || !name.trim()}>
                    {saving ? <Loader size={15} className="spin" /> : <Plus size={15} />}
                    {saving ? "Guardando…" : "Crear rutina"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Modal selector de ejercicios */}
          {showPickerFor && (() => {
            const routine = routines.find((r) => r.id === showPickerFor);
            if (!routine) return null;
            return (
              <AddExerciseModal
                exercises={exercises}
                alreadyAdded={routine.exerciseIds ?? []}
                onAdd={(ex) => handleAddExercise(routine, ex)}
                onClose={() => setShowPickerFor(null)}
              />
            );
          })()}

          {confirmRoutine && (
            <ConfirmModal
              title="¿Eliminar rutina?"
              text={<><strong>"{confirmRoutine.name}"</strong> se eliminará. Los entrenamientos que ya registraste con ella no se borran.</>}
              onCancel={() => setConfirmRoutine(null)}
              onConfirm={() => { deleteRoutine(confirmRoutine.id); setConfirmRoutine(null); }}
            />
          )}

          {/* Lista de rutinas */}
          {loading ? (
            <div className="loading-state"><Loader size={24} className="spin" /></div>
          ) : routines.length === 0 ? (
            <div className="tpl-empty-state">
              <p>Todavía no tenés rutinas.</p>
              <button className="btn-ghost" onClick={() => setTab("templates")}>
                <Sparkles size={14} /> Ver plantillas sugeridas
              </button>
            </div>
          ) : (
            <ul className="routine-list">
              {routines.map((routine) => {
                const isOpen = expandedId === routine.id;
                const addedExercises = (routine.exerciseIds ?? [])
                  .map((id) => exercises.find((e) => e.id === id))
                  .filter(Boolean);

                return (
                  <li key={routine.id} className="routine-card">
                    <div className="routine-header">
                      <button
                        className="routine-toggle"
                        onClick={() => setExpandedId(isOpen ? null : routine.id)}
                      >
                        <div className="routine-info">
                          <span className="routine-name">{routine.name}</span>
                          <span className="routine-count">
                            {addedExercises.length} ejercicio{addedExercises.length !== 1 ? "s" : ""}
                          </span>
                        </div>
                        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                      <button className="btn-icon danger" onClick={() => setConfirmRoutine(routine)} title="Eliminar">
                        <Trash2 size={15} />
                      </button>
                    </div>

                    {isOpen && (
                      <div className="routine-exercises">
                        {addedExercises.length === 0 ? (
                          <p className="routine-empty-hint">Esta rutina no tiene ejercicios todavía.</p>
                        ) : (
                          <ul className="routine-ex-list">
                            {addedExercises.map((ex) => (
                              <li key={ex.id} className="routine-ex-item">
                                <div className="routine-ex-info">
                                  <span className="routine-ex-cat">{ex.category}</span>
                                  <span className="routine-ex-name">{ex.name}</span>
                                </div>
                                <button className="btn-icon danger" onClick={() => handleRemoveExercise(routine, ex.id)} title="Quitar">
                                  <X size={13} />
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                        <button className="btn-ghost mt-2" onClick={() => setShowPickerFor(routine.id)}>
                          <Plus size={14} /> Agregar ejercicio
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {/* ── Vista: Plantillas ── */}
      {tab === "templates" && (
        <>
          <p className="tpl-header-hint">
            Elegí una plantilla y agregala a tus rutinas con un toque. Después podés editarla libremente.
          </p>
          <div className="tpl-list">
            {TEMPLATES.map((tpl) => (
              <TemplateCard
                key={tpl.id}
                template={tpl}
                exercises={exercises}
                onUse={handleUseTemplate}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
