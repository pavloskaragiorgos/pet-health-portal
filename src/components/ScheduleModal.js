import React, { useState, useEffect } from "react";
import { MdClose, MdKeyboardArrowDown, MdEdit } from "react-icons/md";
import "./ScheduleModal.css";

const ScheduleModal = ({ isOpen, onClose, onSave, initialData }) => {
  
  const days = ["Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο", "Κυριακή"];
  const hours = Array.from({ length: 14 }, (_, i) => `${i + 8}:00`);

  const defaultActions = { 
    vaccine: true, surgery: true, sterilization: true, checkup: true, exam: true 
  };

  const [scheduleData, setScheduleData] = useState({
    Δευτέρα: { startTime: "9:00", endTime: "21:00", actions: { ...defaultActions }, status: null, submitted: false },
    Τρίτη: { startTime: "9:00", endTime: "21:00", actions: { ...defaultActions }, status: null, submitted: false },
    Τετάρτη: { startTime: "9:00", endTime: "21:00", actions: { ...defaultActions }, status: null, submitted: false },
    Πέμπτη: { startTime: "9:00", endTime: "21:00", actions: { ...defaultActions }, status: null, submitted: false },
    Παρασκευή: { startTime: "9:00", endTime: "21:00", actions: { ...defaultActions }, status: null, submitted: false },
    Σάββατο: { startTime: "9:00", endTime: "13:00", actions: { ...defaultActions }, status: null, submitted: false },
    Κυριακή: { startTime: "9:00", endTime: "21:00", actions: { ...defaultActions }, status: null, submitted: false }
  });

  const [activeTab, setActiveTab] = useState("Δευτέρα");

  useEffect(() => {
    // Only set active tab on first open, not every re-render
    if (isOpen && !initialData) {
        const dayMap = ["Κυριακή", "Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο"];
        const today = dayMap[new Date().getDay()];
        setActiveTab(today);
    }

    if (initialData && isOpen) {
        const loadedData = { ...initialData };
        Object.keys(loadedData).forEach(day => {
            // Ensure status is set if missing (backward compatibility)
            if (loadedData[day].status === undefined) {
                loadedData[day].status = loadedData[day].enabled ? 'open' : 'closed';
            }
            // Ensure submitted is true for loaded data so it shows in Display Mode
            // Unless it was explicitly false (which shouldn't happen for saved data usually)
            if (loadedData[day].submitted === undefined) {
                 loadedData[day].submitted = true;
            }
        });
        setScheduleData(loadedData); 
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  // --- Handlers ---

  const handleStatusChange = (day, newStatus) => {
    setScheduleData(prev => ({
      ...prev,
      [day]: { 
        ...prev[day], 
        status: newStatus,
        submitted: false // Reset to edit mode when changing status
      }
    }));
  };

  const handleTimeChange = (day, field, value) => {
    setScheduleData(prev => ({
      ...prev,
      [day]: { ...prev[day], [field]: value }
    }));
  };

  const handleActionChange = (day, actionType) => {
    setScheduleData(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        actions: { ...prev[day].actions, [actionType]: !prev[day].actions[actionType] }
      }
    }));
  };

  const handleEditDay = (day) => {
    setScheduleData(prev => ({
      ...prev,
      [day]: { ...prev[day], submitted: false }
    }));
  };

  const isFormValid = () => {
    return days.every(day => {
      const d = scheduleData[day];
      if (d.status === null) return false;
      if (d.status === 'closed') return true; 
      return d.startTime && d.endTime && Object.values(d.actions).some(v => v === true);
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const finalData = { ...scheduleData };
    
    // Mark ALL days as submitted
    Object.keys(finalData).forEach(d => {
        finalData[d].submitted = true;
        finalData[d].enabled = finalData[d].status === 'open';
    });
    
    // Update local state immediately so UI reflects "Display Mode" if modal stays open (rare)
    setScheduleData(finalData);
    
    // Pass to parent
    onSave(finalData);
    onClose();
  };

  const currentDay = scheduleData[activeTab];

  // --- RENDER HELPERS ---

  const renderDisplayMode = () => (
    <div className="display-mode-container">
      <div className="display-header">
        <div className={`status-badge ${currentDay.status === 'open' ? 'open' : 'closed'}`}>
          {currentDay.status === 'open' ? 'Ανοιχτό' : 'Κλειστό'}
        </div>
        <button type="button" className="edit-btn" onClick={() => handleEditDay(activeTab)}>
          <MdEdit size={16} style={{ marginRight: '6px' }} /> Επεξεργασία
        </button>
      </div>

      {currentDay.status === 'open' ? (
        <div className="display-details">
          <div className="display-row">
            <span className="display-label">Ωράριο:</span>
            <span className="display-value">{currentDay.startTime} - {currentDay.endTime}</span>
          </div>
          <div className="display-row vertical">
            <span className="display-label">Επιτρεπόμενες Πράξεις:</span>
            <div className="display-tags">
              {currentDay.actions.vaccine && <span className="tag">Εμβολιασμός</span>}
              {currentDay.actions.surgery && <span className="tag">Χειρουργείο</span>}
              {currentDay.actions.sterilization && <span className="tag">Στείρωση</span>}
              {currentDay.actions.exam && <span className="tag">Εξέταση</span>}
              {currentDay.actions.checkup && <span className="tag">Καταγραφή-Μεταβίβαση/Υιοθεσία/Αναδοχή-Απώλεια/Εύρεση</span>}
            </div>
          </div>
        </div>
      ) : (
        <div className="display-closed-msg">
          {/* Δεν υπάρχουν διαθέσιμα ραντεβού για αυτή την ημέρα. */}
        </div>
      )}
    </div>
  );

  return (
    <div className="modal-overlay">
      <div className="modal-container schedule-modal-large">
        <div className="modal-header">
          <h2>ΩΡΑΡΙΟ</h2>
          <button className="modal-close-btn" onClick={onClose}>
            <MdClose size={24} />
          </button>
        </div>

        <div className="schedule-tabs">
          {days.map((day) => (
            <button
              key={day}
              type="button"
              className={`schedule-tab ${activeTab === day ? "active" : ""} ${scheduleData[day].status ? "completed" : ""}`}
              onClick={() => setActiveTab(day)}
            >
              {day}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          
          {currentDay.submitted ? (
            renderDisplayMode()
          ) : (
            <>
              {/* Radio Buttons for Status */}
              <div className="form-group status-selection">
                <label className="section-label">Κατάσταση Ημέρας:</label>
                <div className="radio-group-status">
                  <label className={`radio-pill ${currentDay.status === 'open' ? 'selected-open' : ''}`}>
                    <input
                      type="radio"
                      name={`status-${activeTab}`}
                      checked={currentDay.status === 'open'}
                      onChange={() => handleStatusChange(activeTab, 'open')}
                    />
                    Ανοιχτό
                  </label>
                  <label className={`radio-pill ${currentDay.status === 'closed' ? 'selected-closed' : ''}`}>
                    <input
                      type="radio"
                      name={`status-${activeTab}`}
                      checked={currentDay.status === 'closed'}
                      onChange={() => handleStatusChange(activeTab, 'closed')}
                    />
                    Κλειστό
                  </label>
                </div>
              </div>

              {/* Form Content - Only Visible if Status is OPEN */}
              {currentDay.status === 'open' && (
                <div className="form-content-wrapper">
                  
                  {/* Time Selection */}
                  <div className="form-row">
                    <div className="form-group">
                      <label>Ώρα έναρξης:</label>
                      <div className="select-wrapper">
                        <select
                          value={currentDay.startTime}
                          onChange={(e) => handleTimeChange(activeTab, "startTime", e.target.value)}
                          className="modal-select"
                        >
                          {hours.map((hour) => (
                            <option key={hour} value={hour}>{hour}</option>
                          ))}
                        </select>
                        <MdKeyboardArrowDown className="select-icon" size={20} />
                      </div>
                    </div>
                    
                    <div className="form-group">
                      <label>Ώρα λήξης:</label>
                      <div className="select-wrapper">
                        <select
                          value={currentDay.endTime}
                          onChange={(e) => handleTimeChange(activeTab, "endTime", e.target.value)}
                          className="modal-select"
                        >
                          {hours.map((hour) => (
                            <option key={hour} value={hour}>{hour}</option>
                          ))}
                        </select>
                        <MdKeyboardArrowDown className="select-icon" size={20} />
                      </div>
                    </div>
                  </div>

                  {/* Allowed Actions */}
                  <div className="form-group">
                    <label>Επιτρεπόμενες πράξεις:</label>
                    <div className="checkbox-group">
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={currentDay.actions.vaccine}
                          onChange={() => handleActionChange(activeTab, "vaccine")}
                        />
                        Εμβολιασμός
                      </label>
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={currentDay.actions.surgery}
                          onChange={() => handleActionChange(activeTab, "surgery")}
                        />
                        Χειρουργείο
                      </label>
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={currentDay.actions.sterilization}
                          onChange={() => handleActionChange(activeTab, "sterilization")}
                        />
                        Στείρωση
                      </label>
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={currentDay.actions.exam}
                          onChange={() => handleActionChange(activeTab, "exam")}
                        />
                        Εξέταση-Διάγνωση
                      </label>
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={currentDay.actions.checkup}
                          onChange={() => handleActionChange(activeTab, "checkup")}
                        />
                        Μεταβίβαση-Υιοθεσία-Αναδοχή-Απώλεια-Εύρεση
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Hide Save button if in Display Mode */}
          {!currentDay.submitted && (
            <div className="modal-footer">
              <button 
                type="submit" 
                className={`modal-submit-btn ${isFormValid() ? 'valid' : ''}`}
                disabled={!isFormValid()}
                title={!isFormValid() ? "Επιλέξτε κατάσταση (Ανοιχτό/Κλειστό) για όλες τις ημέρες" : ""}
              >
                Αποθήκευση
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default ScheduleModal;