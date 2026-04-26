import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Breadcrumbs from "../components/Breadcrumps";
import AlertModal from "../components/AlertModal";
// Icons
import { TbVaccine } from "react-icons/tb";
import { BsScissors } from "react-icons/bs";
import { FaRegFileAlt, FaRegCalendarAlt, FaRegClock } from "react-icons/fa"; // Added Calendar/Clock icons
import SurgeryIcon from "../components/SurgeryIcon"; 
import ExamineIcon from "../components/ExamineIcon"; 
import "./Notifications.css";
import ConfirmationModal from "../components/ConfirmationModal";

const API_URL = "http://localhost:3001";
// Add this helper to map status to colors
const getStatusColor = (status) => {
  switch (status) {
    case 'confirmed': return '#1ec8bb'; // Turquoise
    case 'pending': return '#f39146';   // Orange
    case 'cancelled': return '#a58586'; // Brown/Red
    case 'passed': return '#999999';    // Grey
    default: return '#ccc';
  }
};
const Notifications = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [acceptanceSuccess, setAcceptanceSuccess] = useState(null);
  const [rejectionSuccess, setRejectionSuccess] = useState(null);
  
  // State to cache fetched appointment details { [appointmentId]: data }
  const [appointmentDetails, setAppointmentDetails] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmNotification, setConfirmNotification] = useState(null);
  const [deleteAllHovered, setDeleteAllHovered] = useState(false);
  
  // AlertModal state
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertType, setAlertType] = useState("info");

  const [cancelNote, setCancelNote] = useState("");

  // Helper function to show alerts
  const showAlert = (message, type = "info") => {
    setAlertMessage(message);
    setAlertType(type);
    setAlertOpen(true);
  };

  // Helper for Service Icons
  const getTypeIcon = (type) => {
    switch (type) {
      case "vaccine": return <TbVaccine size={18} />;
      case "surgery": return <SurgeryIcon style={{ width: '18px', height: '18px' }} color="currentColor" />;
      case "sterilization": return <BsScissors size={18} />;
      case "checkup": return <FaRegFileAlt size={18} style={{ transform: "rotate(180deg)" }} />;
      case "exam": return <ExamineIcon size={18} color="currentColor" />;
      default: return <FaRegFileAlt size={16} />;
    }
  };

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("mypet_user"));
    if (!storedUser) {
      navigate("/");
      return;
    }
    setUser(storedUser);
    fetchNotifications(storedUser.id);

    // Poll for new notifications
    const interval = setInterval(() => fetchNotifications(storedUser.id), 5000);
    return () => clearInterval(interval);
  }, [navigate]);

  useEffect(() => {
    if (acceptanceSuccess || rejectionSuccess) {
      const timer = setTimeout(() => {
        navigate("/");
      }, 3000); 
      return () => clearTimeout(timer);
    }
  }, [acceptanceSuccess, rejectionSuccess, navigate]);

  const fetchNotifications = async (userId) => {
    if (!userId) return;
    try {
      const response = await fetch(`${API_URL}/notifications?userId=${userId}`);
      if (response.ok) {
        const data = await response.json();
        const myNotifications = data.filter(n => String(n.userId) === String(userId));
        const sorted = myNotifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setNotifications(sorted);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setLoading(false); // Crucial: Stop loading spinner
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      await fetch(`${API_URL}/notifications/${notificationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isRead: true })
      });
      setNotifications(prev => prev.map(n => 
        n.id === notificationId ? { ...n, isRead: true } : n
      ));
    } catch (error) {
      console.error("Error marking as read:", error);
    }
  };

  const handleMarkAllAsRead = async () => {
    const unreadIds = notifications.filter(n => !n.isRead).map(n => n.id);
    for (const id of unreadIds) {
      await handleMarkAsRead(id);
    }
  };

  const handleDelete = async (notificationId) => {
    try {
      const response = await fetch(`${API_URL}/notifications/${notificationId}`, {
        method: "DELETE"
      });
      if (response.ok) {
        setNotifications(notifications.filter(n => n.id !== notificationId));
        setExpandedId(null);
      }
    } catch (error) {
      console.error("Error deleting notification:", error);
    }
  };

  const handleDeleteAll = async () => {
    // Get all notifications except pet-found ones
    const notificationsToDelete = notifications.filter(n => n.type !== 'pet-found');
    
    try {
      // Delete each notification
      for (const notification of notificationsToDelete) {
        await fetch(`${API_URL}/notifications/${notification.id}`, {
          method: "DELETE"
        });
      }
      
      // Update state to keep only pet-found notifications
      setNotifications(notifications.filter(n => n.type === 'pet-found'));
      setExpandedId(null);
    } catch (error) {
      console.error("Error deleting notifications:", error);
    }
  };

  // --- EXPAND LOGIC: FETCH DETAILS ON CLICK ---
  const handleExpandClick = async (id) => {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(id);

    const notification = notifications.find(n => n.id === id);
    if (!notification) return;

    if (!notification.isRead) {
      handleMarkAsRead(id);
    }

    // If it's an appointment notification and we haven't loaded the details yet, fetch them
if (notification.type === 'appointment' && notification.appointmentId) {        try {
            const res = await fetch(`${API_URL}/appointments/${notification.appointmentId}`);
            if (res.ok) {
                const data = await res.json();
                setAppointmentDetails(prev => ({...prev, [notification.appointmentId]: data}));
            }
        } catch (error) {
            console.error("Failed to fetch appointment details:", error);
        }
    }
  };

  const handleNotificationAction = (notification) => {
    if (!notification.isRead) handleMarkAsRead(notification.id);
    if (notification.actionUrl) navigate(notification.actionUrl);
  };

  // --- HANDLERS (Pet Found / Vet Actions) ---
  const handleAcceptPetFound = async (notification) => {
    try {
        if (notification.petDeclarationId) {
          const response = await fetch(`${API_URL}/petDeclarations/${notification.petDeclarationId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "resolved", resolvedDate: new Date().toISOString() })
          });
          const declRes = await fetch(`${API_URL}/petDeclarations/${notification.petDeclarationId}`);
        
        if (declRes.ok) {
            const declData = await declRes.json();
            
            // B. If a petId exists, update that specific Pet Record
            if (declData.petId) {
                await fetch(`${API_URL}/petRecords/${declData.petId}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ 
                        lastDeclarationType: "found", // <--- Updates the button/status in UI
                        lastDeclarationDate: new Date().toISOString()
                    })
                });
            }
        }

          if (response.ok) {
            await handleDelete(notification.id);
            setAcceptanceSuccess({ petName: notification.petName, finderName: notification.finderName, photo: notification.photo });
          }
        }
      } catch (error) { console.error(error); }
  };
  
  const handleRejectPetFound = async (notification) => {
     await handleDelete(notification.id);
     setRejectionSuccess({ petName: notification.petName, finderName: notification.finderName });
  };

const createOwnerNotification = async (appointment, type, vet, note) => {
  try {
    const appDate = new Date(appointment.start).toLocaleDateString("el-GR");
    let msg = "";
    if (type === "approval") msg = `Το ραντεβού σας για ${appDate} επιβεβαιώθηκε.`;
    if (type === "rejection") msg = `Το ραντεβού σας για ${appDate} απορρίφθηκε.`;
    if (type === "rejection" && note && note.trim() !== "") {
      msg += `\nΣημείωση κτηνιάτρου: ${note.trim()}`;
    }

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
    if (!targetUserId) targetUserId = String(appointment.ownerAFM || appointment.ownerId || appointment.userId || "");

    const payload = {
      userId: targetUserId,
      vetId: vet?.taxId || vet?.id || null,
      appointmentId: appointment.id,
      type: type === "approval" ? "approval" : "rejection",
      message: msg,
      createdAt: new Date().toISOString(),
      isRead: false
    };

    await fetch(`${API_URL}/notifications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  } catch (err) {
    console.error(err);
  }
};

  const handleVetAcceptAppointment = async (notification, e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    if (!notification.appointmentId) return;
    try {
      const ares = await fetch(`${API_URL}/appointments/${notification.appointmentId}`);
      if (!ares.ok) throw new Error("Appointment not found");
      const appointment = await ares.json();

      const pres = await fetch(`${API_URL}/appointments/${appointment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "confirmed" })
      });

      if (pres.ok) {
        await createOwnerNotification(appointment, "approval", user);
        await handleDelete(notification.id);
      }
    } catch (err) {
      console.error(err);
      showAlert("Σφάλμα κατά την αποδοχή.", "error");
    }
  };

const handleVetRejectAppointment = async (notification, e, note) => {
  if (e && e.stopPropagation) e.stopPropagation();
  if (!notification.appointmentId) return;
  try {
    const ares = await fetch(`${API_URL}/appointments/${notification.appointmentId}`);
    if (!ares.ok) throw new Error("Appointment not found");
    const appointment = await ares.json();

    const dres = await fetch(`${API_URL}/appointments/${appointment.id}`, { method: "DELETE" });
    if (dres.ok) {
      await createOwnerNotification(appointment, "rejection", user, note);
      await handleDelete(notification.id);
    }
  } catch (err) {
    console.error(err);
    showAlert("Σφάλμα κατά την απόρριψη.", "error");
  }
};

  const openRejectConfirm = (notification, e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    setConfirmNotification(notification);
    setConfirmOpen(true);
  };

const onConfirmReject = async () => {
  if (!confirmNotification) return;
  try {
    await handleVetRejectAppointment(confirmNotification, null, cancelNote);
  } catch (err) {
    console.error(err);
  } finally {
    setConfirmOpen(false);
    setConfirmNotification(null);
    setCancelNote("");
  }
};

  const getNotificationIcon = (type) => {
    switch (type) {
      case "appointment": return "fa-calendar-check";
      case "pet-found": return "fa-paw";
      default: return "fa-bell";
    }
  };
  const getNotificationTypeLabel = (type) => {
    switch (type) {
      case "appointment": return "Ραντεβού";
      case "pet-found": return "Βρέθηκε Κατοικίδιο";
      default: return "Ειδοποίηση";
    }
  };

  if (loading) return (
    <div className="Notifications-container">
       <div className="Notifications-loading">
          <i className="fa-solid fa-spinner fa-spin"></i>
          <p>Φόρτωση ειδοποιήσεων...</p>
       </div>
    </div>
  );

  if (acceptanceSuccess) return (
    <div className="Notifications-container">
        <div className="Notification-success">
            <i className="fa-solid fa-circle-check"></i>
            <h2>Το κατοικίδιό σας έχει ανακτηθεί!</h2>
            <div className="Notification-success-pet-info">
               <p><strong>Κατοικίδιο:</strong> {acceptanceSuccess.petName}</p>
               <p><strong>Βρέθηκε από:</strong> {acceptanceSuccess.finderName}</p>
               {acceptanceSuccess.photo && <img src={acceptanceSuccess.photo} alt="pet" className="Notification-success-photo"/>}
            </div>
            <p className="Notification-success-redirect">Ανακατεύθυνση στην αρχική σελίδα...</p>
        </div>
    </div>
  );

  if (rejectionSuccess) return (
    <div className="Notifications-container">
        <div className="Notification-rejection">
            <i className="fa-solid fa-circle-xmark"></i>
            <h2>Η ειδοποίηση απορρίφθηκε</h2>
            <div className="Notification-rejection-info">
               <p>Ο/Η <strong>{rejectionSuccess.finderName}</strong> θα ειδοποιηθεί ότι το κατοικίδιο <strong>{rejectionSuccess.petName}</strong> δεν είναι το δικό σας.</p>
            </div>
            <p className="Notification-rejection-redirect">Ανακατεύθυνση στην αρχική σελίδα...</p>
        </div>
    </div>
  );

  const unreadCount = notifications.filter(n => !n.isRead).length;
  const deletableNotifications = notifications.filter(n => n.type !== 'pet-found');
  const canDeleteAll = deletableNotifications.length > 0;

  return (
    <div className="Notifications-container">
      <Breadcrumbs />
      <div className="Notifications-header">
        <div className="Notifications-title-section">
          <i className="fa-solid fa-bell"></i>
          <h1>Ειδοποιήσεις</h1>
        </div>
        <div className="Notifications-header-actions">
          {unreadCount > 0 && (
            <button className="Notifications-mark-all-btn" onClick={handleMarkAllAsRead}>
              Σήμανση όλων ως διαβασμένων
            </button>
          )}
          <div 
            className="Notifications-delete-all-wrapper"
            onMouseEnter={() => setDeleteAllHovered(true)}
            onMouseLeave={() => setDeleteAllHovered(false)}
          >
            <button 
              className={`Notifications-delete-all-btn ${!canDeleteAll ? 'disabled' : ''}`}
              onClick={handleDeleteAll}
              disabled={!canDeleteAll}
            >
              <i className="fa-solid fa-trash"></i>
              Διαγραφή Όλων
            </button>
            {!canDeleteAll && deleteAllHovered && (
              <div className="Notifications-delete-all-tooltip">
                Δεν υπάρχουν διαθέσιμες ειδοποιήσεις για διαγραφή
              </div>
            )}
          </div>
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="Notifications-empty">
          <i className="fa-solid fa-inbox"></i>
          <h2>Δεν υπάρχουν ειδοποιήσεις</h2>
        </div>
      ) : (
        <div className="Notifications-list">
          {notifications.map(notification => {
            // Get cached appointment data
            const appData = appointmentDetails[notification.appointmentId];
            const isFromVet = (notification.title && notification.title.includes('Κτηνίατρο')) || (notification.message && notification.message.toLowerCase().includes('κτηνίατρο'));

            return (
              <div
                key={notification.id}
                className={`Notification-item ${notification.isRead ? "read" : "unread"} ${expandedId === notification.id ? "expanded" : ""}`}
              >
                <div className="Notification-item-header" onClick={() => handleExpandClick(notification.id)}>
                  <div className="Notification-icon-wrapper">
                    <div className="Notification-icon">
                      <i className={`fa-solid ${getNotificationIcon(notification.type)}`}></i>
                    </div>
                    {!notification.isRead && <div className="Notification-unread-dot"></div>}
                  </div>

                  <div className="Notification-content-preview">
                    <div className="Notification-type-and-title">
                      <span className="Notification-type" lang="el">{getNotificationTypeLabel(notification.type)}</span>
                      <h3 className="Notification-title">{notification.title}</h3>
                    </div>
                    <p className="Notification-message">{notification.message}</p>
                    <span className="Notification-timestamp">
                      {new Date(notification.createdAt).toLocaleDateString("el-GR", { 
                          year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" 
                      })}
                    </span>
                  </div>

                  <button className="Notification-expand-btn">
                    <i className={`fa-solid fa-chevron-${expandedId === notification.id ? "up" : "down"}`}></i>
                  </button>
                </div>

                {expandedId === notification.id && (
                  <div className="Notification-item-details">
                    
                    {/* --- APPOINTMENT DETAILS (Vet Only + Data Loaded) --- */}
                    {user?.role === 'vet' && notification.type === 'appointment' && appData ? (
                        <div className="Notification-appointment-details" style={{ borderLeft: `4px solid ${getStatusColor(appData.status)}` }}>
                            <h4 lang="el">Λεπτομέρειες Ραντεβού</h4>
                           
                            
                            {/* --- NEW: Date and Time Section --- */}
                            <div className="app-info-group" style={{marginBottom: '12px'}}>
                                <p style={{color: '#555', fontSize: '14px', gap: '8px', display:'flex', alignItems:'center'}}>
                                    <FaRegCalendarAlt size={16} color="#777"/> 
                                  <strong style={{ color: getStatusColor(appData.status) }}>Ημερομηνία:</strong> 
                                    <strong style={{color: "#333"}}>
                                      
                                      {new Date(appData.start).toLocaleDateString("el-GR", { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                                      </strong>
                                </p>
                                <p style={{color: '#555', fontSize: '14px', gap: '8px', display:'flex', alignItems:'center'}}>
                                    <FaRegClock size={16} color="#777"/>
                                  <strong style={{ color: getStatusColor(appData.status) }}>Ώρα:</strong> 
                                    <strong style={{color: "#333"}}>
                                    {new Date(appData.start).toLocaleTimeString("el-GR", { hour: '2-digit', minute: '2-digit' })}
                                     </strong>
                                </p>
                            </div>
                            {/* ---------------------------------- */}

                            <div className="app-info-group">
                                <p><strong style={{ color: getStatusColor(appData.status) }}>microchip:</strong> <span>{appData.microchip || "-"}</span></p>
                                <p><strong style={{ color: getStatusColor(appData.status) }}>Όνομα Ιδιοκτήτη:</strong> <span>{appData.ownerName || "-"}</span></p>
                                <p><strong style={{ color: getStatusColor(appData.status) }}>Τηλέφωνο:</strong> <span>{appData.ownerPhone || "-"}</span></p>
                            </div>
                            
                            <div className="app-purpose-row">
                                <strong style={{ color: getStatusColor(appData.status) }}>Σκοπός ραντεβού:</strong>
                                <span className="app-type-icon" style={{ color: getStatusColor(appData.status), margin: "0 6px" }}>
                                  {getTypeIcon(appData.service)}
                                </span>
                                <strong style={{color: "#333"}}>  

                                <span>{appData.detail || serviceTranslations[appData.service] || appData.service}</span>

                                </strong>
                            </div>
                        </div>
                    ) : null}
                    
                  
                    {/* Pet Found Details */}
                    {notification.type === "pet-found" && (
                      <div className="Notification-pet-found-details">
                        {/* Details message above the pet-found info */}
                        {notification.details && (
                          <div className="Notification-details-section">
                            <p>{notification.details}</p>
                          </div>
                        )}
                        
                        <h4>Λεπτομερειες Ευρεσης</h4>
                        
                        <div className="pet-found-info-group">
                          {notification.area && (
                            <p><strong>Περιοχή:</strong> <span>{notification.area}</span></p>
                          )}
                          {notification.postalCode && (
                            <p><strong>ΤΚ:</strong> <span>{notification.postalCode}</span></p>
                          )}
                          {notification.foundDate && (
                            <p><strong>Ημερομηνία Εύρεσης:</strong> <span>{new Date(notification.foundDate).toLocaleDateString("el-GR")}</span></p>
                          )}
                          {notification.finderName && (
                            <p><strong>Όνομα Ευρέτη:</strong> <span>{notification.finderName}</span></p>
                          )}
                          {notification.finderPhone && (
                            <p><strong>Τηλέφωνο:</strong> <span>{notification.finderPhone}</span></p>
                          )}
                          {notification.finderEmail && (
                            <p><strong>Email:</strong> <span>{notification.finderEmail}</span></p>
                          )}
                          {notification.description && (
                            <p><strong>Περιγραφή:</strong> <span>{notification.description}</span></p>
                          )}
                        </div>

                        {/* Pet Photo */}
                        {notification.photo && (
                          <div className="Notification-pet-photo-section">
                            <h5>Φωτογραφια</h5>
                            <div className="Notification-pet-photo">
                              <img src={notification.photo} alt="Found pet" />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    
                    {/* Generic Details (Text only) */}
                    {notification.details && !notification.appointmentId && notification.type !== "pet-found" && (
                        <div className="Notification-details-section">
                          <h4>Λεπτομερειες</h4>
                          <p>{notification.details}</p>
                        </div>
                    )}

                    {/* Actions */}
                   {/* Actions */}
{/* Actions */}
<div className="Notification-actions">
  {notification.type === "appointment" && user?.role === "vet" && appData ? (
      
      // 1. IF PENDING: Show Buttons (Action required)
      appData.status === 'pending' ? (
        <>
            <div style={{ 
                marginBottom: '10px', 
                color: getStatusColor('pending'), 
                fontWeight: 'bold', 
                width: '100%', 
                fontSize: '0.9rem' 
            }}>
                <i className="fa-solid fa-hourglass-half" style={{marginRight: '6px'}}></i>
                Εκκρεμεί έγκριση
            </div>
            <button className="Notification-action-btn reject" onClick={(e) => openRejectConfirm(notification, e)}>
              <i className="fa-solid fa-times"></i> Απόρριψη
            </button>
            <button className="Notification-action-btn primary" onClick={(e) => handleVetAcceptAppointment(notification, e)}>
              <i className="fa-solid fa-check"></i> Αποδοχή
          </button>
        </>
      ) : (
        // 2. IF NOT PENDING: Show Status Text with Dynamic Color
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%', justifyContent: 'space-between' }}>
            <span style={{ 
                // HERE IS THE MAGIC: Use the helper function
                color: getStatusColor(appData.status), 
                fontWeight: 'bold',
                fontSize: '0.9rem',
                display: 'flex',
                alignItems: 'center'
            }}>
                {/* Dynamic Icon based on status */}
                <i className={`fa-solid ${
                    appData.status === 'confirmed' ? 'fa-check-circle' : 
                    appData.status === 'cancelled' ? 'fa-ban' : 'fa-clock'
                }`} style={{marginRight: '6px'}}></i>

                {/* Dynamic Text */}
                {appData.status === 'confirmed' ? 'Το ραντεβού έχει επιβεβαιωθεί' : 
                 appData.status === 'cancelled' ? 'Το ραντεβού έχει ακυρωθεί' : 
                 'Ολοκληρωμένο'}
            </span>
            
            <button className="Notification-action-btn delete" onClick={() => handleDelete(notification.id)}>
                <i className="fa-solid fa-trash"></i> Διαγραφή
            </button>
        </div>
      )
  ) : (
    // ... (Keep the existing code for pet-found logic here) ...
      notification.type === "pet-found" ? (
         !isFromVet ? (
           <>
              <button className="Notification-action-btn delete" onClick={() => handleRejectPetFound(notification)}>
                  <i className="fa-solid fa-times"></i> Δεν είναι δικό μου
              </button>
              <button className="Notification-action-btn primary" onClick={() => handleAcceptPetFound(notification)}>
                  <i className="fa-solid fa-check"></i> Είναι το δικό μου
              </button>
           </>
         ) : (
           <button className="Notification-action-btn delete" onClick={() => handleDelete(notification.id)}>
             <i className="fa-solid fa-trash"></i> Διαγραφή
           </button>
         )
      ) : (
         <button className="Notification-action-btn delete" onClick={() => handleDelete(notification.id)}>
            <i className="fa-solid fa-trash"></i> Διαγραφή
         </button>
      )
  )}
</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      <ConfirmationModal
        isOpen={confirmOpen}
        onClose={() => { setConfirmOpen(false); setConfirmNotification(null); setCancelNote(""); }}
        onConfirm={onConfirmReject}
        title="Επιβεβαίωση Απόρριψης"
        message="Είστε {pronoun} ότι θέλετε να απορρίψετε το ραντεβού; Αυτό θα διαγράψει το ραντεβού και θα ειδοποιήσει τον ιδιοκτήτη."
        confirmLabel="Επιβεβαίωση"
        gender={user?.gender}
      >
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

// Add translations locally if not imported
const serviceTranslations = {
  vaccine: "Εμβόλιο",
  surgery: "Χειρουργείο",
  sterilization: "Στείρωση",
  checkup: "Καταγραφή-Μεταβίβαση-Υιοθεσία",
  exam: "Εξέταση-Διάγνωση"
};

export default Notifications;