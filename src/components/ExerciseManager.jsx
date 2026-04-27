// src/components/ExerciseManager.jsx
import { useState } from "react";
import { useExercises } from "../hooks/useFirestore";
import { CATEGORIES } from "../data/defaultExercises";
import { Trash2, Plus, Loader, ChevronDown, ChevronUp, X } from "lucide-react";

export function ExerciseManager({ uid }) {
  const { exercises, loading, addExercise, deleteExercise } = useExercises(uid);

  // Modal crear ejercicio
  const [showForm, setShowForm] = useState(false);
  const [name, setName]         = useState("");
  const [category, setCategory] = useState("Personalizado");
  const [saving, setSaving]     = useState(false);

  // Qué categorías están expandidas
  const [openCats, setOpenCats] = useState({});
  const toggleCat = (cat) =>
    setOpenCats((prev) => ({ ...prev, [cat]: !prev[cat] }));

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    await addExercise(name, category);
    setName("");
    setCategory("Personalizado");
    setSaving(false);
    setShowForm(false);
  };

  // Agrupar ejercicios por categoría
  const grouped = exercises.reduce((acc, ex) => {
    const cat = ex.category || "Personalizado";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(ex);
    return acc;
  }, {});

  // Orden: categorías predeterminadas primero, luego "Personalizado"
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

      {/* Modal crear ejercicio */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Nuevo ejercicio</span>
              <button className="btn-icon" onClick={() => setShowForm(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAdd} className="modal-form">
              <div className="field">
                <label className="label">Nombre</label>
                <input
                  className="input"
                  placeholder="Ej: Remo con Cable"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="field">
                <label className="label">Categoría</label>
                <div className="select-wrap">
                  <select
                    className="input select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {[...CATEGORIES, "Personalizado"].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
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

      {/* Lista agrupada */}
      {loading ? (
        <div className="loading-state"><Loader size={24} className="spin" /></div>
      ) : (
        <div className="category-list">
          {orderedCats.map((cat) => {
            const isOpen = openCats[cat] !== false; // abierto por defecto
            const items = grouped[cat] ?? [];
            return (
              <div key={cat} className="category-group">
                <button
                  className="category-header"
                  onClick={() => toggleCat(cat)}
                >
                  <span className="category-name">{cat}</span>
                  <span className="category-count">{items.length}</span>
                  {isOpen
                    ? <ChevronUp size={15} />
                    : <ChevronDown size={15} />}
                </button>

                {isOpen && (
                  <ul className="exercise-list">
                    {items.map((ex) => (
                      <li key={ex.id} className="exercise-item">
                        <span>{ex.name}</span>
                        <button
                          className="btn-icon danger"
                          onClick={() => deleteExercise(ex.id)}
                          title="Eliminar"
                        >
                          <Trash2 size={15} />
                        </button>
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
