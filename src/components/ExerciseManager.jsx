// src/components/ExerciseManager.jsx
import { useState } from "react";
import { useExercises } from "../hooks/useFirestore";
import { CATEGORIES } from "../data/defaultExercises";
import { Trash2, Plus, Loader, ChevronDown, ChevronUp, X, Pencil } from "lucide-react";

export function ExerciseManager({ uid }) {
  const { exercises, loading, addExercise, updateExercise, deleteExerciseWithCascade } = useExercises(uid);

  // Modal crear
  const [showForm, setShowForm]   = useState(false);
  const [name, setName]           = useState("");
  const [category, setCategory]   = useState("Personalizado");
  const [saving, setSaving]       = useState(false);

  // Modal editar
  const [editEx, setEditEx]       = useState(null); // ejercicio a editar
  const [editName, setEditName]   = useState("");
  const [editCat, setEditCat]     = useState("");
  const [editSaving, setEditSaving] = useState(false);

  // Modal confirmar eliminación
  const [confirmEx, setConfirmEx] = useState(null); // ejercicio a eliminar
  const [deleting, setDeleting]   = useState(false);

  // Categorías expandidas
  const [openCats, setOpenCats]   = useState({});
  const toggleCat = (cat) => setOpenCats((prev) => ({ ...prev, [cat]: !prev[cat] }));

  // ── Crear ──
  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    await addExercise(name, category);
    setName(""); setCategory("Personalizado");
    setSaving(false); setShowForm(false);
  };

  // ── Editar ──
  const openEdit = (ex) => {
    setEditEx(ex);
    setEditName(ex.name);
    setEditCat(ex.category || "Personalizado");
  };

  const handleEdit = async () => {
    if (!editName.trim()) return;
    setEditSaving(true);
    await updateExercise(editEx.id, editName, editCat);
    setEditSaving(false);
    setEditEx(null);
  };

  // ── Eliminar con cascada ──
  const handleDelete = async () => {
    setDeleting(true);
    await deleteExerciseWithCascade(confirmEx.id);
    setDeleting(false);
    setConfirmEx(null);
  };

  // Agrupar por categoría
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

  return (
    <div className="section">
      <div className="section-header">
        <h2 className="section-title">Ejercicios</h2>
        <button className="btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={15} /> Crear ejercicio
        </button>
      </div>

      {/* ── Modal crear ── */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Nuevo ejercicio</span>
              <button className="btn-icon" onClick={() => setShowForm(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleAdd} className="modal-form">
              <div className="field">
                <label className="label">Nombre</label>
                <input className="input" placeholder="Ej: Remo con Cable" value={name}
                  onChange={(e) => setName(e.target.value)} autoFocus />
              </div>
              <div className="field">
                <label className="label">Categoría</label>
                <div className="select-wrap">
                  <select className="input select" value={category} onChange={(e) => setCategory(e.target.value)}>
                    {[...CATEGORIES, "Personalizado"].map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <ChevronDown size={16} className="select-icon" />
                </div>
              </div>
              <button className="btn-primary full" type="submit" disabled={saving}>
                {saving ? <Loader size={15} className="spin" /> : <Plus size={15} />}
                {saving ? "Guardando…" : "Agregar ejercicio"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal editar ── */}
      {editEx && (
        <div className="modal-overlay" onClick={() => setEditEx(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Editar ejercicio</span>
              <button className="btn-icon" onClick={() => setEditEx(null)}><X size={18} /></button>
            </div>
            <div className="modal-form">
              <div className="field">
                <label className="label">Nombre</label>
                <input className="input" value={editName}
                  onChange={(e) => setEditName(e.target.value)} autoFocus />
              </div>
              <div className="field">
                <label className="label">Categoría</label>
                <div className="select-wrap">
                  <select className="input select" value={editCat} onChange={(e) => setEditCat(e.target.value)}>
                    {[...CATEGORIES, "Personalizado"].map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <ChevronDown size={16} className="select-icon" />
                </div>
              </div>
              <button className="btn-primary full" onClick={handleEdit} disabled={editSaving || !editName.trim()}>
                {editSaving ? <Loader size={15} className="spin" /> : <Pencil size={15} />}
                {editSaving ? "Guardando…" : "Guardar cambios"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal confirmar eliminación ── */}
      {confirmEx && (
        <div className="modal-overlay" onClick={() => setConfirmEx(null)}>
          <div className="modal confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="confirm-icon"><Trash2 size={28} /></div>
            <h3 className="confirm-title">¿Eliminar ejercicio?</h3>
            <p className="confirm-text">
              <strong>"{confirmEx.name}"</strong> se eliminará de todos tus ejercicios y será removido de cualquier rutina donde esté incluido. Esta acción no se puede deshacer.
            </p>
            <div className="confirm-actions">
              <button className="btn-ghost confirm-cancel" onClick={() => setConfirmEx(null)}>
                Cancelar
              </button>
              <button className="btn-danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? <Loader size={14} className="spin" /> : <Trash2 size={14} />}
                {deleting ? "Eliminando…" : "Eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Lista agrupada ── */}
      {loading ? (
        <div className="loading-state"><Loader size={24} className="spin" /></div>
      ) : (
        <div className="category-list">
          {orderedCats.map((cat) => {
            const isOpen = openCats[cat] !== false;
            const items  = grouped[cat] ?? [];
            return (
              <div key={cat} className="category-group">
                <button className="category-header" onClick={() => toggleCat(cat)}>
                  <span className="category-name">{cat}</span>
                  <span className="category-count">{items.length}</span>
                  {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>

                {isOpen && (
                  <ul className="exercise-list">
                    {items.map((ex) => (
                      <li key={ex.id} className="exercise-item">
                        <span>{ex.name}</span>
                        <div className="exercise-actions">
                          <button
                            className="btn-icon"
                            onClick={() => openEdit(ex)}
                            title="Editar"
                            style={{ color: "var(--text-muted)" }}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            className="btn-icon danger"
                            onClick={() => setConfirmEx(ex)}
                            title="Eliminar"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
