import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Breadcrumbs from "../components/Breadcrumps";
import { FaRegCalendarCheck } from "react-icons/fa";
import { MdKeyboardArrowLeft, MdKeyboardArrowRight } from "react-icons/md";
import "./BookAppointment.css";

import { TbVaccine } from "react-icons/tb";
import { BsScissors } from "react-icons/bs";
import { FaRegFileAlt } from "react-icons/fa";
import SurgeryIcon from "../components/SurgeryIcon";
import ExamineIcon from "../components/ExamineIcon";
import { MdArrowBack } from "react-icons/md";

import GuestBookingForm from "../components/GuestBookingForm";
import SuccessModal from "../components/SuccessModal";


const API = "http://localhost:3001";

const SERVICES = [
  { value: "exam", label: "Εξέταση-Διάγνωση" },
  { value: "vaccine", label: "Εμβόλιο" },
  { value: "sterilization", label: "Στείρωση" },
  { value: "surgery", label: "Χειρουργείο" },
  { value: "checkup", label: "Καταγραφή-Μεταβίβαση-Υιοθεσία-Ανάδοση-Απώλεια-Εύρεση" },
];

const ICON_SIZE = 18;

const getServiceIcon = (service) => {
  switch (service) {
    case "vaccine":
      return <TbVaccine size={ICON_SIZE} color="#1ec8bb" />;
    case "surgery":
      return <SurgeryIcon width={ICON_SIZE} height={ICON_SIZE} />;
    case "sterilization":
      return <BsScissors size={ICON_SIZE} color="#1ec8bb" />;
    case "checkup":
      return (
        <FaRegFileAlt
          size={ICON_SIZE}
          style={{ transform: "rotate(180deg)" }}
          color="#1ec8bb"
        />
      );
    case "exam":
      return <ExamineIcon width={ICON_SIZE} height={ICON_SIZE} />;
    default:
      return <FaRegFileAlt size={ICON_SIZE} color="#ccc" />;
  }
};

const dayMap = {
  Δευτέρα: "Monday",
  Τρίτη: "Tuesday",
  Τετάρτη: "Wednesday",
  Πέμπτη: "Thursday",
  Παρασκευή: "Friday",
  Σάββατο: "Saturday",
  Κυριακή: "Sunday",
};
const reverseDayMap = {
  Monday: "Δευτέρα",
  Tuesday: "Τρίτη",
  Wednesday: "Τετάρτη",
  Thursday: "Πέμπτη",
  Friday: "Παρασκευή",
  Saturday: "Σάββατο",
  Sunday: "Κυριακή",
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

const pad2 = (n) => String(n).padStart(2, "0");
const formatDateGR = (date) =>
  date.toLocaleDateString("el-GR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

const toMin = (timeStr) => {
  const [h, m] = String(timeStr).split(":").map(Number);
  return h * 60 + (m || 0);
};

const BookAppointment = () => {
  const { vetId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("mypet_user"));
    } catch {
      return null;
    }
  });

  const [vet, setVet] = useState(null);
  const [pets, setPets] = useState([]);
  const [selectedPetId, setSelectedPetId] = useState("");

  const [selectedService, setSelectedService] = useState("");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState(null);

  const [scheduleData, setScheduleData] = useState(null);
  const [extraAvailability, setExtraAvailability] = useState([]);
  const [cancelledAvailability, setCancelledAvailability] = useState([]);

  const [appointments, setAppointments] = useState([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [error, setError] = useState(null);

  const [showConfirm, setShowConfirm] = useState(false);

  const [didApplyPreselect, setDidApplyPreselect] = useState(false);
  const [preselectedSlot, setPreselectedSlot] = useState(false);


  const [showGuestForm, setShowGuestForm] = useState(false);

  const [successOpen, setSuccessOpen] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");


  const hours = useMemo(() => Array.from({ length: 14 }, (_, i) => 8 + i), []);

  const isOwner = user?.role === "owner";

  useEffect(() => {
    const storedUser = (() => {
      try {
        return JSON.parse(localStorage.getItem("mypet_user"));
      } catch {
        return null;
      }
    })();

    if (storedUser && storedUser.role === "owner") {
      setUser(storedUser);

      fetch(`${API}/petRecords`)
        .then((res) => res.json())
        .then((data) => {
          const userPets = (Array.isArray(data) ? data : []).filter(
            (p) => p.ownerAFM === storedUser.taxId
          );
          setPets(userPets);
          if (userPets.length > 0) setSelectedPetId(userPets[0].id);
        })
        .catch(() => {});
    } else {
      setUser(null);
      setPets([]);
      setSelectedPetId("");
    }
  }, []);

  useEffect(() => {
    const run = async () => {
      try {
        setError(null);
        const res = await fetch(`${API}/users?id=${encodeURIComponent(vetId)}`);
        const data = await res.json();
        setVet(data?.[0] ?? null);
      } catch {
        setError("Αποτυχία φόρτωσης κτηνιάτρου.");
      }
    };
    if (vetId) run();
  }, [vetId]);

  useEffect(() => {
    const run = async () => {
      if (!vet?.taxId) return;

      try {
        const res = await fetch(
          `${API}/vetSchedule?vetAFM=${encodeURIComponent(String(vet.taxId))}`
        );
        const data = await res.json();

        if (Array.isArray(data) && data.length > 0) {
          const dbRecord = data[0];
          setExtraAvailability(dbRecord.extraAvailability || []);
          setCancelledAvailability(dbRecord.cancelledAvailability || []);
          setScheduleData(transformDbToState(dbRecord.schedule));
        } else {
          setExtraAvailability([]);
          setCancelledAvailability([]);
          setScheduleData(createEmptySchedule());
        }
      } catch {
        setScheduleData(createEmptySchedule());
        setExtraAvailability([]);
        setCancelledAvailability([]);
      }
    };

    run();
  }, [vet]);

  useEffect(() => {
    const run = async () => {
      if (!vet?.taxId) return;

      try {
        setError(null);
        const res = await fetch(
          `${API}/appointments?vetAFM=${encodeURIComponent(String(vet.taxId))}`
        );
        const data = await res.json();
        setAppointments(Array.isArray(data) ? data : []);
      } catch {
        setAppointments([]);
      }
    };

    run();
  }, [vet]);

  useEffect(() => {
    const preSvc = location.state?.service;
    if (preSvc && !selectedService) {
      setSelectedService(preSvc);
    }
  }, [location.state, selectedService]);
  useEffect(() => {
    if (didApplyPreselect) return;

    const startISO = location.state?.start;
    if (!startISO) return;

    const d = new Date(startISO);
    if (isNaN(d)) return;

    const hh = pad2(d.getHours());
    const mm = pad2(d.getMinutes());
    const timeStr = `${hh}:${mm}`;

    setSelectedDate(d);
    setCurrentDate(new Date(d.getFullYear(), d.getMonth(), 1));
    setSelectedTime(timeStr);

    setPreselectedSlot(true);
    setDidApplyPreselect(true);
  }, [location.state, didApplyPreselect]);

  const createEmptySchedule = () => {
    const empty = {};
    Object.values(reverseDayMap).forEach((greekDay) => {
      empty[greekDay] = {
        startTime: "09:00",
        endTime: "21:00",
        enabled: false,
        submitted: true,
        allowedServices: {},
      };
    });
    return empty;
  };

  const transformDbToState = (dbSchedule) => {
    const newState = {};
    Object.values(reverseDayMap).forEach((greekDay) => {
      const englishDay = dayMap[greekDay];
      const dayData = dbSchedule?.[englishDay];

      if (dayData) {
        newState[greekDay] = {
          startTime: dayData.start,
          endTime: dayData.end,
          enabled: true,
          submitted: true,
          allowedServices: dayData.allowedServices || {},
        };
      } else {
        newState[greekDay] = {
          startTime: "09:00",
          endTime: "21:00",
          enabled: false,
          submitted: true,
          allowedServices: {},
        };
      }
    });
    return newState;
  };

  const getWeekStart = (date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  };

  const getWeekDays = () => {
    const start = getWeekStart(selectedDate);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return d;
    });
  };

  const goToPreviousWeek = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 7);
    setSelectedDate(d);
    setSelectedTime(null);
    setPreselectedSlot(false);
  };

  const goToNextWeek = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 7);
    setSelectedDate(d);
    setSelectedTime(null);
    setPreselectedSlot(false);
  };

  const goToPreviousMonth = () =>
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const goToNextMonth = () =>
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

  const getDaysInMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const getFirstDayOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1).getDay();

  const isPastSlot = (date, hour) => {
    const now = new Date();
    const slot = new Date(date);
    slot.setHours(hour, 0, 0, 0);
    return slot < now;
  };

  const isServiceAllowedOnDay = (date, service) => {
    if (!scheduleData) return false;
    if (!service) return false;

    const greekDay = date.toLocaleDateString("el-GR", { weekday: "long" });
    const daySchedule = scheduleData[greekDay];
    if (!daySchedule || !daySchedule.enabled || !daySchedule.submitted) return false;

    const allowed = daySchedule.allowedServices || {};
    if (allowed && Object.keys(allowed).length > 0) {
      return allowed[service] === true;
    }
    return true;
  };

  const isSlotAvailable = (date, hour, service) => {
    if (!scheduleData) return false;

    const dateStr = date.toLocaleDateString("en-CA");
    const slotStartMin = hour * 60;

    // Check if it's a holiday - holidays are unavailable unless explicitly added to extra availability
    const isHoliday = HOLIDAYS_2026.includes(dateStr);

    // Check extraAvailability first - these override everything and don't require service checks
    const extras = extraAvailability.filter((e) => e.date === dateStr);
    for (const ex of extras) {
      if (slotStartMin >= toMin(ex.start) && slotStartMin < toMin(ex.end)) return true;
    }

    // If it's a holiday and no extra availability for this slot, block it
    if (isHoliday) return false;

    // Check if cancelled - this blocks the slot
    const cancels = cancelledAvailability.filter((c) => c.date === dateStr);
    for (const c of cancels) {
      if (slotStartMin >= toMin(c.start) && slotStartMin < toMin(c.end)) return false;
    }

    // For regular schedule, check service allowance first
    if (!isServiceAllowedOnDay(date, service)) return false;

    const greekDay = date.toLocaleDateString("el-GR", { weekday: "long" });
    const daySchedule = scheduleData[greekDay];
    if (!daySchedule || !daySchedule.enabled || !daySchedule.submitted) return false;

    return slotStartMin >= toMin(daySchedule.startTime) && slotStartMin < toMin(daySchedule.endTime);
  };

  const getAppointmentAtSlot = (date, hour) => {
    const dateStr = date.toLocaleDateString("en-CA");
    const list = Array.isArray(appointments) ? appointments : [];
    for (const app of list) {
      if (!app) continue;
      // if (app.status === "cancelled") continue;
      if (String(app.vetAFM) !== String(vet?.taxId)) continue;
      const d = new Date(app.start);
      if (isNaN(d)) continue;
      if (d.toLocaleDateString("en-CA") === dateStr && d.getHours() === hour) return app;
    }
    return null;
  };

const getSlotVisual = (date, hour, service) => {
    if (!service) return { type: "unavailable", clickable: false, title: "Επίλεξε υπηρεσία" };

    const availableBySchedule = isSlotAvailable(date, hour, service);
    const past = isPastSlot(date, hour);
    const appt = getAppointmentAtSlot(date, hour);

    // 1. CHECK APPOINTMENT STATUS
    if (appt) {
      const isMine = String(appt.ownerAFM) === String(user?.taxId) && isOwner;

      // Case A: Pending
      if (appt.status === "pending") {
        if (isMine) return { type: "pending-mine", clickable: false, title: "Εκκρεμεί (δικό σου)" };
        return { type: "unavailable", clickable: false, title: "Μη διαθέσιμο" };
      }

      // Case B: Confirmed
      if (appt.status === "confirmed") {
        return { type: "unavailable", clickable: false, title: "Μη διαθέσιμο" };
      }

      // Case C: Cancelled (Initial State)
      // BLOCKS EVERYONE. The Vet hasn't released the slot yet.
      if (appt.status === "cancelled") {
         return { type: "unavailable", clickable: false, title: "Μη διαθέσιμο (Ακυρωμένο)" };
      }

      // Case D: Freed/Released (Vet made it available) 
      // BLOCKS OWNER, OPENS FOR OTHERS.
      if (appt.status === "freed") { 
         if (isMine) {
            // Still blocked for the user who created it
            return { type: "unavailable", clickable: false, title: "Μη διαθέσιμο (Ακυρώθηκε από εσάς)" };
         }
         // For everyone else, we ignore this appointment and proceed to check the schedule below
      }
    }

    // 2. CHECK SCHEDULE (Standard Checks)
    if (past) return { type: "unavailable", clickable: false, title: "Μη διαθέσιμο" };
    if (!availableBySchedule) return { type: "unavailable", clickable: false, title: "Μη διαθέσιμο" };

    return { type: "available", clickable: true, title: "Διαθέσιμο" };
  };
  const canPickSlotForService = (date, hour, service) => {
    const v = getSlotVisual(date, hour, service);
    return v.type === "available" && v.clickable;
  };

  const keepSelectedSlotIfStillValid = (nextService) => {
    if (!selectedTime) return;

    if (!nextService) {
      setSelectedTime(null);
      setPreselectedSlot(false);
      return;
    }

    const hour = Number(String(selectedTime).slice(0, 2));
    const ok = canPickSlotForService(selectedDate, hour, nextService);

    if (!ok) {
      setSelectedTime(null);
      setPreselectedSlot(false);
    }
  };

  const renderSmallCalendar = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const firstDayIndex = getFirstDayOfMonth(currentDate);
    const emptySlots = (firstDayIndex + 6) % 7;

    const monthName = currentDate
      .toLocaleDateString("el-GR", { month: "long", year: "numeric" })
      .toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    const cells = [];

    for (let i = 0; i < emptySlots; i++) {
      cells.push(<div key={`e-${i}`} className="bo-calendar-day empty"></div>);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
      const isSel = selectedDate.toDateString() === d.toDateString();

      const dayStart = new Date(d);
      dayStart.setHours(0, 0, 0, 0);
      const isPastDay = dayStart < today;
      const isToday = dayStart.getTime() === today.getTime();

      cells.push(
        <div
          key={day}
          className={`bo-calendar-day-wrapper ${isPastDay ? "disabled" : ""}`}
          onClick={() => {
            if (isPastDay) return;
            setSelectedDate(d);
            setSelectedTime(null);
            setPreselectedSlot(false);
          }}
        >
          <div className={`bo-calendar-day${isSel ? " selected" : ""}${isToday ? " today" : ""}`}>
            {day}
          </div>
        </div>
      );
    }

    return (
      <div className="bo-small-calendar">
        <div className="bo-calendar-header-pill">
          <button onClick={goToPreviousMonth} className="bo-calendar-nav-btn">
            <MdKeyboardArrowLeft size={24} />
          </button>
          <span className="bo-calendar-month-text">{monthName}</span>
          <button onClick={goToNextMonth} className="bo-calendar-nav-btn">
            <MdKeyboardArrowRight size={24} />
          </button>
        </div>

        <div className="bo-calendar-weekdays">
          {["Δ", "Τ", "Τ", "Π", "Π", "Σ", "Κ"].map((x, i) => (
            <div key={i} className="bo-weekday">
              {x}
            </div>
          ))}
        </div>

        <div className="bo-calendar-days">{cells}</div>
      </div>
    );
  };

  const renderWeeklyCalendar = () => {
    const weekDays = getWeekDays();

    return (
      <div className="bo-weekly-calendar">
        <div className="bo-week-header">
          <div className="bo-week-header-flex">
            <button onClick={goToPreviousWeek} className="bo-calendar-nav-btn side-arrow">
              <MdKeyboardArrowLeft size={24} />
            </button>

            <div className="bo-week-days-row">
              <div className="bo-time-column-header"></div>
              {weekDays.map((day, idx) => {
                const isToday = day.toDateString() === new Date().toDateString();
                const isSelected = day.toDateString() === selectedDate.toDateString();
                return (
                  <div
                    key={idx}
                    className={`bo-week-day-header${isToday ? " today-header" : ""}${
                      isSelected ? " selected-header" : ""
                    }`}
                  >
                    <div className="day-name">{day.toLocaleDateString("el-GR", { weekday: "short" })}</div>
                    <div className="day-date">{day.getDate()}</div>
                  </div>
                );
              })}
            </div>

            <button onClick={goToNextWeek} className="bo-calendar-nav-btn side-arrow">
              <MdKeyboardArrowRight size={24} />
            </button>
          </div>
        </div>

        <div className="bo-week-grid">
          {hours.map((hour) => (
            <div key={hour} className="bo-time-slot">
              <div className="bo-time-label">{`${pad2(hour)}:00`}</div>

              {weekDays.map((day, idx) => {
                const v = getSlotVisual(day, hour, selectedService);

                const active =
                  selectedTime === `${pad2(hour)}:00` &&
                  selectedDate.toLocaleDateString("en-CA") === day.toLocaleDateString("en-CA");

                const cls = [
                  "bo-appointment-cell",
                  v.type === "available" ? "available-slot" : "",
                  v.type === "unavailable" ? "unavailable-slot" : "",
                  v.type === "pending-mine" ? "pending-slot" : "",
                  active ? "active-slot" : "",
                ]
                  .join(" ")
                  .trim();

                return (
                  <button
                    key={idx}
                    type="button"
                    className={cls}
                    disabled={!v.clickable}
                    title={v.title}
                    onClick={() => {
                      if (!v.clickable) return;
                      setSelectedDate(day);
                      setSelectedTime(`${pad2(hour)}:00`);
                      setPreselectedSlot(false);
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const showToast = (msg) => {
    setToast(msg);
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => setToast(null), 4500);
  };

  const canBook = useMemo(() => {
    if (!vetId) return false;
    if (!selectedService) return false;
    if (!selectedTime) return false;

    const hour = Number(String(selectedTime).slice(0, 2));
    if (isPastSlot(selectedDate, hour)) return false;

    if (isOwner && !selectedPetId) return false;

    // Allow booking if slot is preselected, even if canPickSlotForService returns false (first render after navigation)
    if (preselectedSlot) return true;

    if (!canPickSlotForService(selectedDate, hour, selectedService)) return false;

    return true;
  }, [vetId, selectedService, selectedTime, selectedDate, selectedPetId, isOwner, preselectedSlot]);

  function shortId() {
    return Math.random().toString(36).substr(2, 8);
  }

  const getStartISOFromSelection = () => {
    const hour = Number(String(selectedTime).slice(0, 2));
    const start = new Date(selectedDate);
    start.setHours(hour, 0, 0, 0);
    return start.toISOString();
  };

  const handleBookOwner = async () => {
    if (!canBook) return;

    setSaving(true);
    setError(null);

    try {
      const startISO = getStartISOFromSelection();

      const payload = {
        vetAFM: String(vet.taxId),
        microchip: String(
          pets.find((p) => String(p.id) === String(selectedPetId))?.microchip || ""
        ),
        service: selectedService,
        ownerAFM: String(user.taxId),
        ownerName: `${user.firstName} ${user.lastName}`,
        ownerPhone: user.phone
          ? user.phone.startsWith("+30")
            ? user.phone
            : `+30${user.phone}`
          : "",
        start: startISO,
        status: "pending",
        cancelledByUser: false,
        id: shortId(),
      };

      const res = await fetch(`${API}/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("POST failed");
      const newAppt = await res.json();

      setAppointments((prev) => [...prev, newAppt]);

  
      await fetch(`${API}/notifications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: String(vetId),
          appointmentId: newAppt.id,
          type: "appointment",
          message: `Νέο ραντεβού προς επιβεβαίωση για ${formatDateGR(selectedDate)} στις ${selectedTime}`,
          createdAt: new Date().toISOString(),
          isRead: false,
        }),
      });

      showToast(
        "Το ραντεβού καταχωρήθηκε με κατάσταση «Εκκρεμεί». Μπορείτε να δείτε την εξέλιξή του από «Τα Ραντεβού μου»."
      );

      setSelectedTime(null);
      setPreselectedSlot(false);
    } catch {
      setError("Κάτι πήγε στραβά στην καταχώρηση. Δοκίμασε ξανά.");
    } finally {
      setSaving(false);
    }
  };

  const handleBookGuest = async ({ ownerName, ownerPhone }) => {
    if (!canBook) return;

    setSaving(true);
    setError(null);

    try {
      const startISO = getStartISOFromSelection();

      const payload = {
        vetAFM: String(vet.taxId),
        microchip: "",
        service: selectedService,
        ownerAFM: "",
        ownerName: ownerName,
        ownerPhone: ownerPhone,
        start: startISO,
        status: "pending",
        cancelledByUser: false,
        id: shortId(),
      };

      const res = await fetch(`${API}/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("POST failed");
      const newAppt = await res.json();

      await fetch(`${API}/notifications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: String(vetId),
          appointmentId: newAppt.id,
          type: "appointment",
          message: `Νέο αίτημα ραντεβού (επισκέπτης) για ${serviceLabel} στις ${formatDateGR(selectedDate)} ${selectedTime}`,
          createdAt: new Date().toISOString(),
          isRead: false,
        }),
      });


      setAppointments((prev) => [...prev, newAppt]);

      setShowGuestForm(false);

      setSuccessMsg(
        "Το αίτημά σας καταχωρήθηκε με επιτυχία. Θα λάβετε SMS επιβεβαίωσης στο κινητό που δηλώσατε μόλις ο κτηνίατρος αποδεχτεί το ραντεβού."
      );
      setSuccessOpen(true);

      setSelectedTime(null);
      setPreselectedSlot(false);
    } catch {
      setError("Κάτι πήγε στραβά στην καταχώρηση. Δοκίμασε ξανά.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmBook = () => {
    if (!canBook) return;

    if (isOwner) setShowConfirm(true);
    else setShowGuestForm(true);
  };

  const handleConfirmYes = () => {
    setShowConfirm(false);
    handleBookOwner();
  };
  const handleConfirmNo = () => setShowConfirm(false);

  const vetTitle = vet ? `${vet.firstName ?? ""} ${vet.lastName ?? ""}`.trim() : "Κτηνίατρος";
  const serviceLabel = selectedService
    ? SERVICES.find((s) => s.value === selectedService)?.label
    : "";

  return (
    <div className="bo-page">
      <Breadcrumbs />

      <header className="bo-header">
        
          <button 
              onClick={() => {
                if (location.state && location.state.__selectVetFilters) {
                  navigate("/select-vet", { state: { __selectVetFilters: location.state.__selectVetFilters } });
                } else {
                  navigate(-1);
                }
              }}
              style={{ background: 'none', marginbottom: "10px", border: 'none', cursor: 'pointer', color: '#666', display: 'flex', alignItems: 'center' }}
              title="Πίσω"
          >
              <MdArrowBack size={28} />
          </button>
       

        <div className="bo-title">
          <h1>Ραντεβού με κτηνίατρο</h1>
          <p className="bo-subtitle">{vetTitle}</p>
        </div>
      </header>

      {error ? <div className="bo-alert">{error}</div> : null}

      <div className="bo-top-controls">
      
        {isOwner ? (
          <div className="bo-pet-selector">
            <h3>Επιλέξτε κατοικίδιό</h3>
            {pets.length === 0 ? (
              <div className="bo-empty">Δεν βρέθηκαν κατοικίδια στο προφίλ σου.</div>
            ) : (
              <select
                className="bo-pet-dropdown"
                value={selectedPetId}
                onChange={(e) => setSelectedPetId(e.target.value)}
              >
                {pets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name || "Κατοικίδιο"} {p.type ? `(${p.type})` : ""}
                  </option>
                ))}
              </select>
            )}
          </div>
        ) : (
          <div className="bo-pet-selector" style={{ justifyContent: "space-between" }}>
            <h3>Κράτηση ως επισκέπτης</h3>
            <div style={{ color: "#fff", fontSize: 13, opacity: 0.95 }}>
              Συμπληρώνετε στοιχεία στο τέλος.
            </div>
          </div>
        )}

        <div className="bo-service-bar">
          <div className="bo-service-bar-left">
            <h3>Υπηρεσία</h3>
            <div className="bo-service-preview" style={{ opacity: selectedService ? 1 : 0.7 }}>
              <span className="service-icon">{getServiceIcon(selectedService)}</span>
              <span className="bo-service-preview-text">
                {selectedService
                  ? serviceLabel
                  : "Επιλέξτε υπηρεσία για να δείτε διαθέσιμα ραντεβού"}
              </span>
            </div>
          </div>

          <div className="bo-service-bar-right">
            <label className="bo-label" htmlFor="service-select">
              Επιλογή υπηρεσίας
            </label>
            <select
              id="service-select"
              className="bo-service-dropdown"
              value={selectedService}
              onChange={(e) => {
                const next = e.target.value;
                setSelectedService(next);
                keepSelectedSlotIfStillValid(next);
              }}
            >
              <option value="" disabled>
                -- Επιλέξτε υπηρεσία --
              </option>
              {SERVICES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="bo-layout">
        <div className="bo-cal-container">
          <div className="bo-left-panel">
            <div className="bo-left-card">{renderSmallCalendar()}</div>
          </div>

          <div className="bo-right-panel">
            <div className="bo-selected-date-info">
              <h2>
                <FaRegCalendarCheck size={22} className="bo-date-icon" />
                {formatDateGR(selectedDate)}
              </h2>
            </div>

            {renderWeeklyCalendar()}

            <div className="bo-footer">
              <button className="bo-cta" onClick={handleConfirmBook} disabled={!canBook || saving}>
                {saving ? "Καταχώρηση..." : "Κλείσε το ραντεβού"}
              </button>

             
              {showConfirm && (
                <div
                  style={{
                    position: "fixed",
                    top: 0,
                    left: 0,
                    width: "100vw",
                    height: "100vh",
                    background: "rgba(0,0,0,0.25)",
                    zIndex: 1000,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div
                    style={{
                      background: "#fff",
                      borderRadius: 12,
                      padding: 32,
                      minWidth: 320,
                      boxShadow: "0 4px 24px rgba(0,0,0,0.18)",
                    }}
                  >
                    <h2 style={{ marginTop: 0 }}>Επιβεβαίωση Ραντεβού</h2>
                    <p>
                      Είστε σίγουροι ότι θέλετε να κλείσετε ραντεβού με τον/την{" "}
                      <b>{vetTitle}</b>
                      <br />
                      για την ημέρα <b>{formatDateGR(selectedDate)}</b> και ώρα <b>{selectedTime}</b>;
                    </p>
                    <div style={{ display: "flex", gap: 16, marginTop: 24, justifyContent: "flex-end" }}>
                      <button
                        onClick={handleConfirmNo}
                        style={{
                          padding: "8px 18px",
                          borderRadius: 8,
                          border: "1px solid #ccc",
                          background: "#f5f5f5",
                          cursor: "pointer",
                        }}
                      >
                        Άκυρο
                      </button>
                      <button
                        onClick={handleConfirmYes}
                        style={{
                          padding: "8px 18px",
                          borderRadius: 8,
                          border: "none",
                          background: "#1ec8bb",
                          color: "#fff",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Επιβεβαίωση
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="bo-hint">
                {!selectedService ? (
                  <span>Επίλεξε πρώτα υπηρεσία για να ενεργοποιηθούν τα διαθέσιμα ραντεβού.</span>
                ) : selectedTime ? (
                  <span>
                    Επιλεγμένη ώρα: <strong>{selectedTime}</strong> • {selectedDate.toLocaleDateString("el-GR")}
                  </span>
                ) : (
                  <span>Διαλέξτε ημέρα και ώρα (κλικ σε πράσινο κελί) για να συνεχίσετε.</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

     
      <GuestBookingForm
        open={showGuestForm}
        onClose={() => setShowGuestForm(false)}
        onSubmit={handleBookGuest}
        vetTitle={vetTitle}
        dateLabel={formatDateGR(selectedDate)}
        timeLabel={selectedTime || "—"}
        serviceLabel={serviceLabel || "—"}
        saving={saving}
      />
      <SuccessModal
        open={successOpen}
        title="Το αίτημα καταχωρήθηκε"
        message={successMsg}
        onClose={() => setSuccessOpen(false)}
      />

    </div>
  );
};

export default BookAppointment;
