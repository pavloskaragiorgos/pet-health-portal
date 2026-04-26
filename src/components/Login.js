import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import "./Login.css";

const API_BASE = "http://localhost:3001";

function isValidEmail(s) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
}

export default function Login({ open, onClose, onRegisterClick, onSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false });
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);


  useEffect(() => {
    if (!open) return;
    setEmail("");
    setPassword("");
    setTouched({ email: false, password: false });
    setFormError("");
  }, [open]);

  const emailError = useMemo(() => {
    if (!touched.email) return "";
    if (!email.trim()) return "Συμπληρώστε το πεδίο.";
    if (!isValidEmail(email)) return "Μη έγκυρο email.";
    return "";
  }, [email, touched.email]);

  const passError = useMemo(() => {
    if (!touched.password) return "";
    if (!password.trim()) return "Συμπληρώστε το πεδίο.";
    return "";
  }, [password, touched.password]);

  const canSubmit =
    email.trim().length > 0 &&
    password.trim().length > 0 &&
    isValidEmail(email)
 

  async function onSubmit(e) {
    e.preventDefault();
    setFormError("");
    setTouched({ email: true, password: true });
    if (!canSubmit) return;

    try {
      const res = await fetch(`${API_BASE}/users`);
      const users = await res.json();

      // Find user by email
      const user = users.find(u => u.email === email.trim());

      if (!user) {
        // Email not found
        setFormError("Το email δεν υπάρχει στη βάση δεδομένων.");
        return;
      }

      if (user.password !== password) {
        // Password incorrect but email exists - keep email in field
        setFormError("Λάθος κωδικός. Δοκιμάστε ξανά.");
        return;
      }

      // Login successful
      localStorage.setItem("mypet_user", JSON.stringify(user));
      
      // Dispatch a custom event to notify other components that user has logged in
      window.dispatchEvent(new CustomEvent("userLoggedIn", { detail: user }));
      
      // Call onSuccess callback if provided
      if (onSuccess) {
        onSuccess(user);
        return;
      }
      
      onClose();
    } catch (err) {
      setFormError("Κάτι πήγε στραβά. Δοκιμάστε ξανά.");
    }
  }

  if (!open) return null;

  return (
    <div className="Login-overlay" onMouseDown={onClose}>
      <div className="Login-card" onMouseDown={(e) => e.stopPropagation()}>
        <button className="Login-close" onClick={onClose} aria-label="Κλείσιμο">
          ×
        </button>

        <h2 className="Login-title">Είσοδος</h2>

        <form onSubmit={onSubmit} className="Login-form" noValidate>
          <div className={"Login-field " + (emailError ? "hasError" : "")}>
            <label className="Login-label">Email</label>
            <input
              className="Login-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, email: true }))}
              placeholder="π.χ. user@email.com"
              type="email"
              autoComplete="email"
            />
            {emailError ? <div className="Login-error">{emailError}</div> : null}
          </div>

          {/* the red boarder in case of wrong input */}
          <div className={"Login-field " + (passError ? "hasError" : "")}>
            <label className="Login-label">Κωδικός</label>
            <div style={{ position: 'relative' }}>
              <input
                className="Login-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '5px',
                  display: 'flex',
                  alignItems: 'center',
                  color: '#666'
                }}
                aria-label={showPassword ? "Απόκρυψη κωδικού" : "Εμφάνιση κωδικού"}
              >
                {showPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                    <line x1="1" y1="1" x2="23" y2="23"></line>
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                )}
              </button>
            </div>
            {passError ? <div className="Login-error">{passError}</div> : null}
          </div>

          {formError ? <div className="Login-formError">{formError}</div> : null}

        {/* button ΕΙΣΟΔΟΣ */}
          <button className="Login-btn" type="submit" disabled={!canSubmit}>
            Είσοδος
          </button>

          <div className="Login-links">
            <div className="Login-small">
             <Link to="/password-reset" 
             className="Login-strong" 
             state={{ email: email }}
             onClick={onClose}>Ξεχάσατε τον κωδικό σας;</Link>
            </div>
            <div className="Login-small">
              Δεν έχετε λογαριασμό; 
              {onRegisterClick ? (
                <span className="Login-strong" onClick={onRegisterClick} style={{ cursor: "pointer" }}>Κάντε Εγγραφή!</span>
              ) : (
                <Link to="/register" className="Login-strong" onClick={onClose}>Κάντε Εγγραφή!</Link>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
