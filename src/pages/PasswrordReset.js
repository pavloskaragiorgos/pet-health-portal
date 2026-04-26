import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { IoArrowBack } from "react-icons/io5"; 
import '../components/Login.css';

function isValidEmail(s) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
}

const PasswordReset = () => {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || '');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const canSubmit = email && isValidEmail(email);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    
    // Simulate API call
    console.log("Password reset requested for:", email);
    setSubmitted(true);
    setError('');
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
      <div className="Login-card" style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.1)', border: '1px solid #eee', position: 'relative' }}>
        
        {/* Arrow Button: Navigates to home but passes 'openLogin' state */}
        <Link 
            to="/" 
            state={{ openLogin: true }}
            style={{ 
                position: 'absolute', 
                top: '20px', 
                left: '20px', 
                color: '#555', 
                fontSize: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'color 0.2s',
                textDecoration: 'none'
            }}
            title="Επιστροφή στην είσοδο"
        >
            <IoArrowBack />
        </Link>

        {/* Added marginTop to create space between the arrow and the title */}
        <h2 className="Login-title" style={{ marginTop: '30px' }}>Ανάκτηση Κωδικού</h2>

        {!submitted ? (
          <form onSubmit={handleSubmit} className="Login-form">
            <p style={{ marginBottom: '20px', color: '#666', textAlign: 'left' }}>
              Εισάγετε το email σας και θα σας στείλουμε οδηγίες για την επαναφορά του κωδικού σας.
            </p>

            <div className="Login-field">
              <label className="Login-label">Email</label>
              <input
                className="Login-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="π.χ. user@email.com"
                type="email"
              />
            </div>

            {error && <div className="Login-error" style={{ marginBottom: '10px' }}>{error}</div>}

            <button 
              className="Login-btn" 
              type="submit" 
              disabled={!canSubmit}
              style={{ 
                opacity: canSubmit ? 1 : 0.5, 
                cursor: canSubmit ? 'pointer' : 'not-allowed'
              }}
            >
              Αποστολή
            </button>
          </form>
        ) : (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <h3 style={{ color: '#5eccc0', marginBottom: '15px', }}>Ας πρόσεχες φιλαράκο!</h3>
            <p style={{ color: '#666', marginBottom: '25px', textAlign: 'left' }}>
              Υπό άλλες συνθήκες θα ελέγχατε τα εισερχόμενά σας στο <strong>{email}</strong> για οδηγίες επαναφοράς.
            </p>
          
          </div>
        )}
      </div>
    </div>
  );
};

export default PasswordReset;