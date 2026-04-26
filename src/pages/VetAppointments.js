import React, { useState, useEffect } from "react";
import Breadcrumbs from "../components/Breadcrumps";
import { BsScissors } from "react-icons/bs";
import { TbVaccine } from "react-icons/tb";
import SurgeryIcon from "../components/SurgeryIcon";
import ExamineIcon from "../components/ExamineIcon";
import { FaRegFileAlt, FaRegCalendarCheck } from "react-icons/fa";
import { MdKeyboardArrowLeft, MdKeyboardArrowRight, MdSearch, MdKeyboardArrowDown, MdClose } from "react-icons/md";import { CiCirclePlus } from "react-icons/ci";
import ScheduleModal from "../components/ScheduleModal";
import AvailabilityModal from "../components/AvailabilityModal";
import AlertModal from "../components/AlertModal"; 
import AppointmentCard from "../components/AppointmentCard"; 
import "./VetAppointments.css";

const API_URL = "http://localhost:3001";

const dayMap = {
  "Δευτέρα": "Monday", "Τρίτη": "Tuesday", "Τετάρτη": "Wednesday",
  "Πέμπτη": "Thursday", "Παρασκευή": "Friday", "Σάββατο": "Saturday", "Κυριακή": "Sunday"
};
const HOLIDAYS_2026 = [
  "2026-01-01", // New Year
  "2026-01-06", // Epiphany
  "2026-02-23", // Clean Monday
  "2026-03-25", // Independence Day
  "2026-04-10", // Good Friday (Orthodox)
  "2026-04-11", // Holy Saturday
  "2026-04-12", // Easter Sunday
  "2026-04-13", // Easter Monday
  "2026-05-01", // Labor Day
  "2026-05-31", // Pentecost
  "2026-06-01", // Holy Spirit
  "2026-08-15", // Assumption
  "2026-10-28", // Ohi Day
  "2026-12-25", // Christmas
  "2026-12-26"  // Boxing Day
];

const reverseDayMap = {
  "Monday": "Δευτέρα", "Tuesday": "Τρίτη", "Wednesday": "Τετάρτη",
  "Thursday": "Πέμπτη", "Friday": "Παρασκευή", "Saturday": "Σάββατο", "Sunday": "Κυριακή"
};
const serviceTranslations = {
  vaccine: "Εμβόλιο",
  surgery: "Χειρουργείο",
  sterilization: "Στείρωση",
  checkup: "Καταγραφή-Μεταβίβαση-Υιοθεσία-Αναδοχή-Απώλεια-Εύρεση",
  exam: "Εξέταση-Διάγνωση"
};
const statusTranslations = {
  confirmed: "Επιβεβαιωμένο",
  pending: "Σε εκκρεμότητα",
  cancelled: "Ακυρωμένο",
  passed: "Περασμένο",
  rejected: "Ακυρωμένο"
};
const getServiceIcon = (service) => {
  switch (service) {
    case 'vaccine': return <TbVaccine size={18} color="#f3f3f3c5" />;
    case 'surgery': return <SurgeryIcon size={17} color="#f3f3f3c5"  />;
    case 'sterilization': return <BsScissors size={18} color="#f3f3f3c5" />;
    case 'checkup': return  <FaRegFileAlt size={18} style={{ transform: "rotate(180deg)" }} color="#f3f3f3c5" />;
    case 'exam': return <ExamineIcon size={18} color="#f3f3f3c5" />;
    default: return <FaRegFileAlt size={16} color="#f3f3f3c5" />;
  }
};

const getStatusColor = (status) => {
  switch (status) {
    case 'confirmed': return '#1ec8bb'; // Turquoise
    case 'pending': return '#f39146';   // Orange
    case 'cancelled': return '#a58586'; // Brown
    case 'passed': return '#999999';
    default: return '#ccc';
  }
};

const defaultActions = { vaccine: true, surgery: true, sterilization: true, checkup: true, exam: true };

const VetAppointments = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [SlotSelected, setIsNewSlot] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all"); 
  const [searchQuery, setSearchQuery] = useState(""); 
  
  // Schedule State
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isAvailabilityModalOpen, setIsAvailabilityModalOpen] = useState(false); // NEW STATE
  const [scheduleData, setScheduleData] = useState(null); 
  const [scheduleDbId, setScheduleDbId] = useState(null); 
  const [vetAFM, setVetAFM] = useState(null); 
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [extraAvailability, setExtraAvailability] = useState([]); // DB Format
  const [cancelledAvailability, setCancelledAvailability] = useState([]); // DB Format
  
  // Handlers
  const handleOpenScheduleModal = () => setIsScheduleModalOpen(true);
  const handleCloseScheduleModal = () => setIsScheduleModalOpen(false);
  const handleOpenAvailabilityModal = () => setIsAvailabilityModalOpen(true); // NEW HANDLER
  const handleCloseAvailabilityModal = () => setIsAvailabilityModalOpen(false); // NEW HANDLER
  
const [appointments, setAppointments] = useState([]);

// --- NEW: POPUP STATE ---
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [cardPosition, setCardPosition] = useState({ top: 0, left: 0 });
  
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
  // --- INITIALIZATION ---
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("mypet_user"));
    
    if (storedUser && (storedUser.role === "vet")) { 
      const taxId = String(storedUser.taxId);
      setVetAFM(taxId);
      fetchSchedule(taxId);
      fetchAppointments(taxId);
    } else {
        console.warn("No vet user found in localstorage");
    }
  }, []);
  // --- FETCH APPOINTMENTS (ONLY FOR CURRENT VET) ---
  const fetchAppointments = async (taxId) => {
    try {
        // 1. Request filtering from the server using ?vetAFM=...
        const res = await fetch(`${API_URL}/appointments?vetAFM=${taxId}`);
        const data = await res.json();

        // 2. (Optional Safety) Double-check in JS to be 100% sure
        // This ensures if the API ignores the filter, you still only see your own data.
        const myAppointments = data.filter(app => app.vetAFM === taxId);

        setAppointments(myAppointments);
    } catch (error) {
        console.error("Error fetching appointments:", error);
    }
  };

  const fetchSchedule = async (taxId) => {
    try {
      const url = `${API_URL}/vetSchedule?vetAFM=${taxId}`;
      const res = await fetch(url);
      const data = await res.json();

      if (data && data.length > 0) {
        const dbRecord = data[0];
        setScheduleDbId(dbRecord.id); 
        const transformedData = transformDbToState(dbRecord.schedule);
        setScheduleData(transformedData);
        setExtraAvailability(dbRecord.extraAvailability || []);
        setCancelledAvailability(dbRecord.cancelledAvailability || []);
      } else {
        setScheduleDbId(null);
        setScheduleData(createEmptySchedule());
        setExtraAvailability([]);
        setCancelledAvailability([]);
      }
    } catch (error) {
      console.error("Error fetching schedule:", error);
      setScheduleData(createEmptySchedule());
    }
  };

  const handleAppointmentClick = (e, app) => {
    // Prevent bubbling if any
    e.stopPropagation();

    // Get button position
    const rect = e.currentTarget.getBoundingClientRect();
    
    // Calculate position (e.g., to the right of the button, or below)
    // Adjust these values to fit your UI perfectly
    let top = rect.top + window.scrollY; 
    let left = rect.left + window.scrollX + rect.width + 10; 

    // Basic edge detection (if too far right, show to the left)
    if (left + 320 > window.innerWidth) {
        left = rect.left + window.scrollX - 330; 
    }

    setCardPosition({ top, left });
    
    // Format data for the card
    const appDate = new Date(app.start);
    const formattedData = {
        ...app,
        date: appDate.toLocaleDateString("el-GR"),
        time: appDate.toLocaleTimeString("el-GR", { hour: '2-digit', minute:'2-digit'}),
        ownerName: app.ownerName || "N/A", // You might need to fetch owner details or include them in appointment object
        phone: app.ownerPhone || "N/A",
        detail: serviceTranslations[app.service] || app.service,
        type: app.service
    };

    setSelectedAppointment(formattedData);
  };

  // --- HANDLE APPOINTMENT ACTIONS (Accept, Reject, Cancel) ---
  const handleCardAction = async (action, note) => {
    if (!selectedAppointment) return;
    const appId = selectedAppointment.id;

    try {
      // 1. ACCEPT: Pending -> Confirmed
      if (action === "accept") {
        const res = await fetch(`${API_URL}/appointments/${appId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "confirmed" })
        });

        if (res.ok) {
          setAppointments(prev => prev.map(app => 
            app.id === appId ? { ...app, status: "confirmed" } : app
          ));
          await createNotification(selectedAppointment, "accept");
          setSelectedAppointment(null);
        }
      } 
      // 2. REJECT: Pending -> Delete (Disappear)
      else if (action === "reject") {
        const res = await fetch(`${API_URL}/appointments/${appId}`, {
          method: "DELETE"
        });

        if (res.ok) {
          setAppointments(prev => prev.filter(app => app.id !== appId));
          await createNotification(selectedAppointment, "reject", note);
          setSelectedAppointment(null);
        }
      }
      // 3. CANCEL: Confirmed -> Cancelled
      else if (action === "cancel") {
        const res = await fetch(`${API_URL}/appointments/${appId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "cancelled" })
        });

        if (res.ok) {
          setAppointments(prev => prev.map(app => 
            app.id === appId ? { ...app, status: "cancelled" } : app
          ));
          await createNotification(selectedAppointment, "cancel", note);
          setSelectedAppointment(null);
        }
      }
      // 4. RESTORE (Optional: if you want to allow un-cancelling later)
      else if (action === "restore-slot") {
         const res = await fetch(`${API_URL}/appointments/${appId}`, {
            method: "PATCH" ,
            headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "freed" })
         });

         if (res.ok) {
            setAppointments(prev => prev.filter(app => app.id !== appId));
            setSelectedAppointment(null); 
         }
      }
      else if (action === "keep-cancelled") {
         setSelectedAppointment(null);
      }

    } catch (error) {
      console.error("Error updating appointment:", error);
      showAlert("Προέκυψε σφάλμα κατά την ενημέρωση.", "error");
    }
  };
  const createEmptySchedule = () => {
    const emptySchedule = {};
    Object.values(reverseDayMap).forEach(greekDay => {
      emptySchedule[greekDay] = {
        startTime: "9:00", endTime: "21:00", actions: { ...defaultActions }, status: null, submitted: false
      };
    });
    return emptySchedule;
  };

  const transformDbToState = (dbSchedule) => {
    const newState = {};
    Object.values(reverseDayMap).forEach(greekDay => {
      const englishDay = dayMap[greekDay];
      const dayData = dbSchedule[englishDay];
      if (dayData) {
        newState[greekDay] = {
          startTime: dayData.start, endTime: dayData.end,
          actions: dayData.allowedServices || { ...defaultActions },
          status: 'open', enabled: true, submitted: true
        };
      } else {
        newState[greekDay] = {
          startTime: "9:00", endTime: "21:00", actions: { ...defaultActions },
          status: 'closed', enabled: false, submitted: true
        };
      }
    });
    return newState;
  };
  const transformStateToDb = (uiState) => {
    const dbSchedule = {};
    Object.keys(uiState).forEach(greekDay => {
      const englishDay = dayMap[greekDay];
      const dayData = uiState[greekDay];
      // Check status (Open/Closed)
      const isOpen = dayData.status === 'open' || (dayData.status === undefined && dayData.enabled);

      if (isOpen) {
        dbSchedule[englishDay] = {
          start: dayData.startTime,
          end: dayData.endTime,
          allowedServices: dayData.actions
        };
      } else {
        dbSchedule[englishDay] = null;
      }
    });
    return dbSchedule;
  };

  const handleSaveSchedule = async (componentData) => {
    const storedUser = JSON.parse(localStorage.getItem("mypet_user"));
    const currentVetId = vetAFM || (storedUser ? String(storedUser.taxId) : null);

    if (!currentVetId) { showAlert("Error: No Vet ID found.", "error"); return; }

    try {
      setSavingSchedule(true);
      const dbSchedulePayload = {};
      Object.keys(componentData).forEach(greekDay => {
        const englishDay = dayMap[greekDay];
        const dayData = componentData[greekDay];
        if (dayData.status === 'open') {
          dbSchedulePayload[englishDay] = {
            start: dayData.startTime, end: dayData.endTime, allowedServices: dayData.actions
          };
        } else {
          dbSchedulePayload[englishDay] = null;
        }
      });

      const fullPayload = {
        vetAFM: currentVetId,
        schedule: dbSchedulePayload,
        updatedAt: new Date().toISOString(),
        extraAvailability, // Preserve existing
        cancelledAvailability // Preserve existing
      };

      let res;
      if (scheduleDbId) {
        res = await fetch(`${API_URL}/vetSchedule/${scheduleDbId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(fullPayload)
        });
      } else {
        res = await fetch(`${API_URL}/vetSchedule`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...fullPayload,
            createdAt: new Date().toISOString(),
            extraAvailability: [],
            cancelledAvailability: []
          })
        });
      }

      if (res.ok) {
        const savedData = await res.json();
        if (!scheduleDbId) setScheduleDbId(savedData.id);
        
        // Update local state to Display Mode
        const savedState = { ...componentData };
        Object.keys(savedState).forEach(key => { savedState[key].submitted = true; });
        setScheduleData(savedState);
        showAlert("Ωράριο αποθηκεύθηκε επιτυχώς!", "success");
      } else {
        throw new Error("Failed to save");
      }
    } catch (error) {
      console.error(error);
      showAlert("Σφάλμα κατά την αποθήκευση.", "error");
    } finally {
      setSavingSchedule(false);
    }
  };
// Helper: Convert "HH:MM" to minutes (integer)
  const toMin = (timeStr) => {
      const [h, m] = timeStr.split(':').map(Number);
      return h * 60 + m;
  };

  // Helper: Convert minutes to "HH:MM"
  const toStr = (minutes) => {
      const h = Math.floor(minutes / 60);
      const m = minutes % 60;
      return `${h}:${m.toString().padStart(2, '0')}`;
  };
// Helper to check if a date is strictly in the past (before today)
  const isDatePast = (date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to start of today
    return date < today;
  };
  // --- HELPER: CREATE NOTIFICATION ---
const createNotification = async (appointment, actionType, note) => {
  // Ensure we have some identifier for the owner (ownerAFM / ownerId / userId)
  const ownerIdentifier = appointment.ownerAFM || appointment.ownerId || appointment.userId;
  if (!ownerIdentifier) {
    console.warn("Notification skipped: No valid Owner identifier found.");
    return;
  }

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
      if (note && note.trim()) {
        message += `\n\nΣημείωση από ${vetPronoun} κτηνίατρο: ${note.trim()}`;
      }
    } else if (actionType === "cancel") {
      type = "cancelation";
      message = `Το ραντεβού σας για ${appDate} ακυρώθηκε.`;
      if (note && note.trim()) {
        message += `\n\nΣημείωση από ${vetPronoun} κτηνίατρο: ${note.trim()}`;
      }
    }

    if (!type) return;

    // Resolve the correct `userId` that matches the users collection.
    // If the appointment already contains a concrete user id, use it.
    // Otherwise try to look up the user by taxId (ownerAFM) in the users resource.
    let targetUserId = appointment.userId || appointment.ownerId || null;
    if (!targetUserId && appointment.ownerAFM) {
      try {
        const userRes = await fetch(`${API_URL}/users?taxId=${appointment.ownerAFM}`);
        if (userRes.ok) {
          const users = await userRes.json();
          if (Array.isArray(users) && users.length > 0) targetUserId = users[0].id;
        }
      } catch (e) {
        // ignore lookup failure and fall back below
      }
    }

    // Final fallback: use ownerAFM/string identifier if no user record found.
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

  // SMART SUBTRACTION LOGIC
  // Takes an original slot {start, end, ...} and a "cutout" range {start, end}
  // Returns an array of remaining slots (0, 1, or 2)
  const subtractTimeRanges = (original, cutout) => {
      const oStart = toMin(original.start);
      const oEnd = toMin(original.end);
      const cStart = toMin(cutout.start);
      const cEnd = toMin(cutout.end);

      // No overlap at all -> Return original as is
      if (cEnd <= oStart || cStart >= oEnd) {
          return [original];
      }

      const results = [];

      // 1. Left Piece (if Original starts before Cutout starts)
      if (oStart < cStart) {
          results.push({
              ...original,
              start: toStr(oStart),
              end: toStr(Math.min(oEnd, cStart))
          });
      }

      // 2. Right Piece (if Original ends after Cutout ends)
      if (oEnd > cEnd) {
          results.push({
              ...original,
              start: toStr(Math.max(oStart, cEnd)),
              end: toStr(oEnd)
          });
      }

      return results;
  };

  // Helper: Calculate intersection of two ranges
  // Returns {start, end} or null if no overlap
  const getIntersection = (range1, range2) => {
      const start1 = toMin(range1.start);
      const end1 = toMin(range1.end);
      const start2 = toMin(range2.start);
      const end2 = toMin(range2.end);

      const maxStart = Math.max(start1, start2);
      const minEnd = Math.min(end1, end2);

      if (maxStart < minEnd) {
          return { start: toStr(maxStart), end: toStr(minEnd) };
      }
      return null;
  };

 

 

  // Merge overlapping or adjacent ranges in a list
const mergeTimeRanges = (ranges) => {
      if (!ranges || ranges.length === 0) return [];
      
      // 1. Sort by Start Time
      // Creates a new array with shallow copies of items to avoid mutating state directly during sort
      const sorted = ranges.map(r => ({...r})).sort((a, b) => toMin(a.start) - toMin(b.start));
      
      const merged = [];
      let currentBatch = sorted[0];

      for (let i = 1; i < sorted.length; i++) {
          const nextRange = sorted[i];
          
          const currStart = toMin(currentBatch.start);
          const currEnd = toMin(currentBatch.end);
          const nextStart = toMin(nextRange.start);
          const nextEnd = toMin(nextRange.end);

          // Check Overlap or Adjacency (e.g. 10:00 ends, 10:00 starts)
          if (nextStart <= currEnd) {
              // Merge: keep start, take max end
              const newEndMin = Math.max(currEnd, nextEnd);
              currentBatch = { 
                  ...currentBatch, 
                  end: toStr(newEndMin) 
              };
          } else {
              // No overlap: push current, move to next
              merged.push(currentBatch);
              currentBatch = nextRange;
          }
      }
      // Push the final batch
      merged.push(currentBatch);

      return merged;
  };
 const handleSaveAvailability = async (modalData) => {
    if (!vetAFM) { showAlert("Error: No Vet ID found.", "error"); return; }

    let updatedSchedule = transformStateToDb(scheduleData);
    let updatedExtra = [...extraAvailability];
    let updatedCancelled = [...cancelledAvailability];

    const { mode, recurrence, dayOfWeek, specificDate, untilDate, startTime, endTime, actions } = modalData;
    const englishDay = dayMap[dayOfWeek];
    const requestRange = { start: startTime, end: endTime };

    // --- WEEKLY (Base Schedule) ---
    if (recurrence === 'weekly') {
        // ... (Keep existing Weekly Logic) ...
        if (mode === 'add') {
            updatedSchedule[englishDay] = { start: startTime, end: endTime, allowedServices: actions };
            const newLocalData = { ...scheduleData };
            newLocalData[dayOfWeek] = { startTime, endTime, actions, status: 'open', enabled: true, submitted: true };
            setScheduleData(newLocalData);
        } else {
            // Remove weekly logic (cutting from edges)
            const baseDay = updatedSchedule[englishDay];
            if (baseDay) {
                const bStart = toMin(baseDay.start);
                const bEnd = toMin(baseDay.end);
                const rStart = toMin(startTime);
                const rEnd = toMin(endTime);

                if (rStart > bStart && rEnd < bEnd) {
                    showAlert("Δεν υποστηρίζεται η αφαίρεση ενδιάμεσου ωραρίου...", "warning");
                    return; 
                }

                let newStart = baseDay.start;
                let newEnd = baseDay.end;
                let isDayClosed = false;

                if (rStart <= bStart && rEnd >= bEnd) isDayClosed = true;
                else if (rStart <= bStart && rEnd > bStart) newStart = endTime;
                else if (rStart > bStart && rEnd >= bEnd) newEnd = startTime;

                if (isDayClosed) {
                    updatedSchedule[englishDay] = null;
                    const newLocalData = { ...scheduleData };
                    newLocalData[dayOfWeek] = { startTime: "09:00", endTime: "21:00", actions: defaultActions, status: 'closed', enabled: false, submitted: true };
                    setScheduleData(newLocalData);
                } else {
                    updatedSchedule[englishDay] = { ...baseDay, start: newStart, end: newEnd };
                    const newLocalData = { ...scheduleData };
                    newLocalData[dayOfWeek] = { ...newLocalData[dayOfWeek], startTime: newStart, endTime: newEnd, status: 'open', enabled: true, submitted: true };
                    setScheduleData(newLocalData);
                }
            }
        }
    } 
    // --- SPECIFIC DATES (Extra/Cancelled) ---
    else {
        const datesToProcess = recurrence === 'once' ? [specificDate] : getDatesUntil(dayOfWeek, untilDate);

        datesToProcess.forEach(dateStr => {
            const d = new Date(dateStr);
            const dNameEng = d.toLocaleDateString('en-US', { weekday: 'long' });
            const baseDay = updatedSchedule[dNameEng];

            // --------------------- ADD MODE ---------------------
            if (mode === 'add') {
                // A. CLEANUP CANCELLED (Restore hours)
                let newCancelledList = [];
                updatedCancelled.forEach(c => {
                    if (c.date === dateStr) {
                        const remains = subtractTimeRanges(c, requestRange);
                        newCancelledList.push(...remains);
                    } else {
                        newCancelledList.push(c);
                    }
                });
                updatedCancelled = newCancelledList;

                // B. ADD TO EXTRA (Only what isn't in Base)
                let partsToAdd = [];
                if (baseDay) {
                    partsToAdd = subtractTimeRanges({ ...requestRange, allowedServices: actions, date: dateStr }, baseDay);
                } else {
                    partsToAdd = [{ ...requestRange, allowedServices: actions, date: dateStr }];
                }
                
                // Add the new parts
                partsToAdd.forEach(part => updatedExtra.push(part));
                
                // C. MERGE EXTRAS (This fixes your issue)
                // Filter extras specific to THIS date
                const extrasForDate = updatedExtra.filter(ex => ex.date === dateStr);
                // Filter extras for OTHER dates
                const otherExtras = updatedExtra.filter(ex => ex.date !== dateStr);
                // Merge the specific date extras
                const mergedExtras = mergeTimeRanges(extrasForDate); 
                // Recombine
                updatedExtra = [...otherExtras, ...mergedExtras];
            } 
            // -------------------- REMOVE MODE --------------------
            else {
                // A. CLEANUP EXTRA (Remove added hours)
                let newExtraList = [];
                updatedExtra.forEach(ex => {
                    if (ex.date === dateStr) {
                        const remains = subtractTimeRanges(ex, requestRange);
                        newExtraList.push(...remains);
                    } else {
                        newExtraList.push(ex);
                    }
                });
                updatedExtra = newExtraList;

                // B. ADD TO CANCELLED (Only if overlapping Base)
                if (baseDay) {
                    const overlap = getIntersection(baseDay, requestRange);
                    if (overlap) {
                        updatedCancelled.push({
                            date: dateStr,
                            start: overlap.start,
                            end: overlap.end
                        });
                    }
                }

                // C. MERGE CANCELLED
                const cancelsForDate = updatedCancelled.filter(c => c.date === dateStr);
                const otherCancels = updatedCancelled.filter(c => c.date !== dateStr);
                const mergedCancels = mergeTimeRanges(cancelsForDate);
                updatedCancelled = [...otherCancels, ...mergedCancels];
            }
        });
    }

    const fullPayload = {
        vetAFM: vetAFM,
        schedule: updatedSchedule,
        extraAvailability: updatedExtra,
        cancelledAvailability: updatedCancelled,
        updatedAt: new Date().toISOString()
    };

    await performSave(fullPayload, null);
    
    setExtraAvailability(updatedExtra);
    setCancelledAvailability(updatedCancelled);
  };
  const performSave = async (payload, newScheduleData) => {
      let res;
      if (scheduleDbId) {
        res = await fetch(`${API_URL}/vetSchedule/${scheduleDbId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch(`${API_URL}/vetSchedule`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, createdAt: new Date().toISOString() })
        });
      }

      if (res.ok) {
        const savedData = await res.json();
        if (!scheduleDbId) setScheduleDbId(savedData.id);
        if (newScheduleData) setScheduleData(newScheduleData); // Update UI if passed
        showAlert("Επιτυχής ενημέρωση!", "success");
      } else {
        throw new Error("Failed to save");
      }
  };
  const isTimeContained = (baseStart, baseEnd, targetStart, targetEnd) => {
      if (!baseStart || !baseEnd) return false;
      const [bsH, bsM] = baseStart.split(':').map(Number);
      const [beH, beM] = baseEnd.split(':').map(Number);
      const [tsH, tsM] = targetStart.split(':').map(Number);
      const [teH, teM] = targetEnd.split(':').map(Number);
      
      const baseMin = bsH * 60 + bsM;
      const baseMax = beH * 60 + beM;
      const targetMin = tsH * 60 + tsM;
      const targetMax = teH * 60 + teM;

      return baseMin <= targetMin && baseMax >= targetMax;
  };
const isTimeOverlapping = (baseStart, baseEnd, targetStart, targetEnd) => {
      if (!baseStart || !baseEnd) return false;
      const [bsH, bsM] = baseStart.split(':').map(Number);
      const [beH, beM] = baseEnd.split(':').map(Number);
      const [tsH, tsM] = targetStart.split(':').map(Number);
      const [teH, teM] = targetEnd.split(':').map(Number);
      
      const baseMin = bsH * 60 + bsM;
      const baseMax = beH * 60 + beM;
      const targetMin = tsH * 60 + tsM;
      const targetMax = teH * 60 + teM;

      // Overlap condition: Start(A) < End(B) && Start(B) < End(A)
      return baseMin < targetMax && targetMin < baseMax;
  };
  // Date Generator: Returns array of YYYY-MM-DD strings
  const getDatesUntil = (greekDay, untilDateStr) => {
      const dates = [];
      const englishDayTarget = dayMap[greekDay]; // e.g., "Monday"
      const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      const targetIdx = daysOfWeek.indexOf(englishDayTarget);
      
      let current = new Date(); // Start from today
      const end = new Date(untilDateStr);
      
      // Advance 'current' to the next occurrence of the target day
      let dayDiff = targetIdx - current.getDay();
      if (dayDiff <= 0) dayDiff += 7; // Ensure it's in the future
      current.setDate(current.getDate() + dayDiff);

      while (current <= end) {
          dates.push(current.toISOString().split('T')[0]); 
          current.setDate(current.getDate() + 7);
      }
      return dates;
  };
  // --- Helpers ---
  const getDaysInMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const getFirstDayOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  const formatDate = (date) => date.toLocaleDateString("el-GR", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  const getWeekStart = (date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  };
  const getWeekDays = () => {
    const weekStart = getWeekStart(selectedDate);
    const days = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(weekStart);
      date.setDate(date.getDate() + i);
      days.push(date);
    }
    return days;
  };
  const goToPreviousMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  const goToNextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  const handleDateSelect = (date) => setSelectedDate(date);
  const getDayAvailability = (day) => (day % 7 === 0 || day === 27 ? "none" : (day % 3 === 0 ? "low" : "high"));
  const goToPreviousWeek = () => { const newDate = new Date(selectedDate); newDate.setDate(selectedDate.getDate() - 7); setSelectedDate(newDate); };
  const goToNextWeek = () => { const newDate = new Date(selectedDate); newDate.setDate(selectedDate.getDate() + 7); setSelectedDate(newDate); };

  // --- RENDER CALENDARS ---
  // --- NEW: CALCULATE CAPACITY FOR A SPECIFIC DAY ---
  const getDayStatus = (date) => {
    // 1. Filter appointments for this specific day (excluding passed appointments)
    const dateStr = date.toLocaleDateString("en-CA");
    const dayAppointments = appointments.filter(app => {
        const appDate = new Date(app.start);
        const isPast = isDatePast(appDate);
        // Only count non-cancelled and non-past appointments for current occupancy
        return appDate.toLocaleDateString("en-CA") === dateStr && app.status !== 'cancelled' && !isPast;
    });

    const bookedCount = dayAppointments.length;

    // RULE: If no appointments are made, leave blank
    if (bookedCount === 0) return "empty";

    // 2. Calculate Total Available Slots (Hours) for this day
    // We loop through the standard work day (e.g., 8:00 - 22:00) to check valid slots
    let availableSlots = 0;
    const hoursToCheck = Array.from({ length: 14 }, (_, i) => 8 + i); // 8:00 to 21:00

    hoursToCheck.forEach(hour => {
        const slotStartMin = hour * 60;
        let isOpen = false;

        // A. Check Extra Availability
        const extras = extraAvailability.filter(e => e.date === dateStr);
        const hasExtra = extras.some(extra => 
            slotStartMin >= toMin(extra.start) && slotStartMin < toMin(extra.end)
        );

        if (hasExtra) {
            isOpen = true;
        } else {
            // B. Check Base Schedule (if not cancelled)
            const isCancelled = cancelledAvailability.some(c => 
                c.date === dateStr && slotStartMin >= toMin(c.start) && slotStartMin < toMin(c.end)
            );
            const isHoliday = HOLIDAYS_2026.includes(dateStr);

            if (!isCancelled && !isHoliday && scheduleData) {
                const dayName = date.toLocaleDateString("el-GR", { weekday: "long" });
                const daySchedule = scheduleData[dayName];
                if (daySchedule && daySchedule.enabled && daySchedule.submitted) {
                    if (slotStartMin >= toMin(daySchedule.startTime) && slotStartMin < toMin(daySchedule.endTime)) {
                        isOpen = true;
                    }
                }
            }
        }
        
        if (isOpen) availableSlots++;
    });

    // 3. Determine Status based on Percentage
    if (availableSlots === 0) return "none"; // Should theoretically be blocked, but if overbooked -> none

    const percentage = bookedCount / availableSlots;

    if (percentage >= 1) return "none"; // 100% Full -> Red
    if (percentage >= 0.65) return "low"; // 70%+ Full -> Orange
    return "high"; // < 70% -> Green
  };

  // --- UPDATED RENDER SMALL CALENDAR ---
  const renderSmallCalendar = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const firstDayIndex = getFirstDayOfMonth(currentDate); 
    // FIX: Adjust offset because getDay() returns 0 for Sunday, but our calendar starts on Monday
    // Mon(1)->0, Tue(2)->1 ... Sun(0)->6
    const emptySlots = (firstDayIndex + 6) % 7; 

    const monthName = currentDate.toLocaleDateString("el-GR", { month: "long", year: "numeric" })
        .toUpperCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const days = [];
    // Add empty slots for correct alignment
    for (let i = 0; i < emptySlots; i++) {
        days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
    }

    // Add actual days
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
      const isSelected = selectedDate.toDateString() === date.toDateString();
      const status = getDayStatus(date); // <--- Use the real logic
      const isPast = isDatePast(date);

      days.push(
        <div key={day} className={`calendar-day-wrapper`} onClick={() => handleDateSelect(date)}>
          <div className={`calendar-day ${status} ${isSelected ? "selected" : ""}`}>
            {day}
          </div>
        </div>
      );
    }

    return (
      <div className="small-calendar">
        <div className="calendar-header-pill">
          <button onClick={goToPreviousMonth} className="calendar-nav-btn"><MdKeyboardArrowLeft size={24} /></button>
          <span className="calendar-month-text">{monthName}</span>
          <button onClick={goToNextMonth} className="calendar-nav-btn"><MdKeyboardArrowRight size={24} /></button>
        </div>
        {/* Greek Header: Mon -> Sun */}
        <div className="calendar-weekdays">{["Δ", "Τ", "Τ", "Π", "Π", "Σ", "Κ"].map((d, i) => <div key={i} className="weekday">{d}</div>)}</div>
        <div className="calendar-days">{days}</div>
        
        <div className="calendar-mini-legend">
          <div className="mini-legend-item"><span className="dot high"></span><span>Πολλά διαθέσιμα</span></div>
          <div className="mini-legend-item"><span className="dot low"></span><span>Λίγα διαθέσιμα</span></div>
          <div className="mini-legend-item"><span className="dot none"></span><span>Κανένα διαθέσιμο</span></div>
        </div>
      </div>
    );
  };

 const renderWeeklyCalendar = () => {
    const weekDays = getWeekDays();
    const hours = Array.from({ length: 14 }, (_, i) => 8 + i);

    // 1. Availability Logic (Green cells)
    const isSlotAvailable = (date, hour) => {
      const dateStr = date.toLocaleDateString("en-CA"); 
      const slotStartMin = hour * 60; 

      const extras = extraAvailability.filter(e => e.date === dateStr);
      for (const extra of extras) {
        if (slotStartMin >= toMin(extra.start) && slotStartMin < toMin(extra.end)) return true; 
      }

      const cancels = cancelledAvailability.filter(c => c.date === dateStr);
      for (const cancel of cancels) {
        if (slotStartMin >= toMin(cancel.start) && slotStartMin < toMin(cancel.end)) return false;
      }

      if (HOLIDAYS_2026.includes(dateStr)) {
        return false;
      }

      if (!scheduleData) return false;
      const dayName = date.toLocaleDateString("el-GR", { weekday: "long" });
      const daySchedule = scheduleData[dayName];
      if (daySchedule && daySchedule.enabled && daySchedule.submitted) {
        if (slotStartMin >= toMin(daySchedule.startTime) && slotStartMin < toMin(daySchedule.endTime)) return true;
      }
      return false;
    };

    // 2. Appointment Matching Logic (WITH FILTERING)
    // 2. Appointment Matching Logic (Time + Status + Search)
    const getAppointmentsForSlot = (date, hour) => {
        const dateStr = date.toLocaleDateString("en-CA"); 
        
        return appointments.filter(app => {
            const appDate = new Date(app.start); 
            const appDateStr = appDate.toLocaleDateString("en-CA");
            const appHour = appDate.getHours();
            const isTimeMatch = appDateStr === dateStr && appHour === hour;
            
            if (!isTimeMatch) return false;

            // --- CHANGED LOGIC START ---
            
            // 1. Calculate effective status
            const isPast = isDatePast(appDate);
            let effectiveStatus = app.status;
            
            // If it's in the past and NOT cancelled, treat it as 'passed'
            if (isPast && app.status !== 'cancelled') {
               effectiveStatus = 'passed';
            }

            // 2. Save it to the object so the renderer knows which color to use
            app.displayStatus = effectiveStatus; 

            // 3. Filter based on this new effective status
            if (filterStatus !== "all" && effectiveStatus !== filterStatus) {
                return false;
            }
            // --- CHANGED LOGIC END ---

            if (searchQuery.trim() !== "") {
                const query = searchQuery.trim();
                const chip = app.microchip || ""; 
                if (!chip.includes(query)) {
                    return false;
                }
            }

            return true;
        });
    };

    return (
      <div className="weekly-calendar">
        <div className="week-header">
          <div className="week-header-flex">
            <button onClick={goToPreviousWeek} className="calendar-nav-btn side-arrow">
              <MdKeyboardArrowLeft size={24} />
            </button>
            <div className="week-days-row">
              <div className="time-column-header"></div>
              {weekDays.map((day, idx) => {
                const isPast = isDatePast(day);
                return(
                <div key={idx} className={`week-day-header ${day.toDateString() === new Date().toDateString() ? "today-header" : ""} ${isPast ? "past-header" : ""}`}>
                  <div className="day-name">{day.toLocaleDateString("el-GR", { weekday: "short" })}</div>
                  <div className="day-date">{day.getDate()}</div>
                </div>
              );
            })}
            </div>
            <button onClick={goToNextWeek} className="calendar-nav-btn side-arrow">
              <MdKeyboardArrowRight size={24} />
            </button>
          </div>
        </div>
        <div className="week-grid">
          {hours.map((hour) => (
            <div key={hour} className="time-slot">
              <div className="time-label">{`${String(hour).padStart(2, "0")}:00`}</div>
              {weekDays.map((day, dayIdx) => {
                const isPast = isDatePast(day);
                const available = isSlotAvailable(day, hour);
                // This now returns only the filtered appointments
                const slotAppointments = getAppointmentsForSlot(day, hour);

                return (
                  <div 
                    key={dayIdx} 
                    className={`appointment-cell ${isPast ? "past-slot" : (available ? "available-slot" : "")}`}
                  >
                    {slotAppointments.map(app => (
                        <button 
                            key={app.id}
                            className={isPast? "appointment-entry-btn-passed" : "appointment-entry-btn"}
                            style={{ backgroundColor: getStatusColor(app.displayStatus || app.status) }}
                            title={`Κατάσταση: ${statusTranslations[app.displayStatus || app.status] || app.displayStatus || app.status} - Υπηρεσία: ${serviceTranslations[app.service] || app.service}`}
                            onClick={(e) => handleAppointmentClick(e, app)}
                            // disabled={isPast}
                        >
                            {getServiceIcon(app.service)}
                        </button>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  };
  const ClarificationsForBigCalendar = () => {
    const statusTypes = [
      { type: "confirmed", label: "Επιβεβαιωμένο", color: "#1ec8bb" }, 
      { type: "pending", label: "Σε εκκρεμότητα", color: "#f39146" }, 
      { type: "cancelled", label: "Ακυρωμένο", color: "#a58586" },
      { type: "passed", label: "Περασμένο", color: "#999999" }     
    ];

    const appointmentGroups = [
      [
        { type: "vaccine", label: "Εμβόλιο", icon: <TbVaccine size={20} /> },
        { type: "sterilization", label: "Στείρωση", icon: <BsScissors size={18} /> },
        { type: "checkup", label: "Καταγραφή-Μεταβίβαση-Υιοθεσία-Αναδοχή-Απώλεια-Εύρεση", icon: <FaRegFileAlt size={18} style={{ transform: "rotate(180deg)" }} /> }
      ],
      [
        { type: "exam", label: "Εξέταση-Διάγνωση", icon:  <ExamineIcon size={15} color="#08080896" /> },
        { type: "surgery", label: "Χειρουργείο", icon: <SurgeryIcon size={16} color="#08080896" /> }
      ]
    ]; 

    return (
      <div className="appointments-legend">
        <div className="legend-content">
          <div className="legend-column">
            {statusTypes.map((status) => (
              <div key={status.type} className="legend-item">
                <span className="status-box" style={{ backgroundColor: status.color }}></span>
                <span className="legend-label">{status.label}</span>
              </div>
            ))}
          </div>

          <div className="legend-column two-columns">
            <div className="legend-subcolumn">
              {appointmentGroups[0].map((type) => (
                <div key={type.type} className="legend-item">
                  <span className="legend-icon-plain">{type.icon}</span>
                  <span className="legend-label">{type.label}</span>
                </div>
              ))}
            </div>
            <div className="legend-subcolumn">
              {appointmentGroups[1].map((type) => (
                <div key={type.type} className="legend-item">
                  <span className="legend-icon-plain">{type.icon}</span>
                  <span className="legend-label">{type.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    );
  };

  return (
    <div className="vet-appointments">
      <Breadcrumbs />
       <h1 style={{ textAlign: "left" }}>Τα Ραντεβού Μου</h1>
      <div className="appointments-container">
        <div className="appointments-left-panel">{renderSmallCalendar()}</div>


        <div className="appointments-main-content">

          <div className="appointments-toolbar">
            <div className=" filter-wrapper">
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
              <input type="text" 
              placeholder="Αναζήτηση βάσει microchip" 
              value={searchQuery} 
              onChange={(e) => setSearchQuery(e.target.value)} 
              className="search-input"/>

              {searchQuery ? (
                <MdClose 
                  className="search-icon" 
                  size={20} 
                 onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSearchQuery(""); 
                  }}
                />
              ) : (
                <MdSearch className="search-icon" size={20} />
              )}
            </div>
            <button
              className="toolbar-item notifications-btn "
              onClick={() => window.location.href = '/vets-appointments-gathered'}
              title="Ειδοποιήσεις"
            >
              Όλα Τα Ραντεβού
            </button>
            </div>
            
        <div className="appointments-right-panel">
            <button className="schedule-btn" onClick={handleOpenAvailabilityModal} >
              Αλλαγή Διαθεσιμότητας
            </button>
          
          <div className="selected-date-info">
            <div className="date-text-group">
                
                <h2><FaRegCalendarCheck size={24} className="date-icon" />{formatDate(selectedDate)}</h2>
            </div>

            <button className="schedule-btn" onClick={handleOpenScheduleModal} 
            title={savingSchedule ? "Αποθήκευση" : "Ορίστε/Προβάλετε το ωράριο σας"}
            disabled={savingSchedule}>
              {savingSchedule ? "Αποθήκευση..." : "Ωράριο"}
            </button>
          </div>
          {renderWeeklyCalendar()}
          {ClarificationsForBigCalendar()}
        </div>
        </div>

      </div>
      
      {/* Existing Schedule Modal */}
      <ScheduleModal 
        isOpen={isScheduleModalOpen}
        onClose={handleCloseScheduleModal}
        onSave={handleSaveSchedule}
        initialData={scheduleData} 
      />

      {/* New Availability Modal */}
     <AvailabilityModal 
        isOpen={isAvailabilityModalOpen}
        onClose={handleCloseAvailabilityModal}
        onSave={handleSaveAvailability}
        initialDate={selectedDate} // <--- PASS CURRENT DATE
        scheduleData={scheduleData} // <--- PASS SCHEDULE DATA
      />
      {selectedAppointment && (
        <div 
          style={{ 
            position: 'absolute', 
            top: cardPosition.top, 
            left: cardPosition.left, 
            zIndex: 1000 
          }}
          onClick={(e) => e.stopPropagation()} // Stop clicking inside card from closing it
        >
            <AppointmentCard 
                appointment={selectedAppointment}
                onClose={() => setSelectedAppointment(null)}
                onAction={handleCardAction}
            />
        </div>
      )}
    <AlertModal 
      open={alertOpen} 
      message={alertMessage} 
      type={alertType}
      onClose={() => setAlertOpen(false)}
    />
    </div>
  );
};

export default VetAppointments;