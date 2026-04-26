import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./VetMenu.css";
import { useLocation } from "react-router-dom";

const VetMenu = () => {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("mypet_user")));
  const navigate = useNavigate();
  const location = useLocation()
  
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

  // Listen for storage changes to update user status
  useEffect(() => {
    const handleStorageChange = () => {
      setUser(JSON.parse(localStorage.getItem("mypet_user")));
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  // Debug logging
  useEffect(() => {
    console.log("VetMenu - Current user:", user);
    console.log("VetMenu - User role:", user?.role);
  }, [user]);

  // Only show menu if user is a vet and on allowed pages
  const vetAllowedPaths = [
    "/",
    "/pet-record",
    "/health-booklet-vet",
    "/vet-appointments",
    "/reviews",
    "/notifications",
    "/vets-appointments-gathered"
  ];
  const isVetAllowed = vetAllowedPaths.some((p) => location.pathname === p || location.pathname.startsWith(p + "/"));
  if (!user || user.role !== "vet" || !isVetAllowed) {
    return null;
  }

  const menuItems = [
    { label: "Καταγραφή Στοιχείων Κατοικιδίου", id: "pet-records", path: "/pet-record" },
    { label: "Βιβλιάριο Υγείας", id: "health-record", path: "/health-booklet-vet" },
    { label: "Τα Ραντεβού μου", id: "appointments", path: "/vet-appointments" },
    { label: "Οι Αξιολογήσεις μου", id: "reviews", path: "/reviews" },
  ];

  const handleMenuClick = (path) => {
    navigate(path);
  };

  return (
    <div className="VetMenu-container">
      <div className="VetMenu-wrapper">
        {menuItems.map((item) => {
          const isSelected = location.pathname === item.path ||location.pathname.startsWith(item.path + "/");
          return (
            <button
              key={item.id}
              className={`VetMenu-item${isSelected ? " VetMenu-item-selected" : ""}`}
              onClick={() => handleMenuClick(item.path)}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default VetMenu;
