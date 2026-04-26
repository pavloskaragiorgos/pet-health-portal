import React from "react";
import "./ConfirmationModal.css";

console.log("ConfirmationModal RENDERED");

const ConfirmationModal = ({ isOpen, onClose, onConfirm, title, message, confirmLabel = "Ναι", gender, children }) => {
  if (!isOpen) return null;

  const pronoun = gender === "female" ? "σίγουρη" : "σίγουρος";

  return (
    <div className="cm-overlay" onClick={onClose}>
      <div className="cm-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className="cm-close" onClick={onClose} aria-label="Close">×</button>
        <div className="cm-content">
          <h3 className="cm-title">{title}</h3>
          <p className="cm-message">{message.replace("{pronoun}", pronoun)}</p>
          {children}
          <div className="cm-actions">
            <button className="cm-btn cm-cancel" onClick={onClose}>Ακύρωση</button>
            <button className="cm-btn cm-confirm" onClick={onConfirm}>{confirmLabel}</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;
