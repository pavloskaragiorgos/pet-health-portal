import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Breadcrumbs from "../components/Breadcrumps";
import { MdSearch, MdKeyboardArrowDown, MdClose, MdArrowBack } from "react-icons/md";
import { FaRegCalendarAlt, FaRegClock } from "react-icons/fa";
import { TbVaccine } from "react-icons/tb";
import { BsScissors } from "react-icons/bs";
import AlertModal from "../components/AlertModal";
import { FaRegFileAlt } from "react-icons/fa";
import SurgeryIcon from "../components/SurgeryIcon";
import ExamineIcon from "../components/ExamineIcon";
import ConfirmationModal from "../components/ConfirmationModal";
import "./VetAppointments.css"; 
import "./Notifications.css";

const API_URL = "http://localhost:3001";

// --- Helpers ---
const serviceTranslations = {
  vaccine: "Εμβόλιο",
  surgery: "Χειρουργείο",
  sterilization: "Στείρωση",
  checkup: "Καταγραφή-Μεταβίβαση-Υιοθεσία",
  exam: "Εξέταση-Διάγνωση"
};

const getServiceIcon = (service) => {
  switch (service) {
    case 'vaccine': return <TbVaccine size={18} />;
    case 'surgery': return <SurgeryIcon style={{ width: '18px', height: '18px' }} color="currentColor" />;
    case 'sterilization': return <BsScissors size={18} />;
    case 'checkup': return <FaRegFileAlt size={18} style={{ transform: "rotate(180deg)" }} />;
    case 'exam': return <ExamineIcon size={18} color="currentColor" />;
    default: return <FaRegFileAlt size={16} />;
  }
};

const getStatusLabel = (status) => {
    switch (status) {
        case 'confirmed': return 'Επιβεβαιωμένο';
        case 'pending': return 'Σε εκκρεμότητα';
        case 'cancelled': return 'Ακυρωμένο';
        case 'passed': return 'Περασμένο';
        default: return status;
    }
};

const getStatusColor = (status) => {
    switch (status) {
        case 'confirmed': return '#1ec8bb'; 
        case 'pending': return '#f39146';   
        case 'cancelled': return '#a58586'; 
        case 'passed': return '#999999';    
        default: return '#666';
    }
};

// const isDatePast = (dateStr) => {
//     const appDate = new Date(dateStr);
//     const today = new Date();
//     today.setHours(0, 0, 0, 0);
//     return appDate < today;
// };
const isDatePast = (dateStr) => {
    const appDate = new Date(dateStr);
    const now = new Date(); // Gets the exact current date and time
    return appDate < now;
};

const VetAppointmentsGathered = () => {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [filteredAppointments, setFilteredAppointments] = useState([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [vetAFM, setVetAFM] = useState(null);

  // --- Modal State ---
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null); 
  const [targetApp, setTargetApp] = useState(null);
  const [cancelNote, setCancelNote] = useState("");
  
  // AlertModal state
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertType, setAlertType] = useState("info");

  // Helper function to show alerts
  const showAlert = (message, type = "info") => {
    setAlertMessage(message);
    setAlertType(type);
    setAlertOpen(true);
  };

  const storedUser = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem("mypet_user") || "null") : null;
  const gender = storedUser?.gender || null;

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("mypet_user"));
    if (storedUser && storedUser.role === "vet") {
      setVetAFM(storedUser.taxId);
      fetchAppointments(storedUser.taxId);
    } else {
      navigate("/");
    }
  }, [navigate]);

  useEffect(() => {
    // Create enriched appointments with calculated displayStatus
    let result = appointments.map(app => {
        const isPast = isDatePast(app.start);
        const displayStatus = (isPast && app.status !== 'cancelled') ? 'passed' : app.status;
        return { ...app, displayStatus };
    });
    
    // Sort by date (newest first)
    result.sort((a, b) => new Date(b.start) - new Date(a.start));

    // Filter by status and search
    result = result.filter(app => {
        // When filtering by pending or confirmed, only show appointments with that exact displayStatus
        if (filterStatus === "pending") {
            if (app.displayStatus !== "pending"|| app.displayStatus=="passed") return false;
        } else if (filterStatus === "confirmed") {
            if (app.displayStatus !== "confirmed") return false;
        } else if (filterStatus !== "all") {
            // For other statuses
            if (app.displayStatus !== filterStatus) return false;
        }
        
        // Filter by search query
        if (searchQuery.trim() !== "") {
            const query = searchQuery.trim();
            const chip = app.microchip || "";
            if (!chip.includes(query)) return false;
        }
        return true;
    });

    setFilteredAppointments(result);
  }, [appointments, filterStatus, searchQuery]);

  const fetchAppointments = async (taxId) => {
    try {
      const res = await fetch(`${API_URL}/appointments?vetAFM=${taxId}`);
      if (res.ok) {
        const data = await res.json();
        const myApps = data.filter(app => String(app.vetAFM) === String(taxId));
        setAppointments(myApps);
      }
    } catch (error) {
      console.error("Error fetching appointments:", error);
    } finally {
      setLoading(false);
    }
  };

  const createNotification = async (appointment, actionType, note) => {
    const ownerIdentifier = appointment.ownerAFM || appointment.ownerId || appointment.userId;
    if (!ownerIdentifier) return;

    try {
      // Get vet's gender from localStorage
      const storedUser = JSON.parse(localStorage.getItem("mypet_user"));
      const vetGender = storedUser?.gender || "male"; // Default to male
      const vetPronoun = vetGender === "female" ? "την" : "τον";

      const appDate = new Date(appointment.start).toLocaleDateString("el-GR");
      let type = "";
      let message = "";

      if (actionType === "accept") {
        type = "approval";
        message = `Το ραντεβού σας για ${appDate} επιβεβαιώθηκε.`;
      } else if (actionType === "reject") {
        type = "rejection";
        message = `Το ραντεβού σας για ${appDate} απορρίφθηκε.`;
      } else if (actionType === "cancel") {
        type = "cancelation";
        message = `Το ραντεβού σας για ${appDate} ακυρώθηκε.`;
      }
    
      if ((actionType === "cancel" || actionType === "reject") && note && note.trim() !== "") {
        message += `\nΣημείωση από ${vetPronoun} κτηνίατρο: ${note.trim()}`;
      }

      if (!type) return;

      let targetUserId = appointment.userId || appointment.ownerId || null;
      if (!targetUserId && appointment.ownerAFM) {
        try {
          const ures = await fetch(`${API_URL}/users?taxId=${appointment.ownerAFM}`);
          if (ures.ok) {
            const users = await ures.json();
            if (users.length > 0) targetUserId = users[0].id;
          }
        } catch (e) {}
      }
      if (!targetUserId) targetUserId = String(ownerIdentifier);

      const payload = {
        userId: targetUserId,
        vetId: vetAFM,
        appointmentId: appointment.id,
        type: type,
        message: message,
        createdAt: new Date().toISOString(),
        read: false
      };

      await fetch(`${API_URL}/notifications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    } catch (error) {
      console.error("Failed to create notification", error);
    }
  };

  // --- API LOGIC (Executes the change) ---
  const handleAction = async (app, action, note) => {
    try {
        if (action === "accept") {
          const res = await fetch(`${API_URL}/appointments/${app.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "confirmed" })
          });
          if (res.ok) {
            setAppointments(prev => prev.map(a => a.id === app.id ? { ...a, status: "confirmed" } : a));
            await createNotification(app, "accept");
          }
        } 
        else if (action === "reject") {
          const res = await fetch(`${API_URL}/appointments/${app.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "cancelled" })
          });
          if (res.ok) {
            setAppointments(prev => prev.map(a => a.id === app.id ? { ...a, status: "cancelled" } : a));
            await createNotification(app, "reject", note);
          }
        }
        else if (action === "cancel") {
          const res = await fetch(`${API_URL}/appointments/${app.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "cancelled" })
          });
          if (res.ok) {
            setAppointments(prev => prev.map(a => a.id === app.id ? { ...a, status: "cancelled" } : a));
            await createNotification(app, "cancel", note);
          }
        }
    } catch (err) {
        console.error(err);
        showAlert("Σφάλμα κατά την ενημέρωση.", "error");
    }
  };

  // --- BUTTON HANDLER (Decides if Modal is needed) ---
  const initiateAction = (app, action) => {
    if (action === "reject" || action === "cancel") {
        setTargetApp(app);
        setPendingAction(action);
        setIsConfirmOpen(true);
    } else {
        // Accept is instant
        handleAction(app, action);
    }
  };

  // --- MODAL HANDLERS ---
  const handleConfirm = () => {
    if (targetApp && pendingAction) {
        handleAction(targetApp, pendingAction, cancelNote);
    }
    setCancelNote("");
    closeModal();
  };

  const closeModal = () => {
    setIsConfirmOpen(false);
    setTargetApp(null);
    setPendingAction(null);
  };

  return (
    <div className="vet-appointments" style={{ height: 'auto', minHeight: '100vh' }}>
      <Breadcrumbs />
      
      <div className="Notifications-header" style={{ padding: '0', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
        <div className="Notifications-title-section">
            <h1 style={{ textAlign: "left", margin: 0 }}>Όλα Τα Ραντεβού</h1>
        </div>
      </div>

      <div className="appointments-toolbar" style={{ marginBottom: '24px', flexWrap: 'wrap' }}>
        <button 
            onClick={() => navigate(-1)} 
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#666', display: 'flex', alignItems: 'center' }}
            title="Πίσω"
        >
            <MdArrowBack size={28} />
        </button>
        <div className="toolbar-item filter-wrapper">
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="custom-select">
            <option value="all"> Όλα τα ραντεβού</option>
            <option value="confirmed"> Επιβεβαιωμένα</option>
            <option value="pending"> Σε εκκρεμότητα</option>
            <option value="cancelled"> Ακυρωμένα</option>
            <option value="passed"> Περασμένα</option>
            </select>
            <MdKeyboardArrowDown className="select-arrow-icon" size={20}/>
        </div>
        
        <div className="toolbar-item search-wrapper">
            <input 
            type="text" 
            placeholder="Αναζήτηση βάσει microchip" 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)} 
            className="search-input"
            />
            {searchQuery ? (
            <MdClose 
                className="search-icon" 
                size={20} 
                onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setSearchQuery(""); 
                }} 
                style={{ position: 'relative', zIndex: 10 }}
            />
            ) : (
            <MdSearch className="search-icon" size={20} />
            )}
        </div>
      </div>

      {loading ? (
         <div className="Notifications-loading">
            <p>Φόρτωση...</p>
         </div>
      ) : filteredAppointments.length === 0 ? (
        <div className="Notifications-empty">
            <h2>Δεν βρέθηκαν ραντεβού</h2>
        </div>
      ) : (
        <div className="Notifications-list">
            {filteredAppointments.map(app => {
                const statusColor = getStatusColor(app.displayStatus);

                return (
                    <div key={app.id} className="Notification-item" style={{ borderLeft: `6px solid ${statusColor}` }}>
                        <div className="Notification-item-header" style={{ cursor: 'default', alignItems: 'flex-start' }}>
                            <div className="Notification-icon-wrapper">
                                <div className="Notification-icon" style={{ background: statusColor }}>
                                    {getServiceIcon(app.service)}
                                </div>
                            </div>

                            <div className="Notification-content-preview">
                                <div style={{ marginBottom: '6px' }}>
                                    <span className="Notification-type" lang= "el" style={{ background: statusColor, color: 'white', fontSize: '11px', fontWeight: 'bold' }}>
                                        {getStatusLabel(app.displayStatus)}
                                    </span>
                                </div>

                                <div className="Notification-type-and-title">
                                    <h3 className="Notification-title" style={{ fontWeight: 'bold', fontSize: '16px', color: '#333' }}>
                                        {serviceTranslations[app.service] || app.service}
                                    </h3>
                                </div>

                                <div className="app-info-group" style={{ marginTop: '12px' }}>
                                    <p style={{ margin: 0, alignItems: 'center', display: 'flex', gap: '6px', color: '#555' }}>
                                        <FaRegCalendarAlt style={{ minWidth: '16px' }} /> 
                                        <strong style={{ color: statusColor }}>Ημερομηνία:</strong> 
                                        {new Date(app.start).toLocaleDateString("el-GR", { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                                    </p>
                                    <p style={{ margin: 0, alignItems: 'center', display: 'flex', gap: '6px', color: '#555' }}>
                                        <FaRegClock style={{ minWidth: '16px' }} /> 
                                        <strong style={{ color: statusColor }}>Ώρα:</strong> 
                                        {new Date(app.start).toLocaleTimeString("el-GR", { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                    <p style={{ margin: 0, alignItems: 'center', display: 'flex', gap: '6px', color: '#555' }}>
                                        <strong style={{ color: statusColor }}>Microchip:</strong> {app.microchip}
                                    </p>
                                    <p style={{ margin: 0, alignItems: 'center', display: 'flex', gap: '6px', color: '#555' }}>
                                        <strong style={{ color: statusColor }}>Ιδιοκτήτης:</strong> {app.ownerName}
                                    </p>
                                    <p style={{ margin: 0, alignItems: 'center', display: 'flex', gap: '6px', color: '#555' }}>
                                        <strong style={{ color: statusColor }}>Τηλέφωνο:</strong> {app.ownerPhone}
                                    </p>
                                    {app.detail && (
                                        <p style={{ margin: 0, alignItems: 'center', display: 'flex', gap: '6px', color: '#555' }}>
                                            <strong style={{ color: statusColor }}>Σχόλιο:</strong> {app.detail}
                                        </p>
                                    )}
                                </div>

                                <div className="Notification-actions" style={{ marginTop: '16px', borderTop: '1px solid #eee', paddingTop: '12px' }}>
                                    {app.displayStatus === 'pending' && (
                                        <>
                                            <button className="Notification-action-btn reject" onClick={() => initiateAction(app, 'reject')}>
                                                <i className="fa-solid fa-times"></i> Απόρριψη
                                            </button>
                                            <button className="Notification-action-btn primary" onClick={() => initiateAction(app, 'accept')}>
                                                <i className="fa-solid fa-check"></i> Αποδοχή
                                            </button>
                                        </>
                                    )}

                                    {app.displayStatus === 'confirmed' && (
                                        <button className="Notification-action-btn reject" onClick={() => initiateAction(app, 'cancel')}>
                                            <i className="fa-solid fa-ban"></i> Ακύρωση
                                        </button>
                                    )}
                                </div>

                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
      )}

      {/* --- CONFIRMATION MODAL --- */}
      <ConfirmationModal
        isOpen={isConfirmOpen}
        onClose={closeModal}
        onConfirm={handleConfirm}
        title={pendingAction === "reject" ? "Επιβεβαίωση Απόρριψης" : "Επιβεβαίωση Ακύρωσης"}
        message={pendingAction === "reject" 
            ? "Είστε {pronoun} ότι θέλετε να απορρίψετε το ραντεβού; Αυτό θα διαγράψει το ραντεβού και θα ειδοποιήσει τον ιδιοκτήτη." 
            : "Είστε {pronoun} ότι θέλετε να ακυρώσετε το ραντεβού; Αυτό θα ειδοποιήσει τον ιδιοκτήτη."}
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
      <AlertModal 
        open={alertOpen} 
        message={alertMessage} 
        type={alertType}
        onClose={() => setAlertOpen(false)}
      />
    </div>
  );
};

export default VetAppointmentsGathered;