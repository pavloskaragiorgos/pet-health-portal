import React from "react";
import "./SuccessModal.css";

export default function SuccessModal({ open, title, message, onClose }) {
  if (!open) return null;

  return (
    <div className="sm-overlay" role="dialog" aria-modal="true">
      <div className="sm-card">
        <div className="sm-icon">✓</div>

        <h2 className="sm-title">{title || "Επιτυχία"}</h2>
        <p className="sm-message">{message}</p>

        <div className="sm-actions">
          <button className="sm-btn" type="button" onClick={onClose}>
            ΟΚ
          </button>
        </div>
      </div>
    </div>
  );
}
