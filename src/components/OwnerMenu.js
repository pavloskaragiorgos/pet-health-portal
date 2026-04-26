import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./OwnerMenu.css";
import { useLocation } from "react-router-dom";

const OwnerMenu = () => {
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
    console.log("ownerMenu - Current user:", user);
    console.log("ownerMenu - User role:", user?.role);
  }, [user]);

  // Only show menu if user is a Owner and on allowed pages
  const ownerAllowedPaths = [
    "/",
    "/health-booklet",
    "/pet-declarations",
    "/select-vet",
    "/book-appointment",
    "/owner-appointments",
    "/notifications"
  ];
  const isOwnerAllowed = ownerAllowedPaths.some((p) => location.pathname === p || location.pathname.startsWith(p + "/"))
    || location.pathname.startsWith("/book-appointment");
  if (!user || user.role !== "owner" || !isOwnerAllowed) {
    return null;
  }

  const menuItems = [
   
    { label: "Βιβλιάριο Υγείας Κατοικιδίου", id: "health-booklet", path: "/health-booklet" },
    { label: "Δήλωση Απώλειας/Εύρεσης Κατοικιδίου", id: "pet-declarations", path: "/pet-declarations" },
    { label: "Ραντεβού με Κτηνίατρο", id: "select-vet", path: "/select-vet"},
  ];

  const handleMenuClick = (path) => {
    navigate(path);
  };

  return (
    <div className="OwnerMenu-container">
      <div className="OwnerMenu-wrapper">
        {menuItems.map((item) => {
          let isSelected = location.pathname === item.path || location.pathname.startsWith(item.path + "/");
          if (
            item.id === "select-vet" &&
            (location.pathname.startsWith("/book-appointment") || location.pathname.startsWith("/owner-appointments"))
          ) {
            isSelected = true;
          }
          return (
            <button
              key={item.id}
              className={`OwnerMenu-item${isSelected ? " OwnerMenu-item-selected" : ""}`}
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

export default OwnerMenu;
