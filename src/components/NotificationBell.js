import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FaArrowAltCircleRight } from "react-icons/fa";
import "./NotificationBell.css";

const NotificationBell = ({ onOpen }) => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(true);
  const bellRef = useRef(null);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("mypet_user"));
    if (!user) return;
    fetchNotifications(user);

    // Fetch notifications every 5 seconds to keep badge updated
    const interval = setInterval(() => fetchNotifications(user), 5000);
    
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchNotifications = async (user) => {
    try {
      // Use vetId query for vets, userId for owners (server stores vet-targeted notifications under vetId)
      const base = `http://localhost:3001/notifications`;
      const url = `http://localhost:3001/notifications?userId=${encodeURIComponent(String(user.id))}`;
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        const myNotifications = data.filter(n => String(n.userId) === String(user.id)); // Double check
        setNotifications(myNotifications);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (notificationId, e) => {
    e.stopPropagation();
    try {
      const response = await fetch(`http://localhost:3001/notifications/${notificationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isRead: true })
      });
      if (response.ok) {
        setNotifications(notifications.map(n => 
          n.id === notificationId ? { ...n, isRead: true } : n
        ));
      }
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  const handleNotificationClick = (notification, e) => {
    e.stopPropagation();
    
    // Mark as read
    if (!notification.isRead) {
      handleMarkAsRead(notification.id, e);
    }
    
    // Navigate to notifications page
    setShowDropdown(false);
    navigate("/notifications");
  };

  const handleBellClick = () => {
    const willOpen = !showDropdown;
    setShowDropdown(willOpen);
    if (willOpen && typeof onOpen === 'function') onOpen();
  };

  const goToNotificationsPage = () => {
    setShowDropdown(false);
    navigate("/notifications");
  };
  const handleViewAllNotifications = (e) => {
    e.stopPropagation();
    setShowDropdown(false);
    navigate("/notifications");
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case "appointment":
        return "fa-calendar-check";
      case "health-update":
        return "fa-heartbeat";
      case "lost-pet":
        return "fa-search";
      case "found-pet":
        return "fa-paw";
      case "message":
        return "fa-envelope";
      case "review":
        return "fa-star";
      case "system":
        return "fa-bell";
      default:
        return "fa-bell";
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;
  const recentNotifications = notifications.slice(0, 5);

  return (
    <div className="NotificationBell-container" ref={bellRef}>
      <button
        className="NotificationBell-button"
        onClick={handleBellClick}
        title={unreadCount > 0 ? `${unreadCount} νέα μηνύματα` : "Ειδοποιήσεις"}
      >
        <i className="fa-solid fa-bell"></i>
        {unreadCount > 0 && (
          <span className="NotificationBell-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>
        )}
      </button>

      {showDropdown && (
        <div className="NotificationBell-dropdown">
          <div className="NotificationBell-dropdown-header">
            <h3 className="NotificationBell-header-title">Ειδοποιήσεις</h3>
            {unreadCount > 0 && (
              unreadCount === 1 ? (

                <span className="NotificationBell-unread-count">{unreadCount} νέο</span>
            ) : (
                <span className="NotificationBell-unread-count">{unreadCount} νέα</span>
            )
          )}
            <button className="NotificationBell-header-arrow" onClick={goToNotificationsPage} aria-label="Προβολή όλων">
              <i className="fa-solid fa-arrow-right"></i>
            </button>
          </div>

          {loading ? (
            <div className="NotificationBell-loading">
              <i className="fa-solid fa-spinner fa-spin"></i>
              <p>Φόρτωση...</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="NotificationBell-empty">
              <i className="fa-solid fa-inbox"></i>
              <p>Δεν υπάρχουν ειδοποιήσεις</p>
            </div>
          ) : (
            <>
              <div className="NotificationBell-list">
                {recentNotifications.map(notification => (
                  <div
                    key={notification.id}
                    className={`NotificationBell-item ${notification.isRead ? "read" : "unread"}`}
                    onClick={(e) => handleNotificationClick(notification, e)}
                  >
                    <div className="NotificationBell-item-icon">
                      <i className={`fa-solid ${getNotificationIcon(notification.type)}`}></i>
                      {!notification.isRead && <div className="NotificationBell-item-dot"></div>}
                    </div>
                    <div className="NotificationBell-item-content">
                      <h4>{notification.title}</h4>
                      <p>{notification.message}</p>
                      <span className="NotificationBell-item-time">
                        {new Date(notification.createdAt).toLocaleDateString("el-GR", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {notifications.length > 5 && (
                <div className="NotificationBell-dropdown-footer">
                  <button
                    className="NotificationBell-view-all-btn"
                    onClick={handleViewAllNotifications}
                  >
                    Προβολή όλων
                    <i className="fa-solid fa-arrow-right"></i>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
