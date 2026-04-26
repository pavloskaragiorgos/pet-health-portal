import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import "./Footer.css";
import Login from "./Login";

const Footer = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState(null);

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("mypet_user"));
    setUser(storedUser);

    // Listen for user login event
    const handleUserLoggedIn = (event) => {
      setUser(event.detail);
    };

    window.addEventListener("userLoggedIn", handleUserLoggedIn);
    return () => window.removeEventListener("userLoggedIn", handleUserLoggedIn);
  }, []);

  // Handle navigation after login
  useEffect(() => {
    if (!loginOpen && user && pendingNavigation && (user.role === "owner" || user.role === "vet")) {
      navigate(pendingNavigation);
      setPendingNavigation(null);
    }
  }, [loginOpen, user, pendingNavigation, navigate]);

  const handleOwnerLinkClick = (e, route) => {
    e.preventDefault();
    
    // If not logged in, show login
    if (!user) {
      setPendingNavigation(route);
      setLoginOpen(true);
      return;
    }

    // If logged in as vet, do nothing (disabled)
    if (user.role === "vet") {
      return;
    }

    // If logged in as owner, navigate
    if (user.role === "owner") {
      navigate(route);
    }
  };

  const handleVetLinkClick = (e, route) => {
    e.preventDefault();
    
    // If not logged in, show login
    if (!user) {
      setPendingNavigation(route);
      setLoginOpen(true);
      return;
    }

    // If logged in as owner, do nothing (disabled)
    if (user.role === "owner") {
      return;
    }

    // If logged in as vet, navigate
    if (user.role === "vet") {
      navigate(route);
    }
  };

  const handleVetRegisterClick = (e) => {
    e.preventDefault();
    // Register is always accessible without login requirement
    if (user && user.role === "owner") {
      // If owner is logged in, still don't allow (disabled)
      return;
    }
    navigate("/register?type=vet");
  };

  return (
    <>
      <footer className="Footer-wrapper">
      <div className="Footer-container">
      <div className="Footer-grid">
        
        <div className="Footer-col Footer-brand">
            <Link to="/" className="Footer-logo">MyPet</Link>

            <div className="Footer-socials">
                <a href="#" className="Footer-social" aria-label="X">
                <i className="fa-brands fa-x-twitter"></i>
                </a>
                <a href="#" className="Footer-social" aria-label="Instagram">
                <i className="fa-brands fa-instagram"></i>
                </a>
                <a href="#" className="Footer-social" aria-label="YouTube">
                <i className="fa-brands fa-youtube"></i>
                </a>
                <a href="#" className="Footer-social" aria-label="Facebook">
                <i className="fa-brands fa-facebook-f"></i>
                </a>
                <a href="#" className="Footer-social" aria-label="LinkedIn">
                <i className="fa-brands fa-linkedin-in"></i>
                </a>
            </div>
        </div>


      
        <div className="Footer-col">
          <Link to="/owners" className="Footer-title">Ιδιοκτήτες</Link>
          <ul className="Footer-list">
            <li>
              <a 
                href="#" 
                onClick={(e) => handleOwnerLinkClick(e, "/health-booklet")}
                className="Footer-link"
                style={{ opacity: user && user.role === "vet" ? 0.5 : 1, cursor: user && user.role === "vet" ? "not-allowed" : "pointer" }}
              >
                Βιβλιάριο Υγείας Κατοικιδίου
              </a>
            </li>
            <li>
              <a 
                href="#" 
                onClick={(e) => handleOwnerLinkClick(e, "/pet-declarations")}
                className="Footer-link"
                style={{ opacity: user && user.role === "vet" ? 0.5 : 1, cursor: user && user.role === "vet" ? "not-allowed" : "pointer" }}
              >
                Δήλωση Απώλειας/Εύρεσης Κατοικιδίου
              </a>
            </li>
            <li>
              <a 
                href="#" 
                onClick={(e) => handleOwnerLinkClick(e, "/select-vet")}
                className="Footer-link"
                style={{ opacity: user && user.role === "vet" ? 0.5 : 1, cursor: user && user.role === "vet" ? "not-allowed" : "pointer" }}
              >
                Ραντεβού Με Κτηνίατρο
              </a>
            </li>
          </ul>
        </div>

    
        <div className="Footer-col">
          <Link to="/vets" className="Footer-title">Κτηνίατροι</Link>
          <ul className="Footer-list">
            {!user || user.role !== "vet" ? (
              <li>
                <a 
                  href="#" 
                  onClick={(e) => handleVetRegisterClick(e)}
                  className="Footer-link"
                  style={{ opacity: user && user.role === "owner" ? 0.5 : 1, cursor: user && user.role === "owner" ? "not-allowed" : "pointer" }}
                >
                  Εγγραφή
                </a>
              </li>
            ) : null}
            <li>
              <a 
                href="#" 
                onClick={(e) => handleVetLinkClick(e, "/pet-record")}
                className="Footer-link"
                style={{ opacity: user && user.role === "owner" ? 0.5 : 1, cursor: user && user.role === "owner" ? "not-allowed" : "pointer" }}
              >
                Καταγραφή Στοιχείων Κατοικιδίου
              </a>
            </li>
            <li>
              <a 
                href="#" 
                onClick={(e) => handleVetLinkClick(e, "/health-booklet-vet")}
                className="Footer-link"
                style={{ opacity: user && user.role === "owner" ? 0.5 : 1, cursor: user && user.role === "owner" ? "not-allowed" : "pointer" }}
              >
                Βιβλιάριο Υγείας Κατοικιδίου
              </a>
            </li>
            <li>
              <a 
                href="#" 
                onClick={(e) => handleVetLinkClick(e, "/vet-appointments")}
                className="Footer-link"
                style={{ opacity: user && user.role === "owner" ? 0.5 : 1, cursor: user && user.role === "owner" ? "not-allowed" : "pointer" }}
              >
                Τα Ραντεβού
              </a>
            </li>
            <li>
              <a 
                href="#" 
                onClick={(e) => handleVetLinkClick(e, "/reviews")}
                className="Footer-link"
                style={{ opacity: user && user.role === "owner" ? 0.5 : 1, cursor: user && user.role === "owner" ? "not-allowed" : "pointer" }}
              >
                Οι Αξιολογήσεις Μου
              </a>
            </li>
          </ul>
        </div>

      
        <div className="Footer-col">
          <Link to="/lost-pets" className="Footer-title">Πλατφόρμα Χαμένων Κατοικιδίων</Link>
        </div>

      
        <div className="Footer-col">
          <Link to="/contact" className="Footer-title">Επικοινωνία</Link>
          <ul className="Footer-list">
            <li>
              <a
                className="Footer-link"
                href="https://www.google.com/maps/dir/?api=1&destination=Εθνικό και Καποδιστριακό Πανεπιστήμιο Αθηνών Τμήμα Πληροφορικής και Τηλεπικοινωνιών Πανεπιστημιούπολη, Ιλίσια Αθήνα, 16122"
                target="_blank"
                rel="noreferrer"
              >
                Εθνικό και Καποδιστριακό Πανεπιστήμιο Αθηνών<br />Τμήμα Πληροφορικής και Τηλεπικοινωνιών<br />Πανεπιστημιούπολη, Ιλίσια<br />Αθήνα, 16122
              </a>
            </li>
            <li>
              <a className="Footer-link" href="mailto:info@mypet.gr">
                Email: info@mypet.gr
              </a>
            </li>
            <li>
              <a className="Footer-link" href="tel:+302101234567">
                Tel: 2101234567
              </a>
            </li>
          </ul>
        </div>
      </div>
      </div>
    </footer>
    <Login 
      open={loginOpen} 
      onClose={() => setLoginOpen(false)}
      onSuccess={(loginUser) => {
        setUser(loginUser);
        setLoginOpen(false);
        // Check if the pending navigation matches the user's role
        if (pendingNavigation) {
          const isOwnerRoute = pendingNavigation.includes('owner') || pendingNavigation.includes('health') || pendingNavigation.includes('pet-declaration') || pendingNavigation.includes('pet-record');
          const isVetRoute = pendingNavigation.includes('vet') || pendingNavigation.includes('appointment') || pendingNavigation.includes('review');
          
          if (isVetRoute && loginUser.role === "owner") {
            // Owner logged in but trying to access vet page
            navigate("/owners");
            setPendingNavigation(null);
          } else if (isOwnerRoute && loginUser.role === "vet") {
            // Vet logged in but trying to access owner page
            navigate("/vets");
            setPendingNavigation(null);
          }
        }
      }}
    />
    </>
  );
};

export default Footer;
