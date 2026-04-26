import "./Owners.css";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import Breadcrumbs from "../components/Breadcrumps";
import Login from "../components/Login";

const Owners = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  const [pendingDestination, setPendingDestination] = useState(null);

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("mypet_user"));
    setUser(storedUser);
    setLoading(false);

    // Listen for user login event
    const handleUserLoggedIn = (event) => {
      setUser(event.detail);
    };

    window.addEventListener("userLoggedIn", handleUserLoggedIn);
    return () => window.removeEventListener("userLoggedIn", handleUserLoggedIn);
  }, []);

  // When user logs in and modal closes, handle navigation
  useEffect(() => {
    if (!showLogin && user && pendingDestination) {
      if (user.role === "owner") {
        // User logged in with correct role, navigate to pending destination
        navigate(pendingDestination);
        setPendingDestination(null);
      } else if (user.role === "vet") {
        // User logged in with wrong role (vet instead of owner), navigate to vet page
        navigate("/vets");
        setPendingDestination(null);
      }
    }
  }, [showLogin, user, pendingDestination, navigate]);

  const handleCardClick = (destinationPath) => {
    if (loading) return;

    // If not logged in, show login modal
    if (!user) {
      setPendingDestination(destinationPath);
      sessionStorage.setItem("redirectAfterLogin", destinationPath);
      setShowLogin(true);
      return;
    }

    // If logged in as vet, do nothing (disabled)
    if (user.role === "vet") {
      return;
    }

    // If logged in as owner, navigate to the destination
    if (user.role === "owner") {
      navigate(destinationPath);
    }
  };

  const handleLoginClose = () => {
    setShowLogin(false);
    sessionStorage.removeItem("redirectAfterLogin");
    setPendingDestination(null);
  };

  const isVetUser = user && user.role === "vet";

  return (
    <div className="Page">
      <Breadcrumbs />
      <h1 style={{ textAlign: "left" }}>Ιδιοκτήτες</h1>

      <Login 
        open={showLogin} 
        onClose={handleLoginClose}
        onRegisterClick={() => setShowLogin(false)}
        onSuccess={(loginUser) => {
          // Update user state with the newly logged-in user
          setUser(loginUser);
          // Close modal - the useEffect above will handle navigation
          setShowLogin(false);
        }}
      />

      <div className="Owners-cards">
        <div 
          className={`Owners-card ${isVetUser ? "disabled" : ""}`}
          onClick={() => handleCardClick("/health-booklet")}
          style={{ cursor: isVetUser ? "not-allowed" : "pointer" }}
        >
          <h3>Βιβλιάριο Υγείας Κατοικιδίου</h3>
          <p>Ενημερωθείτε για το πλήρες ιστορικό υγείας του κατοικιδίου σας.</p>
        </div>

        <div 
          className={`Owners-card ${isVetUser ? "disabled" : ""}`}
          onClick={() => handleCardClick("/pet-declarations")}
          style={{ cursor: isVetUser ? "not-allowed" : "pointer" }}
        >
          <h3>Δήλωση Απώλειας/Εύρεσης Κατοικιδίου</h3>
          <p>Δηλώστε απώλεια ή εύρεση του κατοικιδίου σας και παρακολουθήστε την πορεία της δήλωσης ή δείτε προηγούμενες δηλώσεις.</p>
        </div>

        <div 
          className={`Owners-card ${isVetUser ? "disabled" : ""}`}
          onClick={() => handleCardClick("/select-vet")}
          style={{ cursor: isVetUser ? "not-allowed" : "pointer" }}
        >
          <h3>Ραντεβού με Κτηνίατρο</h3>
          <p>Κλείστε ραντεβού με κτηνίατρο και δείτε το ιστορικό επισκέψεων.</p>
        </div>
      </div>
    </div>
  );
};

export default Owners;
