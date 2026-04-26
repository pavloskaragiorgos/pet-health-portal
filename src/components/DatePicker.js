import { useState, useEffect, useRef } from "react";
import "./DatePicker.css";

const DatePicker = ({ value, onChange, placeholder = "ΗΗ/ΜΜ/ΕΕΕΕ", error, positionTop = false , size, minDate, maxDate, onOutOfRange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const containerRef = useRef(null);

  const months = [
    "Ιανουάριος", "Φεβρουάριος", "Μάρτιος", "Απρίλιος",
    "Μάιος", "Ιούνιος", "Ιούλιος", "Αύγουστος",
    "Σεπτέμβριος", "Οκτώβριος", "Νοέμβριος", "Δεκέμβριος"
  ];

  const daysOfWeek = ["Κυ", "Δε", "Τρ", "Τε", "Πε", "Πα", "Σα"];

  useEffect(() => {
    // Sync input value with prop value
    if (value) {
      const [year, month, day] = value.split("-");
      if (year && month && day) {
        setInputValue(`${day}/${month}/${year}`);
        setCurrentMonth(parseInt(month) - 1);
        setCurrentYear(parseInt(year));
      }
    }
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getDaysInMonth = (month, year) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (month, year) => {
    return new Date(year, month, 1).getDay();
  };

  const handleInputChange = (e) => {
    let val = e.target.value;
    const prevValue = inputValue;
    const isDeleting = val.length < prevValue.length;

    // Remove non-numeric except /
    val = val.replace(/[^\d/]/g, "");

    // Handle backspace on slash
    if (isDeleting && val.endsWith("/")) {
      val = val.slice(0, -1);
    }

    // Auto-add slashes when typing
    if (!isDeleting) {
      if (val.length === 2 && !val.includes("/")) {
        val = val + "/";
      } else if (val.length === 5 && val.split("/").length === 2) {
        val = val + "/";
      }
    }

    // Limit length
    if (val.length > 10) {
      val = val.substring(0, 10);
    }

    setInputValue(val);

    // Parse complete date
    if (val.length === 10) {
      const [day, month, year] = val.split("/");
      if (day && month && year && year.length === 4) {
        const isoDate = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
        // If min/max provided, validate range before emitting
        if (minDate || maxDate) {
          const dObj = new Date(isoDate);
          let allowed = true;
          if (minDate) allowed = allowed && dObj >= new Date(minDate);
          if (maxDate) allowed = allowed && dObj <= new Date(maxDate);
          if (allowed) {
            onChange(isoDate);
            if (onOutOfRange) onOutOfRange("");
          } else {
            onChange("");
            if (onOutOfRange) onOutOfRange("out-of-range");
          }
        } else {
          onChange(isoDate);
        }
        setCurrentMonth(parseInt(month) - 1);
        setCurrentYear(parseInt(year));
      }
    } else {
      onChange("");
    }
  };

  const handleDayClick = (day) => {
    const month = String(currentMonth + 1).padStart(2, "0");
    const dayStr = String(day).padStart(2, "0");
    const isoDate = `${currentYear}-${month}-${dayStr}`;
    const displayDate = `${dayStr}/${month}/${currentYear}`;
    
    setInputValue(displayDate);
    onChange(isoDate);
    setIsOpen(false);
  };

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const prevYear = () => {
    setCurrentYear(currentYear - 1);
  };

  const nextYear = () => {
    setCurrentYear(currentYear + 1);
  };

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(currentMonth, currentYear);
    const firstDay = getFirstDayOfMonth(currentMonth, currentYear);
    const days = [];

    // Empty cells for days before first day of month
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="DatePicker-day empty"></div>);
    }

    // Get selected date for highlighting
    let selectedDay = null;
    if (value) {
      const [year, month, day] = value.split("-");
      if (parseInt(year) === currentYear && parseInt(month) - 1 === currentMonth) {
        selectedDay = parseInt(day);
      }
    }

    // Today's date for highlighting
    const today = new Date();
    const isCurrentMonth = today.getMonth() === currentMonth && today.getFullYear() === currentYear;
    const todayDate = today.getDate();

    // Day cells
    for (let day = 1; day <= daysInMonth; day++) {
      const isSelected = day === selectedDay;
      const isToday = isCurrentMonth && day === todayDate;
      // compute full date for the day
      const monthStr = String(currentMonth + 1).padStart(2, "0");
      const dayStr = String(day).padStart(2, "0");
      const iso = `${currentYear}-${monthStr}-${dayStr}`;
      let disabled = false;
      if (minDate && new Date(iso) < new Date(minDate)) disabled = true;
      if (maxDate && new Date(iso) > new Date(maxDate)) disabled = true;

      days.push(
        <div
          key={day}
          className={`DatePicker-day ${isSelected ? "selected" : ""} ${isToday ? "today" : ""} ${disabled ? "disabled" : ""}`}
          onClick={() => {
            if (disabled) {
              if (onOutOfRange) onOutOfRange("out-of-range");
            } else {
              handleDayClick(day);
            }
          }}
        >
          {day}
        </div>
      );
    }

    return days;
  };

  return (
    <div className={`DatePicker-container ${size === 'small' ? 'small' : ''}`} ref={containerRef}>
      <div className="DatePicker-input-wrapper">
        <input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          placeholder={placeholder}
          className={error ? "error" : ""}
          maxLength={10}
        />
        <button
          type="button"
          className="DatePicker-btn"
          onClick={() => setIsOpen(!isOpen)}
        >
          <i className="fa-solid fa-calendar"></i>
        </button>
      </div>

      {isOpen && (
        <div className="DatePicker-calendar" style={positionTop ? { top: 'auto', bottom: 'calc(100% + 8px)' } : {}}>
          <div className="DatePicker-header">
            <button type="button" onClick={prevYear} className="DatePicker-nav">
              <i className="fa-solid fa-angles-left"></i>
            </button>
            <button type="button" onClick={prevMonth} className="DatePicker-nav">
              <i className="fa-solid fa-chevron-left"></i>
            </button>
            
            <div className="DatePicker-month-year">
              <span>{months[currentMonth]}</span>
              <span>{currentYear}</span>
            </div>
            
            <button type="button" onClick={nextMonth} className="DatePicker-nav">
              <i className="fa-solid fa-chevron-right"></i>
            </button>
            <button type="button" onClick={nextYear} className="DatePicker-nav">
              <i className="fa-solid fa-angles-right"></i>
            </button>
          </div>

          <div className="DatePicker-weekdays">
            {daysOfWeek.map((day) => (
              <div key={day} className="DatePicker-weekday">
                {day}
              </div>
            ))}
          </div>

          <div className="DatePicker-days">
            {renderCalendar()}
          </div>
        </div>
      )}
    </div>
  );
};

export default DatePicker;
