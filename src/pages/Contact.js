import React, { useState } from "react";
import { Link } from "react-router-dom";
import Breadcrumbs from "../components/Breadcrumps";
import "./Contact.css";

function Contact() {
  const [mapExpanded, setMapExpanded] = useState(false);

  const contactInfo = {
    address: "Εθνικό και Καποδιστριακό Πανεπιστήμιο Αθηνών\nΤμήμα Πληροφορικής και Τηλεπικοινωνιών\nΠανεπιστημιούπολη, Ιλίσια\nΑθήνα, 16122",
    email: "info@mypet.gr",
    phone: "+302101234567",
    displayPhone: "2101234567",
    latitude: 37.9847,
    longitude: 23.7874,
  };

  const mapsUrl = `https://www.google.com/maps/search/${encodeURIComponent(
    contactInfo.address
  )}`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(contactInfo.address.replace(/\n/g, ' '))}`;

  return (
    <div className="contact-container">
      <Breadcrumbs />

      {/* Header */}
      <header className="contact-header">
      <div className="contact-header-content">
        
          <h1>Επικοινωνία</h1>
        <div className="contact-header-text">
          <p className="contact-subtitle"> 
            Επικοινωνήστε μαζί μας για οποιαδήποτε απορία ή πληροφορία.
          </p>
        </div>

      </div>
    </header>
      

      <div className="contact-content">
        <div className="contact-info-section">
          <div className="contact-card">
            <div className="contact-card-header">
              <i className="fas fa-map-marker-alt"></i>
              <h2>Διεύθυνση</h2>
            </div>
            <div className="contact-card-body">
              <p className="contact-text">{contactInfo.address}</p>
              <div className="contact-links">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="contact-link maps-link"
                >
                  <i className="fas fa-map"></i> Δείτε στο Google Maps
                </a>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="contact-link directions-link"
                >
                  <i className="fas fa-directions"></i> Δείτε κατευθύνσεις
                </a>
              </div>
            </div>
          </div>

          <div className="contact-card">
            <div className="contact-card-header">
              <i className="fas fa-envelope"></i>
              <h2>Email</h2>
            </div>
            <div className="contact-card-body">
              <a
                href={`mailto:${contactInfo.email}`}
                className="contact-text email-link"
              >
                {contactInfo.email}
              </a>
              <p className="contact-description">
                Στείλτε μας το μήνυμά σας και θα σας απαντήσουμε το συντομότερο
                δυνατό.
              </p>
            </div>
          </div>

          <div className="contact-card">
            <div className="contact-card-header">
              <i className="fas fa-phone"></i>
              <h2>Τηλέφωνο</h2>
            </div>
            <div className="contact-card-body">
              <a
                href={`tel:${contactInfo.phone}`}
                className="contact-text phone-link"
              >
                {contactInfo.displayPhone}
              </a>
              <p className="contact-description">
                Καλέστε μας για άμεση επικοινωνία.
              </p>
            </div>
          </div>
        </div>

        <div className="contact-map-section">
          <div className="contact-map-header">
            <h2>Βρείτε μας στο χάρτη</h2>
            <button
              className="map-toggle-btn"
              onClick={() => setMapExpanded(!mapExpanded)}
              aria-label={mapExpanded ? "Σύμπτυξη χάρτη" : "Ανάπτυξη χάρτη"}
            >
              <i
                className={`fas fa-${mapExpanded ? "compress" : "expand"}`}
              ></i>
            </button>
          </div>
          <div className={`contact-map-container ${mapExpanded ? "expanded" : ""}`}>
            <iframe
              title="MyPet Location"
              className="contact-map"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3023.1562!2d23.78740!3d37.98470!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x14a197098d8d8d8d%3A0x1234567890abcdef!2zzqPOsc6tzrHOt86xzrHOt86xIC7Omc6+zqzPjM6tzqzOt86xzrHOt86xzrDOvSDOt86xzqzOsc6xzqHOus61zrPOr8-BzrXOus6xzrHOt86xzrDOvM6tzrHOuM65zrHOt86zLSDOls6_zqzPiM6tzqzOt86xzrHOt86xzrDOvSDOlc6zzq3OvM61zrDOrw!5e0!3m2!1sen!2sgr!4v1642000000000"
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            ></iframe>
          </div>
        </div>
      </div>

      <div className="contact-social-section">
        <h2>Ακολουθήστε μας</h2>
        <div className="contact-socials">
          <a
            href="#"
            className="contact-social"
            aria-label="X (Twitter)"
            title="X (Twitter)"
          >
            <i className="fa-brands fa-x-twitter"></i>
          </a>
          <a
            href="#"
            className="contact-social"
            aria-label="Instagram"
            title="Instagram"
          >
            <i className="fa-brands fa-instagram"></i>
          </a>
          <a
            href="#"
            className="contact-social"
            aria-label="YouTube"
            title="YouTube"
          >
            <i className="fa-brands fa-youtube"></i>
          </a>
          <a
            href="#"
            className="contact-social"
            aria-label="Facebook"
            title="Facebook"
          >
            <i className="fa-brands fa-facebook-f"></i>
          </a>
          <a
            href="#"
            className="contact-social"
            aria-label="LinkedIn"
            title="LinkedIn"
          >
            <i className="fa-brands fa-linkedin-in"></i>
          </a>
        </div>
      </div>
    </div>
  );
}

export default Contact;
