import React, { useMemo, useState } from "react";
import "./GuestBookingForm.css";

const normalizeGRPhone = (raw) => {
  const s = String(raw || "").trim();
  const digits = s.replace(/[^\d+]/g, "");
  if (!digits) return "";
  if (digits.startsWith("+")) return digits;
  if (digits.startsWith("30")) return `+${digits}`;
  return `+30${digits}`;
};

const GuestBookingForm = ({
  open,
  onClose,
  onSubmit,
  vetTitle,
  dateLabel,
  timeLabel,
  serviceLabel,
  saving,
}) => {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState("");

  const phoneNorm = useMemo(() => normalizeGRPhone(phone), [phone]);

  if (!open) return null;

  const validate = () => {
    const name = fullName.trim();
    if (name.length < 3) return "Συμπληρώστε ονοματεπώνυμο.";
    if (name.split(/\s+/).length < 2) return "Συμπληρώστε και επίθετο στο ονοματεπώνυμο.";

    const p = phoneNorm.replace(/[^\d]/g, "");
    if (p.length < 12) return "Συμπληρώστε έγκυρο κινητό (10 ψηφία).";

    return "";
  };

  const handleSubmit = async () => {
    const v = validate();
    if (v) {
      setErr(v);
      return;
    }
    setErr("");
    onSubmit?.({
      ownerName: fullName.trim(),
      ownerPhone: phoneNorm,
    });
  };

  return (
    <div className="gb-overlay" role="dialog" aria-modal="true">
      <div className="gb-card">
        <h2 className="gb-title">Στοιχεία επισκέπτη</h2>
        <p className="gb-subtitle">
          Δεν είστε συνδεδεμένοι. Συμπληρώστε τα στοιχεία σας για να καταχωρηθεί το αίτημα ραντεβού.
        </p>

        <div className="gb-summary">
          <div><b>Κτηνίατρος:</b> {vetTitle || "—"}</div>
          <div><b>Ημερομηνία:</b> {dateLabel || "—"}</div>
          <div><b>Ώρα:</b> {timeLabel || "—"}</div>
          <div><b>Υπηρεσία:</b> {serviceLabel || "—"}</div>
        </div>

        <div className="gb-field">
          <label>Ονοματεπώνυμο</label>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoFocus
          />
        </div>

        <div className="gb-field">
          <label>Κινητό</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            inputMode="tel"
          />
        </div>

        {err ? <div className="gb-error">{err}</div> : null}

        <div className="gb-actions">
          <button className="gb-cancel" type="button" onClick={onClose} disabled={saving}>
            Άκυρο
          </button>
          <button className="gb-submit" type="button" onClick={handleSubmit} disabled={saving}>
            {saving ? "Καταχώρηση..." : "Υποβολή αιτήματος"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default GuestBookingForm;
