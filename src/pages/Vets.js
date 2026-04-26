import "./Vets.css";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { IoIosArrowDown } from "react-icons/io";
import Login from "../components/Login";
import Breadcrumbs from "../components/Breadcrumps";
const Vets = () => {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("mypet_user")));
  const [loginOpen, setLoginOpen] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("mypet_user"));
    if (storedUser) {
      setUser(storedUser);
    }

    // Listen for user login event
    const handleUserLoggedIn = (event) => {
      setUser(event.detail);
    };

    window.addEventListener("userLoggedIn", handleUserLoggedIn);
    return () => window.removeEventListener("userLoggedIn", handleUserLoggedIn);
  }, []);

  // Handle navigation after login
  useEffect(() => {
    if (!loginOpen && user && pendingNavigation) {
      if (user.role === "vet") {
        // User logged in with correct role, navigate to pending navigation
        navigate(pendingNavigation);
        setPendingNavigation(null);
      } else if (user.role === "owner") {
        // User logged in with wrong role (owner instead of vet), navigate to owners page
        navigate("/owners");
        setPendingNavigation(null);
      }
    }
  }, [loginOpen, user, pendingNavigation, navigate]);

  const handleVetMenuClick = (route) => {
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

  const handleCardClickSignUp = () => {
    // If logged in as owner, do nothing (disabled)
    if (user && user.role === "owner") {
      return;
    }
    // Register is always accessible without login requirement for others
    navigate("/register?type=vet");
  };

  const handlePetRecordClick = () => {
    handleVetMenuClick("/pet-record");
  };

  const handlePetHealthBookletClick = () => {
    handleVetMenuClick("/health-booklet-vet");
  };

  const handleCardClick = () => {
    handleVetMenuClick("/vet-appointments");
  };

  const handleReviewsCardClick = () => {
    handleVetMenuClick("/reviews");
  };

  return (
    <div className="Page">
      <Breadcrumbs />
      <h1 style={{ textAlign: "left" }}>Κτηνίατροι</h1>

      <div className="Vets-cards">
        {!user || user.role !== "vet" ? (
          <div 
            className="Vets-card" 
            onClick={handleCardClickSignUp}
            style={{ opacity: user && user.role === "owner" ? 0.5 : 1, cursor: user && user.role === "owner" ? "not-allowed" : "pointer" }}
          >
         <h3>Εγγραφή</h3>
            <p>
              Φτιάξτε το προφίλ σας για να έχετε πρόσβαση σε όλες τις υπηρεσίες.
              Θα χρειαστείτε:
            </p>
            <ul>
              <li>ΑΦΜ</li>
              <li>Ονοματεπώνυμο</li>
              <li>Κινητό</li>
              <li>email</li>
              <li>Φύλο</li>
              <li>Επίπεδο Σπουδών (Προπτυχιακές/Μεταπτυχιακό/Ειδικότητα/Διδακτορικό)</li>
              <li>Άδεια Κτηνιατρείου</li>
              <li>Διεύθυνση Ιατρείου</li>
            </ul>
          </div>
        ) : null}

        <div 
          className="Vets-card" 
          onClick={handlePetRecordClick}
          style={{ opacity: user && user.role === "owner" ? 0.5 : 1, cursor: user && user.role === "owner" ? "not-allowed" : "pointer" }}
        >
          <h3>Καταγραφή Στοιχείων Κατοικιδίου</h3>
          <ul>
            <li>
              <strong>Καταγραφή-Επεξεργασία ταυτότητας κατοικιδίου</strong>{" "}
              (microchip, όνομα, ηλικία)
            </li>
            <li>
              <strong>Καταγραφή-Επεξεργασία συμβάντων ζωής κατοικιδίου</strong>{" "}
              (απώλεια/εύρεση, μεταβίβαση, υιοθεσία, αναδοχή)
            </li>
          </ul>
        </div>

        <div 
          className="Vets-card" 
          onClick={handlePetHealthBookletClick}
          style={{ opacity: user && user.role === "owner" ? 0.5 : 1, cursor: user && user.role === "owner" ? "not-allowed" : "pointer" }}
        >
          <h3>Βιβλιάριο Υγείας</h3>
          <p>
            Καταγράψτε ιατρικές πράξεις (εμβολιασμοί, στείρωση, χειρουργεία,
            θεραπείες, γέννα).
          </p>
          <p>Δείτε το ιστορικό επισκέψεων.</p>
        </div>

        <div 
          className="Vets-card" 
          onClick={handleCardClick}
          style={{ opacity: user && user.role === "owner" ? 0.5 : 1, cursor: user && user.role === "owner" ? "not-allowed" : "pointer" }}
        >
          <h3>Τα Ραντεβού μου</h3>
          <p>
            Παρακολουθήστε τα ραντεβού σας και δημιουργήστε διαθεσιμότητα για νέα.
          </p>
        </div>

        <div 
          className="Vets-card" 
          onClick={handleReviewsCardClick}
          style={{ opacity: user && user.role === "owner" ? 0.5 : 1, cursor: user && user.role === "owner" ? "not-allowed" : "pointer" }}
        >
          <h3>Αξιολογήσεις</h3>
          <p>Δείτε τις αξιολογήσεις σας.</p>
        </div>
      </div>
      <Login 
        open={loginOpen} 
        onClose={() => setLoginOpen(false)} 
        onSuccess={(loginUser) => {
          setUser(loginUser);
          setLoginOpen(false);
        }}
      />
    </div>
  );
};

export default Vets;