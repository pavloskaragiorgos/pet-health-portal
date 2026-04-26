import React from 'react';
import './AlertModal.css';

const AlertModal = ({ open, message, type = 'info', onClose }) => {
  if (!open) return null;

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <span className="alert-icon success">✓</span>;
      case 'error':
        return <span className="alert-icon error">✕</span>;
      case 'warning':
        return <span className="alert-icon warning">⚠</span>;
      case 'info':
      default:
        return <span className="alert-icon info">ℹ</span>;
    }
  };

  return (
    <div className="alert-modal-overlay" onClick={onClose}>
      <div className="alert-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="alert-modal-header">
          {getIcon()}
          <div className="alert-modal-title">
            {type === 'success' && 'Επιτυχία'}
            {type === 'error' && 'Σφάλμα'}
            {type === 'warning' && 'Προειδοποίηση'}
            {type === 'info' && 'Ενημέρωση'}
          </div>
        </div>
        <div className="alert-modal-message">{message}</div>
        <div className="alert-modal-footer">
          <button className="alert-modal-button" onClick={onClose}>
            Κλείσιμο
          </button>
        </div>
      </div>
    </div>
  );
};

export default AlertModal;
