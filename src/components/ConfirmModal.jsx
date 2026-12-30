// src/components/ConfirmModal.jsx
import { createPortal } from "react-dom";
import { Trash2 } from "lucide-react";

export function ConfirmModal({ title, text, onConfirm, onCancel }) {
  return createPortal(
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal confirm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="confirm-icon"><Trash2 size={28} /></div>
        <h3 className="confirm-title">{title}</h3>
        <p className="confirm-text">{text}</p>
        <div className="confirm-actions">
          <button className="btn-ghost confirm-cancel" onClick={onCancel}>Cancelar</button>
          <button className="btn-danger" onClick={onConfirm}><Trash2 size={14} /> Eliminar</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
