// src/components/PRModal.jsx
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Trophy, BellOff } from "lucide-react";

export function PRModal({ records, onClose, onDisable }) {
  useEffect(() => {
    if (!records.length) return;
    const t = setTimeout(onClose, 5000);
    return () => clearTimeout(t);
  }, [records]);

  if (!records.length) return null;

  const handleDisable = () => {
    onDisable();
    onClose();
  };

  return createPortal(
    <div className="pr-overlay" onClick={onClose}>
      <div className="pr-card" onClick={(e) => e.stopPropagation()}>
        <div className="pr-confetti">
          {[...Array(12)].map((_, i) => (
            <span key={i} className="pr-dot" style={{
              "--i": i,
              background: i % 3 === 0 ? "#D4AF37" : i % 3 === 1 ? "#c9963a" : "#f5e9c8",
            }} />
          ))}
        </div>

        <button className="pr-close" onClick={onClose}><X size={16} /></button>

        <div className="pr-trophy"><Trophy size={36} /></div>

        <h2 className="pr-title">
          {records.length === 1 ? "¡Nuevo Récord!" : `¡${records.length} Nuevos Récords!`}
        </h2>

        <ul className="pr-list">
          {records.map((r, i) => (
            <li key={i} className="pr-item">
              <span className="pr-exercise">{r.exerciseName}</span>
              <div className="pr-weights">
                <span className="pr-old">{r.prevMax} kg</span>
                <span className="pr-arrow">→</span>
                <span className="pr-new">{r.newMax} kg</span>
              </div>
            </li>
          ))}
        </ul>

        <p className="pr-sub">¡Seguí así! 💪</p>

        {/* Botón para desactivar desde el propio modal */}
        <button className="pr-disable-btn" onClick={handleDisable}>
          <BellOff size={13} /> No mostrar más
        </button>
      </div>
    </div>,
    document.body
  );
}
