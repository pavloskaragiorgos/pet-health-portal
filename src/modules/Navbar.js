import { Link, NavLink } from "react-router-dom";
import React from "react";
import "./Navbar.css";

//helpers
const navLinkClass = ({ isActive }) =>
  isActive ? "NavBar-link active" : "NavBar-link";


const NavItem = ({ to, end = false, children }) => (
  <NavLink to={to} end={end} className={navLinkClass}>
    {children}
  </NavLink>
);


const Navbar = () => {
  return (
    <nav className="NavBar-container">
      <div className="NavBar-title">MyPet</div>

      <div className="NavBar-links">
        <NavItem to="/" end>Αρχική</NavItem>
        <div className="NavBar-dropdown">
            <NavItem to="/owners">Ιδιοκτήτες</NavItem>
            <div className="NavBar-menu">
              <button className="NavBar-menuItem">Βιβλιάριο Υγείας Κατοικιδίου</button>
              <button className="NavBar-menuItem">Δήλωση Απώλειας/Εύρεσης Κατοικιδίου</button>
              <button className="NavBar-menuItem">Ραντεβού Με Κτηνίατρο</button>
            </div>
        </div>
        <div className="NavBar-dropdown">
            <NavItem to="/vets">Κτηνίατροι</NavItem>
            <div className="NavBar-menu">
              <button className="NavBar-menuItem">Εγγραφή</button>
              <button className="NavBar-menuItem">Καταγραφή Στοιχείων Κατοικιδίου</button>
              <button className="NavBar-menuItem">Βιβλιάριο Υγείας Κατοικιδίου</button>
              <button className="NavBar-menuItem">Τα Ραντεβού Μου</button>
              <button className="NavBar-menuItem">Οι Αξιολογήσεις Μου</button>
            </div>
        </div>
        <NavItem to="/contact">Επικοινωνία</NavItem>
      </div>

      <div className="NavBar-actions">
        <input
          className="NavBar-search"
          type="text"
          placeholder="Αναζήτηση"
        />
        <button className="NavBar-signin">Είσοδος</button>
        <button className="NavBar-register">Εγγραφή</button>
      </div>
    </nav>
  );
};

export default Navbar;
