import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Login from './Login';
import './GroupCards.css';

import { MdEdit, MdOutlinePets } from "react-icons/md";
import { RiHealthBookLine } from "react-icons/ri";
import { FaRegCalendarAlt } from "react-icons/fa";
import { IoSearchSharp } from "react-icons/io5";

const GroupCards = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const location = useLocation();
  const [loginOpen, setLoginOpen] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState(null);

  useEffect(() => {
    if (location.state?.openLogin) {
      setLoginOpen(true);
      // Optional: Clean up state so a refresh doesn't reopen it
      window.history.replaceState({}, document.title);
    }
  }, [location]);
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("mypet_user"));
    setUser(storedUser);

    const handleUserLoggedIn = (event) => {
      setUser(event.detail);
    };

    window.addEventListener("userLoggedIn", handleUserLoggedIn);
    return () => window.removeEventListener("userLoggedIn", handleUserLoggedIn);
  }, []);

  useEffect(() => {
    if (!loginOpen && user && pendingNavigation) {
      if ((pendingNavigation.includes('owner') || pendingNavigation.includes('health') || pendingNavigation.includes('pet-declaration') || pendingNavigation.includes('pet-record')) && user.role === "owner") {
        navigate(pendingNavigation);
        setPendingNavigation(null);
      } else if ((pendingNavigation.includes('vet') || pendingNavigation.includes('vet-appointment') || pendingNavigation.includes('review')) && user.role === "vet") {
        navigate(pendingNavigation);
        setPendingNavigation(null);
      } else if (user.role === "owner" && (pendingNavigation.includes('vet') || pendingNavigation.includes('vet-appointment') || pendingNavigation.includes('review'))) {
        navigate("/owners");
        setPendingNavigation(null);
      } else if (user.role === "vet" && (pendingNavigation.includes('owner') || pendingNavigation.includes('health') || pendingNavigation.includes('pet-declaration') || pendingNavigation.includes('pet-record'))) {
        navigate("/vets");
        setPendingNavigation(null);
      }
    }
  }, [loginOpen, user, pendingNavigation, navigate]);

  const groups = [
    {
      id: 'owners',
      title: 'Για Ιδιοκτήτες',
      tasks: [
        { 
          label: 'Βιβλιάριο Υγείας Κατοικιδίου', 
          route: '/health-booklet', 
          icon: <RiHealthBookLine size={20} /> 
        },
        { 
          label: 'Δήλωση Απώλειας/Εύρεσης', 
          route: '/pet-declarations', 
          icon: <IoSearchSharp size={20} /> 
        },
        { 
          label: 'Ραντεβού με Κτηνίατρο', 
          route: '/select-vet', 
          icon: <FaRegCalendarAlt size={20} /> 
        },
      ]
    },
    {
      id: 'vets',
      title: 'Για Κτηνιάτρους',
      tasks: [
        { 
          label: 'Καταγραφή Στοιχείων Κατοικιδίου', 
          route: '/pet-record', 
          icon: <MdEdit size={20} /> 
        },
        { 
          label: 'Βιβλιάριο Υγείας Κατοικιδίου', 
          route: '/health-booklet-vet', 
          icon: <RiHealthBookLine size={20} /> 
        },
        { 
          label: 'Τα ραντεβού μου', 
          route: '/vet-appointments', 
          icon: <FaRegCalendarAlt size={20} /> 
        },
        { 
          label: 'Οι αξιολογήσεις μου', 
          route: '/reviews', 
          icon: <MdOutlinePets size={20} /> 
        },
      ]
    },
    {
      id: 'lost-pets',
      title: 'Βρήκες κάποιο κατοικίδιο;',
      tasks: [
        { 
          label: 'Χαμένα Κατοικίδια', 
          route: '/lost-pets', 
          icon: <IoSearchSharp size={20} /> 
        },
        { 
          label: 'Ραντεβού με Κτηνίατρο', 
          route: '/select-vet', 
          icon: <FaRegCalendarAlt size={20} /> 
        },
      ]
    }
  ];

  const handleTaskClick = (route, groupId, taskLabel) => {
    if (groupId === 'owners') {
      if (!user) {
        setPendingNavigation(route);
        setLoginOpen(true);
        return;
      }
      if (user.role === "vet") return;
      if (user.role === "owner" && route) navigate(route);
    } 
    else if (groupId === 'vets') {
      if (!user) {
        setPendingNavigation(route);
        setLoginOpen(true);
        return;
      }
      if (user.role === "owner") return;
      if (user.role === "vet" && route) navigate(route);
    }
    else if (groupId === 'lost-pets') {
      // Disable "Ραντεβού με Κτηνίατρο" for vets
      if (taskLabel === 'Ραντεβού με Κτηνίατρο' && user && user.role === 'vet') return;
      if (route) navigate(route);
    }
    else {
      if (route) navigate(route);
    }
  };

  return (
    <div className="group-cards-container">
      <div className="cards-grid">
        {groups.map((group) => (
          <div key={group.id} className={`card ${(group.id === 'owners' && user && user.role === 'vet') || (group.id === 'vets' && user && user.role === 'owner') ? 'disabled' : ''}`}>
            <div className="card-header">
              {group.icon && <div className="icon">{group.icon}</div>}
              <div className="title">{group.title}</div>
            </div>
            <div className="card-body">
              <ul className="tasks">
                {group.tasks.map((task, index) => (
                  <li
                    key={index}
                    onClick={() => handleTaskClick(task.route, group.id, task.label)}
                    className="task-item"
                    style={{ 
                      opacity: (group.id === 'owners' && user && user.role === 'vet') || (group.id === 'vets' && user && user.role === 'owner') || (group.id === 'lost-pets' && task.label === 'Ραντεβού με Κτηνίατρο' && user && user.role === 'vet') ? 0.5 : 1,
                      cursor: (group.id === 'owners' && user && user.role === 'vet') || (group.id === 'vets' && user && user.role === 'owner') || (group.id === 'lost-pets' && task.label === 'Ραντεβού με Κτηνίατρο' && user && user.role === 'vet') ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px'
                    }}
                  >
                    {/* Render the Icon in Turquoise */}
                    <span className="task-icon-wrapper" style={{ display: 'flex', alignItems: 'center', color: '#5eccc0' }}>
                      {task.icon}
                    </span>
                    <span>{task.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
      <Login 
        open={loginOpen} 
        onClose={() => setLoginOpen(false)}
        onSuccess={(loginUser) => {
          setUser(loginUser);
          setLoginOpen(false);
          if (pendingNavigation) {
            const isOwnerRoute = pendingNavigation.includes('owner') || pendingNavigation.includes('health') || pendingNavigation.includes('pet-declaration') || pendingNavigation.includes('pet-record');
            const isVetRoute = pendingNavigation.includes('vet') || pendingNavigation.includes('appointment') || pendingNavigation.includes('review');
            
            if (isVetRoute && loginUser.role === "owner") {
              navigate("/owners");
              setPendingNavigation(null);
            } else if (isOwnerRoute && loginUser.role === "vet") {
              navigate("/vets");
              setPendingNavigation(null);
            }
          }
        }}
      />
    </div>
  );
};

export default GroupCards;