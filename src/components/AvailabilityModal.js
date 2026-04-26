import React, { useState, useEffect } from "react";
import { MdClose, MdKeyboardArrowDown } from "react-icons/md";
import DatePicker from "./DatePicker"; 
import "./ScheduleModal.css"; 
import "./AvailabilityModal.css"; 
import { isoToday } from "../utils";

const AvailabilityModal = ({ isOpen, onClose, onSave, initialDate, scheduleData }) => {
  const days = ["Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο", "Κυριακή"];
  const startHours = Array.from({ length: 14 }, (_, i) => `${String(i + 8).padStart(2, '0')}:00`);
  const endHours = Array.from({ length: 15 }, (_, i) => `${String(i + 8).padStart(2, '0')}:00`);

  const defaultServices = { 
    vaccine: true, surgery: true, sterilization: true, checkup: true, exam: true 
  };

  const [mode, setMode] = useState("add"); 
  const [recurrence, setRecurrence] = useState("once"); 
  
  // --- 1. Helper to generate FRESH, EMPTY state ---
  const getInitialState = () => {
    // We ignore 'initialDate' here to ensure nothing is preselected
    return {
      specificDate: "", // <--- EMPTY: Forces user to select a date
      dayOfWeek: "Δευτέρα", // Default day (Monday)
      untilDate: "", 
      startTime: "09:00", // Default start
      endTime: "14:00",   // Default end
      actions: { ...defaultServices }
    };
  };

  const [formData, setFormData] = useState(getInitialState());
  const [dateError, setDateError] = useState("");
  const hourToMin = (h) => {
    const [hh, mm] = String(h).split(':').map(Number);
    return (hh || 0) * 60 + (mm || 0);
  };

  // --- 2. Effect to Reset when modal opens ---
  useEffect(() => {
    if (isOpen) {
      setMode("add");
      setRecurrence("once");
      setFormData(getInitialState()); // Always reset to empty/defaults on open
      setDateError("");
    } else {
      // Also clear state when modal is closed to ensure a fresh form on next open
      setFormData(getInitialState());
      setDateError("");
    }
  }, [isOpen]); 

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setFormData(prev => {
      const next = { ...prev, [field]: value };
      if (field === 'startTime') {
        const minEnd = hourToMin(value) + 60; // require at least 1 hour later
        const validEnds = endHours.filter(h => hourToMin(h) >= minEnd);
        if (validEnds.length === 0) {
          next.endTime = value;
        } else if (!validEnds.includes(next.endTime)) {
          next.endTime = validEnds[0];
        }
      }
      return next;
    });
    if ((field === 'specificDate' || field === 'untilDate') && value) {
      setDateError("");
    }
  };

  const handleActionChange = (actionType) => {
    setFormData(prev => ({
      ...prev,
      actions: { ...prev.actions, [actionType]: !prev.actions[actionType] }
    }));
  };

  // --- 3. VALIDATION LOGIC ---
  const checkFormValidity = () => {
    // Check Times
    if (!formData.startTime || !formData.endTime) return false;

    // Check Recurrence specifics
    if (recurrence === 'once') {
        // This will be FALSE initially because specificDate is ""
        if (!formData.specificDate) return false;
    } else if (recurrence === 'weekly') {
        if (!formData.dayOfWeek) return false;
    } else if (recurrence === 'until') {
        if (!formData.dayOfWeek || !formData.untilDate) return false;
    }
    return true;
  };

  const isFormValid = checkFormValidity() && !dateError;

  const handleClose = () => {
    setFormData(getInitialState());
    setDateError("");
    if (onClose) onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isFormValid) return; 

    // Save Data
    onSave({ mode, recurrence, ...formData });
    
    // --- 4. RESET AFTER SUBMISSION ---
    setMode("add");
    setRecurrence("once");
    setFormData(getInitialState()); // Wipe the form clean
    
    handleClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-container schedule-modal-large">
        <div className="modal-header">
          <h2>ΔΙΑΘΕΣΙΜΟΤΗΤΑ</h2>
          <button className="modal-close-btn" onClick={handleClose}>
            <MdClose size={24} />
          </button>
        </div>

        <div className="mode-tabs">
          <button 
            type="button" 
            className={`mode-tab add ${mode === 'add' ? 'active' : ''}`}
            onClick={() => setMode('add')}
          >
            Προσθήκη
          </button>
          <button 
            type="button" 
            className={`mode-tab remove ${mode === 'remove' ? 'active' : ''}`}
            onClick={() => setMode('remove')}
          >
            Αφαίρεση
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label className="section-label">Τύπος Επανάληψης:</label>
            <div className="radio-group-status radio-group-borderless">
                <label className={`radio-pill ${recurrence === 'once' ? 'selected-blue' : ''}`}>
                    <input type="radio" checked={recurrence === 'once'} onChange={() => setRecurrence('once')} />
                    Μία φορά
                </label>
                <label className={`radio-pill ${recurrence === 'weekly' ? 'selected-blue' : ''}`}>
                    <input type="radio" checked={recurrence === 'weekly'} onChange={() => setRecurrence('weekly')} />
                    Κάθε εβδομάδα
                </label>
                <label className={`radio-pill ${recurrence === 'until' ? 'selected-blue' : ''}`}>
                    <input type="radio" checked={recurrence === 'until'} onChange={() => setRecurrence('until')} />
                    Μέχρι...
                </label>
            </div>
          </div>

          <div className="form-content-wrapper" style={{minHeight: 'auto'}}>
            <div className="form-row">
                {recurrence === 'once' && (
                    <div className="form-group full-width">
                        <label>Ημερομηνία:</label>
                        <DatePicker 
                            value={formData.specificDate}
                      onChange={(val) => handleChange("specificDate", val)}
                      minDate={isoToday()}
                      onOutOfRange={(flag) => { if (flag) setDateError("Δεν γίνεται να επιλεχθούν παρελθοντικές ημερομηνίες"); else setDateError(""); }}
                            placeholder="Επιλέξτε ημερομηνία"
                        />
                    {dateError && <div className="field-error">{dateError}</div>}
                    </div>
                )}

                {recurrence === 'weekly' && (
                    <div className="form-group full-width">
                        <label>Ημέρα:</label>
                        <div className="select-wrapper">
                            <select 
                                className="modal-select" value={formData.dayOfWeek} onChange={(e) => handleChange("dayOfWeek", e.target.value)}
                            >
                                {days.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                            <MdKeyboardArrowDown className="select-icon" size={20} />
                        </div>
                    </div>
                )}

                {recurrence === 'until' && (
                    <>
                        <div className="form-group">
                            <label>Ημέρα:</label>
                            <div className="select-wrapper">
                                <select 
                                    className="modal-select" value={formData.dayOfWeek} onChange={(e) => handleChange("dayOfWeek", e.target.value)}
                                >
                                    {days.map(d => <option key={d} value={d}>{d}</option>)}
                                </select>
                                <MdKeyboardArrowDown className="select-icon" size={20} />
                            </div>
                        </div>
                        <div className="form-group">
                            <label>Έως την ημερομηνία:</label>
                            <DatePicker 
                              value={formData.untilDate}
                              onChange={(val) => handleChange("untilDate", val)}
                              minDate={isoToday()}
                              onOutOfRange={(flag) => { if (flag) setDateError("Δεν γίνεται να επιλεχθούν παρελθοντικές ημερομηνίες"); else setDateError(""); }}
                              placeholder="Επιλέξτε ημερομηνία"
                            />
                            {dateError && <div className="field-error">{dateError}</div>}
                        </div>
                    </>
                )}
            </div>

            <div className="form-row">
                <div className="form-group">
                  <label>{mode === 'remove' ? 'Ώρα αφαίρεσης από:' : 'Ώρα έναρξης:'}</label>
                  <div className="select-wrapper">
                    <select value={formData.startTime} onChange={(e) => handleChange("startTime", e.target.value)} className="modal-select">
                      {startHours.map((hour) => <option key={hour} value={hour}>{hour}</option>)}
                    </select>
                    <MdKeyboardArrowDown className="select-icon" size={20} />
                  </div>
                </div>
                <div className="form-group">
                  <label>{mode === 'remove' ? 'Ώρα αφαίρεσης έως:' : 'Ώρα λήξης:'}</label>
                  <div className="select-wrapper">
                    <select value={formData.endTime} onChange={(e) => handleChange("endTime", e.target.value)} className="modal-select">
                      {endHours.filter(h => hourToMin(h) >= hourToMin(formData.startTime) + 60).map((hour) => <option key={hour} value={hour}>{hour}</option>)}
                    </select>
                    <MdKeyboardArrowDown className="select-icon" size={20} />
                  </div>
                </div>
            </div>

            {mode === 'add' && (
                <div className="form-group">
                    <label>Επηρεαζόμενες Υπηρεσίες:</label>
                    <div className="checkbox-group">
                        <label className="checkbox-label"><input type="checkbox" checked={formData.actions.vaccine} onChange={() => handleActionChange("vaccine")} /> Εμβολιασμός</label>
                        <label className="checkbox-label"><input type="checkbox" checked={formData.actions.surgery} onChange={() => handleActionChange("surgery")} /> Χειρουργείο</label>
                        <label className="checkbox-label"><input type="checkbox" checked={formData.actions.sterilization} onChange={() => handleActionChange("sterilization")} /> Στείρωση</label>
                        <label className="checkbox-label"><input type="checkbox" checked={formData.actions.exam} onChange={() => handleActionChange("exam")} /> Εξέταση-Διάγνωση</label>
                        <label className="checkbox-label"><input type="checkbox" checked={formData.actions.checkup} onChange={() => handleActionChange("checkup")} /> Μεταβίβαση-Υιοθεσία</label>
                    </div>
                </div>
            )}
          </div>

          <div className="modal-footer">
            <button 
                type="submit" 
                disabled={!isFormValid}
                className={`modal-submit-btn ${mode === 'remove' ? 'btn-remove' : 'btn-add'}`}
            >
              {mode === 'add' ? 'Προσθήκη Διαθεσιμότητας' : 'Αφαίρεση Διαθεσιμότητας'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AvailabilityModal;