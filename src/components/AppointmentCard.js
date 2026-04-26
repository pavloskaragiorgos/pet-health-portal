import React, { useState } from "react";
import { MdClose } from "react-icons/md";
import { FaRegCalendarAlt, FaRegClock } from "react-icons/fa";
import { TbVaccine } from "react-icons/tb";
import { BsScissors } from "react-icons/bs";
import { FaRegFileAlt } from "react-icons/fa";
import SurgeryIcon from "./SurgeryIcon"; // Assuming you have this in the same folder
import "./AppointmentCard.css";
import ConfirmationModal from "./ConfirmationModal";

const AppointmentCard = ({ appointment, onClose, onAction }) => {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [cancelNote, setCancelNote] = useState("");

  const storedUser = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem("mypet_user") || "null") : null;
  const gender = storedUser?.gender || null;

  if (!appointment) return null;

  const { status, type, date, time, microchip, ownerName, ownerPhone, detail, start } = appointment;

  // --- NEW: Helper to check if date is past ---
  const isPast = (() => {
    if (!start) return false;
    const appDate = new Date(start);
    const today = new Date();
    // Reset time to compare dates only, or keep time if you want strict hour comparison
    today.setHours(0, 0, 0, 0); 
    appDate.setHours(0, 0, 0, 0);
    return appDate < today;
  })();

  // --- UPDATED: Helper to determine styles based on status/past ---
  const getStatusConfig = (status) => {
    // Priority Rule: If it's in the past, override everything else
    if (isPast) {
        return {
            className: "card-passed",
            statusLabel: " Περασμένο",
            color: "#999999"
        };
    }

    switch (status) {
      case "confirmed":
        return {
          className: "card-confirmed",
          statusLabel: " Επιβεβαιωμένο",
          color: "#1ec8bb"
        };
      case "pending":
        return {
          className: "card-pending",
          statusLabel: " Σε εκκρεμότητα",
          color: "#f39146"
        };
      case "cancelled":
        return {
          className: "card-cancelled",
          statusLabel: " Ακυρωμένο",
          color: "#a58586"
        };
      default:
        return {
          className: "card-default",
          statusLabel: status,
          color: "#333"
        };
    }
  };

  // Helper to get Icon based on type
  const getTypeIcon = (type) => {
    switch (type) {
      case "vaccine": return <TbVaccine size={18} />;
      case "surgery": return <SurgeryIcon style={{ width: '18px', height: '18px' }} color="currentColor" />;
      case "sterilization": return <BsScissors size={18} />;
      default: return <FaRegFileAlt size={16} />;
    }
  };

  const config = getStatusConfig(status);

  const handleActionClick = (action) => {
    if (action === "cancel" || action === "reject") {
      setPendingAction(action);
      setIsConfirmOpen(true);
    } else {
      onAction(action);
    }
  };

  const handleConfirm = () => {
    setIsConfirmOpen(false);
    if (pendingAction === "cancel" || pendingAction === "reject") {
      onAction(pendingAction, cancelNote);
      setCancelNote("");
    } else {
      onAction(pendingAction);
    }
    setPendingAction(null);
  };

  const handleCloseConfirm = () => {
    setIsConfirmOpen(false);
    setPendingAction(null);
  };

  return (
    <div className={`appointment-card ${config.className}`}>
      {/* Header */}
      <div className="app-card-header">
        <h3 style={{ color: "#333" }}>PANTEBOY</h3>
        <button className="app-card-close" onClick={onClose}>
          <MdClose size={24} />
        </button>
      </div>

      <div className="app-card-divider"></div>

      {/* Body Content */}
      <div className="app-card-body">
        <div className="app-row">
          <FaRegCalendarAlt className="app-icon" />
          <span>{date}</span>
        </div>
        <div className="app-row">
          <FaRegClock className="app-icon" />
          <span>{time}</span>
        </div>

        <div className="app-info-group">
          <p><strong>microchip:</strong> <span>{microchip}</span></p>
          <p><strong>Όνομα Ιδιοκτήτη:</strong> <span>{ownerName}</span></p>
          <p><strong>Τηλέφωνο:</strong> <span>{ownerPhone}</span></p>
        </div>

        <div className="app-purpose-row">
          <strong>Σκοπός ραντεβού:</strong>
          <span className="app-type-icon" style={{ color: config.color }}>
            {getTypeIcon(type)}
          </span>
          <span>{detail}</span>
        </div>

        <div className="app-status-row">
          <strong>Κατάσταση:</strong>
          <span style={{ color: config.color }}>{config.statusLabel}</span>
        </div>
      </div>

      {/* Actions / Footer - Renders differently based on status AND PAST check */}
      <div className="app-card-footer">
        
        {/* CASE: PAST (Overrides all other statuses for actions) */}
        {!isPast && (
            // IF NOT PAST, RENDER NORMAL ACTIONS
            <>
                {/* CASE: CONFIRMED */}
                {status === "confirmed" && (
                <button className="btn-action btn-red" onClick={() => handleActionClick("cancel")}>
                  <i className="fa-solid fa-ban"></i> Ακύρωση
                </button>
                )}

                {/* CASE: PENDING */}
                {status === "pending" && (
                <>
                  <button className="btn-action btn-red" onClick={() => handleActionClick("reject")}>
                   <i className="fa-solid fa-times"></i>Απόρριψη
                  </button>
                  <button className="btn-action btn-green" onClick={() => handleActionClick("accept")}>
                   <i className="fa-solid fa-check"></i>Αποδοχή
                  </button>
                </>
                )}

                {/* CASE: CANCELLED */}
                {status === "cancelled" && (
                <div className="cancel-actions-wrapper">
                    <p className="cancel-question">Θέλετε να ξανακάνετε το slot διαθέσιμο;</p>
                    <div className="cancel-buttons">
                <button className="btn-action btn-red" onClick={() => handleActionClick("keep-cancelled")}>
                        Όχι
                    </button>
                <button className="btn-action btn-green" onClick={() => handleActionClick("restore-slot")}>
                        Ναι
                    </button>
                    </div>
                </div>
                )}
            </>
        )}

      </div>
    <ConfirmationModal
      isOpen={isConfirmOpen}
      onClose={handleCloseConfirm}
      onConfirm={handleConfirm}
      title={pendingAction === "reject" ? "Επιβεβαίωση Απόρριψης" : "Επιβεβαίωση Ακύρωσης"}
      message={pendingAction === "reject" ? "Είστε {pronoun} ότι θέλετε να απορρίψετε το ραντεβού; Αυτό θα διαγράψει το ραντεβού και θα ειδοποιήσει τον ιδιοκτήτη." : "Είστε {pronoun} ότι θέλετε να ακυρώσετε το ραντεβού; Αυτό θα ειδοποιήσει τον ιδιοκτήτη."}
      confirmLabel="Επιβεβαίωση"
      gender={gender}
    >

      {(pendingAction === "cancel" || pendingAction === "reject") && (
        <div style={{ marginTop: 16 }}>
          <label style={{ fontWeight: 500, display: "block", marginBottom: 6 }}>Σημείωση (προαιρετικό):</label>
          <textarea
            value={cancelNote}
            onChange={e => setCancelNote(e.target.value)}
            rows={3}
            style={{ width: "96%", borderRadius: 6, border: "1px solid #ccc", padding: 8, resize: "vertical" }}
            placeholder="Γράψτε ένα μήνυμα..."
          />
        </div>
      )}
    </ConfirmationModal>
    </div>
  );
};

export default AppointmentCard;