import {NavLink, Link, useNavigate,useLocation} from "react-router-dom";
import React, { useState, useRef, useEffect } from "react";
import "./Navbar.css";
import Login from "./Login";
import NotificationBell from "./NotificationBell";
import AlertModal from "./AlertModal";
import { toGreekUpperNoTonos } from "../utils";

//helpers
const navLinkClass = ({ isActive }) =>
  isActive ? "NavBar-link active" : "NavBar-link";


const NavItem = ({ to, end = false, children, forceActive }) => (
  <NavLink 
    to={to} 
    end={end} 
    className={({ isActive }) =>
      isActive || forceActive ? "NavBar-link active" : "NavBar-link"
    }
  >
    {children}
  </NavLink>
);


const Navbar = () => {
  const [loginOpen, setLoginOpen] = useState(false);
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("mypet_user")));
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);
  const userMenuRef = useRef(null);
  const searchRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  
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

  // Define all searchable pages (main pages only from menus, GroupCards, and Footer)
  const searchablePages = [
    // Public pages (from navbar and footer)
    { path: "/", title: "Αρχική", requiresAuth: false, allowedRoles: ["owner", "vet", "guest"] },
    { path: "/owners", title: "Ιδιοκτήτες", requiresAuth: false, allowedRoles: ["owner", "vet", "guest"] },
    { path: "/vets", title: "Κτηνίατροι", requiresAuth: false, allowedRoles: ["owner", "vet", "guest"] },
    { path: "/contact", title: "Επικοινωνία", requiresAuth: false, allowedRoles: ["owner", "vet", "guest"] },
    { path: "/lost-pets", title: "Πλατφόρμα Χαμένων Κατοικιδίων", requiresAuth: false, allowedRoles: ["owner", "vet", "guest"] },
    
    // Owner-specific pages (from owner menu, GroupCards, and footer)
    { path: "/health-booklet", title: "Βιβλιάριο Υγείας Κατοικιδίου", requiresAuth: true, allowedRoles: ["owner"] },
    { path: "/pet-declarations", title: "Δήλωση Απώλειας/Εύρεσης", requiresAuth: true, allowedRoles: ["owner"] },
    { path: "/select-vet", title: "Ραντεβού Με Κτηνίατρο", requiresAuth: true, allowedRoles: ["owner"] },
    
    // Vet-specific pages (from vet menu, GroupCards, and footer)
    { path: "/pet-record", title: "Καταγραφή Στοιχείων Κατοικιδίου", requiresAuth: true, allowedRoles: ["vet"] },
    { path: "/health-booklet-vet", title: "Βιβλιάριο Υγείας Κατοικιδίου", requiresAuth: true, allowedRoles: ["vet"] },
    { path: "/vet-appointments", title: "Τα Ραντεβού Μου", requiresAuth: true, allowedRoles: ["vet"] },
    { path: "/reviews", title: "Οι Αξιολογήσεις Μου", requiresAuth: true, allowedRoles: ["vet"] },
  ];

  // Filter searchable pages based on query and user role
  const getFilteredSuggestions = () => {
    if (!searchQuery.trim()) return [];

    const query = searchQuery.toLowerCase();
    const userRole = user ? user.role : "guest";

    return searchablePages
      .filter(page => {
        // Check if page title matches the search query
        const titleMatch = page.title.toLowerCase().includes(query);
        
        // Check if user role is allowed for this page
        const roleAllowed = page.allowedRoles.includes(userRole);
        
        return titleMatch && roleAllowed;
      })
      .slice(0, 8); // Limit to 8 suggestions
  };

  // Handle navigation with authentication and role checks
  const handleSearchNavigation = (page) => {
    setSearchQuery("");
    setShowSuggestions(false);
    setSelectedSuggestionIndex(-1);

    // Check if user is logged in
    if (page.requiresAuth && !user) {
      // User needs to login
      setPendingNavigation(page.path);
      setLoginOpen(true);
      return;
    }

    // Check role access
    if (user && !page.allowedRoles.includes(user.role)) {
      // User doesn't have access to this page
      showAlert(`Δεν έχετε πρόσβαση σε αυτή τη σελίδα. Η σελίδα είναι διαθέσιμη μόνο για: ${page.allowedRoles.join(", ")}`, "warning");
      return;
    }

    // Navigate to the page
    navigate(page.path);
  };

  const isOwnerTabActive = [
    "/health-booklet",
    "/pet-declarations",
    "/select-vet",
    "/book-appointment",
    "/owner-appointments",
    "/owners"
  ].some(path => location.pathname.startsWith(path)) && !location.pathname.startsWith("/health-booklet-vet");

  const isVetTabActive = [
    "/pet-record",
    "/health-booklet-vet",
    "/vet-appointments",
    "/reviews",
    "/vets"
  ].some(path => location.pathname.startsWith(path));

  // Sync user state from localStorage on mount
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

  // Listen for storage changes to update user profile
  useEffect(() => {
    const handleStorageChange = () => {
      setUser(JSON.parse(localStorage.getItem("mypet_user")));
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  // Handle navigation after login
  useEffect(() => {
    if (!loginOpen && user && pendingNavigation && (user.role === "owner" || user.role === "vet")) {
      navigate(pendingNavigation);
      setPendingNavigation(null);
    }
  }, [loginOpen, user, pendingNavigation, navigate]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle keyboard navigation for search suggestions
  const handleSearchKeyDown = (e) => {
    const suggestions = getFilteredSuggestions();
    
    if (!showSuggestions || suggestions.length === 0) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedSuggestionIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : prev
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedSuggestionIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case "Enter":
        e.preventDefault();
        if (selectedSuggestionIndex >= 0 && selectedSuggestionIndex < suggestions.length) {
          handleSearchNavigation(suggestions[selectedSuggestionIndex]);
        }
        break;
      case "Escape":
        setShowSuggestions(false);
        setSelectedSuggestionIndex(-1);
        break;
      default:
        break;
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("mypet_user");
    setUser(null);
    setShowUserMenu(false);
    window.location.href = "/";
  };

  const handleOwnerMenuClick = (route) => {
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

  const handleVetRegisterClick = () => {
    // If logged in as owner, do nothing (disabled)
    if (user && user.role === "owner") {
      return;
    }
    // Register is always accessible without login requirement for others
    navigate("/register?type=vet");
  };

  return (
    <div className="NavBar-wrapper">
    <nav className="NavBar-container">
      <NavLink to="/" className="NavBar-title">MyPet</NavLink>

      <div className="NavBar-links">
        <NavItem to="/" end>Αρχική</NavItem>
        <div className="NavBar-dropdown">
            <NavItem to="/owners" forceActive={isOwnerTabActive}>Ιδιοκτήτες</NavItem>
            <div className="NavBar-menu">
              <button 
                className="NavBar-menuItem" 
                onClick={() => handleOwnerMenuClick("/health-booklet")}
                style={{ opacity: user && user.role === "vet" ? 0.5 : 1, cursor: user && user.role === "vet" ? "not-allowed" : "pointer" }}
              >
                Βιβλιάριο Υγείας Κατοικιδίου
              </button>
              <button 
                className="NavBar-menuItem" 
                onClick={() => handleOwnerMenuClick("/pet-declarations")}
                style={{ opacity: user && user.role === "vet" ? 0.5 : 1, cursor: user && user.role === "vet" ? "not-allowed" : "pointer" }}
              >
                Δήλωση Απώλειας/Εύρεσης Κατοικιδίου
              </button>
              <button 
                className="NavBar-menuItem"
                onClick={() => handleOwnerMenuClick("/select-vet")}
                style={{ opacity: user && user.role === "vet" ? 0.5 : 1, cursor: user && user.role === "vet" ? "not-allowed" : "pointer" }}
              >
                Ραντεβού Με Κτηνίατρο
              </button>
            </div>
        </div>
        <div className="NavBar-dropdown">
          <NavItem to="/vets" forceActive={isVetTabActive}>Κτηνίατροι</NavItem>
            <div className="NavBar-menu">
              {!user || user.role !== "vet" ? (
                <button 
                  className="NavBar-menuItem" 
                  onClick={() => handleVetRegisterClick()}
                  style={{ opacity: user && user.role === "owner" ? 0.5 : 1, cursor: user && user.role === "owner" ? "not-allowed" : "pointer" }}
                >
                  Εγγραφή
                </button>
              ) : null}
              <button 
                className="NavBar-menuItem" 
                onClick={() => handleVetMenuClick("/pet-record")}
                style={{ opacity: user && user.role === "owner" ? 0.5 : 1, cursor: user && user.role === "owner" ? "not-allowed" : "pointer" }}
              >
                Καταγραφή Στοιχείων Κατοικιδίου
              </button>
              <button 
                className="NavBar-menuItem" 
                onClick={() => handleVetMenuClick("/health-booklet-vet")}
                style={{ opacity: user && user.role === "owner" ? 0.5 : 1, cursor: user && user.role === "owner" ? "not-allowed" : "pointer" }}
              >
                Βιβλιάριο Υγείας Κατοικιδίου
              </button>
              <button 
                className="NavBar-menuItem" 
                onClick={() => handleVetMenuClick("/vet-appointments")}
                style={{ opacity: user && user.role === "owner" ? 0.5 : 1, cursor: user && user.role === "owner" ? "not-allowed" : "pointer" }}
              >
                Τα Ραντεβού Μου
              </button>
              <button 
                className="NavBar-menuItem" 
                onClick={() => handleVetMenuClick("/reviews")}
                style={{ opacity: user && user.role === "owner" ? 0.5 : 1, cursor: user && user.role === "owner" ? "not-allowed" : "pointer" }}
              >
                Οι Αξιολογήσεις Μου
              </button>
            </div>
        </div>
        <NavItem to="/contact">Επικοινωνία</NavItem>
      </div>

      <div className="NavBar-actions">
        <div className="NavBar-search-wrapper" ref={searchRef}>
          <input
            className="NavBar-search"
            type="text"
            placeholder="Αναζήτηση"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowSuggestions(true);
              setSelectedSuggestionIndex(-1);
            }}
            onFocus={() => {
              if (searchQuery.trim()) {
                setShowSuggestions(true);
              }
            }}
            onKeyDown={handleSearchKeyDown}
          />
          <i className="fa-solid fa-magnifying-glass NavBar-search-icon"></i>
          
          {showSuggestions && searchQuery.trim() && (
            <div className="NavBar-search-suggestions">
              {getFilteredSuggestions().length > 0 ? (
                getFilteredSuggestions().map((page, index) => (
                  <div
                    key={page.path}
                    className={`NavBar-search-suggestion-item ${
                      index === selectedSuggestionIndex ? "selected" : ""
                    }`}
                    onClick={() => handleSearchNavigation(page)}
                    onMouseEnter={() => setSelectedSuggestionIndex(index)}
                  >
                    <i className="fa-solid fa-file-lines"></i>
                    <div className="NavBar-search-suggestion-content">
                      <div className="NavBar-search-suggestion-title">{page.title}</div>
                      {page.requiresAuth && (
                        <div className="NavBar-search-suggestion-badge">
                          <i className="fa-solid fa-lock"></i>
                          Απαιτείται σύνδεση
                        </div>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="NavBar-search-no-results">
                  <i className="fa-solid fa-search"></i>
                  Δεν βρέθηκαν αποτελέσματα
                </div>
              )}
            </div>
          )}
        </div>

        {user ? (
          <div className="NavBar-user-section" ref={userMenuRef}>
            <button 
              className="NavBar-user-profile"
              onClick={() => setShowUserMenu(!showUserMenu)}
            >
              <span className="NavBar-user-initials">{user.firstName.charAt(0)}.</span>
              <span className="NavBar-user-name">{toGreekUpperNoTonos(user.lastName)}</span>
            </button>
              <NotificationBell onOpen={() => setShowUserMenu(false)} />
            {showUserMenu && (
              <div className="NavBar-user-menu">
                <Link 
                  to="/my-profile"
                  className="NavBar-user-menu-item edit-profile"
                  onClick={() => setShowUserMenu(false)}
                >
                  <i className="fa-solid fa-user"></i>
                  Το προφίλ μου
                </Link>
                
                <div className="NavBar-user-menu-divider"></div>
                <button 
                  className="NavBar-user-menu-item logout"
                  onClick={handleLogout}
                >
                  <i className="fa-solid fa-sign-out-alt"></i>
                  Αποσύνδεση
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <button className="NavBar-signin" onClick={() => setLoginOpen(true)}>
              Είσοδος
            </button>
            <Link to="/register" className="NavBar-register">Εγγραφή</Link>
          </>
        )}
      </div>
      <Login 
        open={loginOpen} 
        onClose={() => setLoginOpen(false)}
        onSuccess={(loginUser) => {
          setUser(loginUser);
          setLoginOpen(false);
          // Check if the pending navigation matches the user's role
          if (pendingNavigation) {
            // Owner-specific routes
            const isOwnerRoute = pendingNavigation === '/health-booklet' || pendingNavigation === '/pet-declarations';
            // Vet-specific routes
            const isVetRoute = pendingNavigation === '/pet-record' || pendingNavigation === '/health-booklet-vet' || pendingNavigation === '/vet-appointments' || pendingNavigation === '/reviews';
            
            if (isVetRoute && loginUser.role === "owner") {
              // Owner logged in but trying to access vet page
              navigate("/owners");
              setPendingNavigation(null);
            } else if (isOwnerRoute && loginUser.role === "vet") {
              // Vet logged in but trying to access owner page
              navigate("/vets");
              setPendingNavigation(null);
            } else if (isOwnerRoute && loginUser.role === "owner") {
              // Owner logged in and route is for owner
              navigate(pendingNavigation);
              setPendingNavigation(null);
            } else if (isVetRoute && loginUser.role === "vet") {
              // Vet logged in and route is for vet
              navigate(pendingNavigation);
              setPendingNavigation(null);
            }
          } else {
            // No pending navigation, navigate based on role
            if (loginUser.role === "vet") {
              navigate("/vets");
            } else if (loginUser.role === "owner") {
              navigate("/owners");
            }
          }
        }}
      />
    </nav>
    <AlertModal 
      open={alertOpen} 
      message={alertMessage} 
      type={alertType}
      onClose={() => setAlertOpen(false)}
    />
    </div>
  );
};

export default Navbar;
