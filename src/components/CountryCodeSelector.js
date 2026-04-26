import React, { useState, useRef, useEffect } from "react";
import "./CountryCodeSelector.css";

const CountryCodeSelector = ({ 
  countryCode, 
  onCountryCodeChange, 
  className = "" 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 });
  const containerRef = useRef(null);
  const buttonRef = useRef(null);

  // List of common country codes with flags
  const countryCodes = [
    { code: "+30", country: "Greece (Ελλάδα)", flag: "🇬🇷" },
    { code: "+1", country: "USA / Canada", flag: "🇺🇸" },
    { code: "+44", country: "United Kingdom", flag: "🇬🇧" },
    { code: "+33", country: "France", flag: "🇫🇷" },
    { code: "+49", country: "Germany", flag: "🇩🇪" },
    { code: "+39", country: "Italy", flag: "🇮🇹" },
    { code: "+34", country: "Spain", flag: "🇪🇸" },
    { code: "+43", country: "Austria", flag: "🇦🇹" },
    { code: "+32", country: "Belgium", flag: "🇧🇪" },
    { code: "+31", country: "Netherlands", flag: "🇳🇱" },
    { code: "+41", country: "Switzerland", flag: "🇨🇭" },
    { code: "+45", country: "Denmark", flag: "🇩🇰" },
    { code: "+46", country: "Sweden", flag: "🇸🇪" },
    { code: "+47", country: "Norway", flag: "🇳🇴" },
    { code: "+358", country: "Finland", flag: "🇫🇮" },
    { code: "+48", country: "Poland", flag: "🇵🇱" },
    { code: "+420", country: "Czech Republic", flag: "🇨🇿" },
    { code: "+36", country: "Hungary", flag: "🇭🇺" },
    { code: "+40", country: "Romania", flag: "🇷🇴" },
    { code: "+359", country: "Bulgaria", flag: "🇧🇬" },
    { code: "+385", country: "Croatia", flag: "🇭🇷" },
  ];

  const selectedCountry = countryCodes.find(item => item.code === countryCode);

  // Update position when dropdown opens
  useEffect(() => {
    if (!isOpen) return;

    const updatePosition = () => {
      if (buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        setDropdownPosition({
          top: rect.bottom,
          left: rect.left,
        });
      }
    };

    updatePosition();
    window.addEventListener("scroll", updatePosition);
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("scroll", updatePosition);
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectCode = (code) => {
    onCountryCodeChange(code);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={`CountryCodeSelector-container ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        className="CountryCodeSelector-button"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="CountryCodeSelector-icon">▼</span>
        {countryCode}
      </button>
      {isOpen && (
        <div 
          className="CountryCodeSelector-dropdown"
          style={{
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
          }}
        >
          <button
            type="button"
            className="CountryCodeSelector-option placeholder"
            onClick={() => setIsOpen(false)}
          >
            <span className="CountryCodeSelector-flag">📍</span>
            Select Country Code
          </button>
          {countryCodes.map((item) => (
            <button
              key={item.code}
              type="button"
              className={`CountryCodeSelector-option ${item.code === countryCode ? "selected" : ""}`}
              onClick={() => handleSelectCode(item.code)}
            >
              <span className="CountryCodeSelector-flag">{item.flag}</span>
              {item.code} - {item.country}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default CountryCodeSelector;
