import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Breadcrumbs from "../components/Breadcrumps";
import CountryCodeSelector from "../components/CountryCodeSelector";
import "./VetRegister.css";

const VetRegister = () => {
  const navigate = useNavigate();
  const [submitted, setSubmitted] = useState(false);
  
  // Location autocomplete
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchingLocation, setSearchingLocation] = useState(false);
  const locationRef = useRef(null);
  const debounceRef = useRef(null);

  // Form data
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    countryCode: "+30",
    phone: "",
    password: "",
    confirmPassword: "",
    address: "",
    postalCode: "",
    taxId: "",
  });

  // Password visibility
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Form errors
  const [errors, setErrors] = useState({});

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (locationRef.current && !locationRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Search locations using OpenStreetMap Nominatim
  const searchLocations = async (query) => {
    if (query.length < 3) {
      setLocationSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    setSearchingLocation(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=gr&limit=5&addressdetails=1`,
        {
          headers: {
            'Accept-Language': 'el'
          }
        }
      );
      const data = await response.json();
      setLocationSuggestions(data);
      setShowSuggestions(data.length > 0);
    } catch (error) {
      console.error("Error searching locations:", error);
    } finally {
      setSearchingLocation(false);
    }
  };

  const handleAddressChange = (e) => {
    const value = e.target.value;
    setFormData(prev => ({
      ...prev,
      address: value
    }));
    
    if (errors.address) {
      setErrors(prev => ({ ...prev, address: "" }));
    }

    // Debounce the search
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      searchLocations(value);
    }, 300);
  };

  const handleSelectLocation = (suggestion) => {
    const displayName = suggestion.display_name;
    const postcode = suggestion.address?.postcode || "";
    
    setFormData(prev => ({
      ...prev,
      address: displayName,
      postalCode: postcode || prev.postalCode
    }));
    setShowSuggestions(false);
    setLocationSuggestions([]);
    
    if (errors.address) {
      setErrors(prev => ({ ...prev, address: "" }));
    }
    if (postcode && errors.postalCode) {
      setErrors(prev => ({ ...prev, postalCode: "" }));
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };

  const validateField = (name, value) => {
    let error = "";

    switch (name) {
      case "firstName":
        if (!value.trim()) {
          error = "Το όνομα είναι υποχρεωτικό";
        }
        break;
      case "lastName":
        if (!value.trim()) {
          error = "Το επώνυμο είναι υποχρεωτικό";
        }
        break;
      case "email":
        if (!value.trim()) {
          error = "Το email είναι υποχρεωτικό";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          error = "Εισάγετε έγκυρη διεύθυνση email";
        }
        break;
      case "phone":
        if (!value.trim()) {
          error = "Το κινητό είναι υποχρεωτικό";
        } else if (!/^\d{10}$/.test(value.replace(/\s/g, ""))) {
          error = "Εισάγετε έγκυρο αριθμό κινητού (10 ψηφία)";
        }
        break;
      case "password":
        if (!value.trim()) {
          error = "Ο κωδικός είναι υποχρεωτικός";
        } else if (value.length < 6) {
          error = "Ο κωδικός πρέπει να έχει τουλάχιστον 6 χαρακτήρες";
        }
        break;
      case "confirmPassword":
        if (!value.trim()) {
          error = "Η επιβεβαίωση κωδικού είναι υποχρεωτική";
        } else if (value !== formData.password) {
          error = "Οι κωδικοί δεν ταιριάζουν";
        }
        break;
      case "address":
        if (!value.trim()) {
          error = "Η διεύθυνση είναι υποχρεωτική";
        }
        break;
      case "postalCode":
        if (!value.trim()) {
          error = "Ο Τ.Κ. είναι υποχρεωτικός";
        }
        break;
      case "taxId":
        if (!value.trim()) {
          error = "Ο ΑΦΜ είναι υποχρεωτικός";
        } else if (!/^\d{9}$/.test(value.trim())) {
          const afmDigits = value.replace(/\D/g, '').length;
          error = `Ο ΑΦΜ πρέπει να έχει ακριβώς 9 ψηφία (δώσατε ${afmDigits})`;
        }
        break;
      default:
        break;
    }

    return error;
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    const error = validateField(name, value);
    
    setErrors(prev => {
      if (error) {
        return { ...prev, [name]: error };
      } else {
        const { [name]: _, ...rest } = prev;
        return rest;
      }
    });
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.firstName.trim()) {
      newErrors.firstName = "Το όνομα είναι υποχρεωτικό";
    }

    if (!formData.lastName.trim()) {
      newErrors.lastName = "Το επώνυμο είναι υποχρεωτικό";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Το email είναι υποχρεωτικό";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Εισάγετε έγκυρη διεύθυνση email";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Το κινητό είναι υποχρεωτικό";
    } else if (!/^\d{10}$/.test(formData.phone.replace(/\s/g, ""))) {
      newErrors.phone = "Εισάγετε έγκυρο αριθμό κινητού (10 ψηφία)";
    }

    if (!formData.password.trim()) {
      newErrors.password = "Ο κωδικός είναι υποχρεωτικός";
    } else if (formData.password.length < 6) {
      newErrors.password = "Ο κωδικός πρέπει να έχει τουλάχιστον 6 χαρακτήρες";
    }

    if (!formData.confirmPassword.trim()) {
      newErrors.confirmPassword = "Η επιβεβαίωση κωδικού είναι υποχρεωτική";
    } else if (formData.confirmPassword !== formData.password) {
      newErrors.confirmPassword = "Οι κωδικοί δεν ταιριάζουν";
    }

    if (!formData.address.trim()) {
      newErrors.address = "Η διεύθυνση είναι υποχρεωτική";
    }

    if (!formData.postalCode.trim()) {
      newErrors.postalCode = "Ο Τ.Κ. είναι υποχρεωτικός";
    }

    if (!formData.taxId.trim()) {
      newErrors.taxId = "Ο ΑΦΜ είναι υποχρεωτικός";
    } else if (!/^\d{9}$/.test(formData.taxId.trim())) {
      const afmDigits = formData.taxId.replace(/\D/g, '').length;
      newErrors.taxId = `Ο ΑΦΜ πρέπει να έχει ακριβώς 9 ψηφία (δώσατε ${afmDigits})`;
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      // Check if email already exists
      const usersResponse = await fetch("http://localhost:3001/users");
      const users = await usersResponse.json();
      
      const emailExists = users.some(user => user.email === formData.email);
      if (emailExists) {
        setErrors({ email: "Αυτό το email είναι ήδη δεδομένο" });
        return;
      }

      // Create new user
      const newUser = {
        id: Math.max(...users.map(u => u.id || 0), 0) + 1,
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        phoneCountryCode: formData.countryCode,
        password: formData.password,
        address: formData.address,
        postalCode: formData.postalCode,
        taxId: formData.taxId,
        role: "vet",
        createdAt: new Date().toISOString()
      };

      // Save to database
      const response = await fetch("http://localhost:3001/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(newUser)
      });

      if (response.ok) {
        setSubmitted(true);
        // Auto login user
        localStorage.setItem("mypet_user", JSON.stringify(newUser));
        
        // Redirect after 2 seconds
        setTimeout(() => {
          window.location.href = "/vets";
        }, 2000);
      } else {
        setErrors({ form: "Κάτι πήγε στραβά. Δοκιμάστε ξανά." });
      }
    } catch (error) {
      console.error("Error during registration:", error);
      setErrors({ form: "Σφάλμα κατά την εγγραφή. Δοκιμάστε ξανά." });
    }
  };

  if (submitted) {
    return (
      <div className="VetRegister-page">
        <div className="VetRegister-success">
          <i className="fa-solid fa-check-circle"></i>
          <h2>Επιτυχής Εγγραφή!</h2>
          <p>Καλώς ήρθατε στο MyPet</p>
          <p>Θα ανακατευθυνθείτε σε λίγα δευτερόλεπτα...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="VetRegister-page">
      <Breadcrumbs />
      <div className="VetRegister-container">
        {/* Header */}
        <div className="VetRegister-header">
          <div className="VetRegister-header-content">
            <div className="VetRegister-header-icon">
              <span>
                {formData.firstName.charAt(0).toUpperCase()}
                {formData.lastName.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="VetRegister-header-text">
              <div className="VetRegister-header-subtitle">Ξεκινήστε</div>
              <h1>Εγγραφή Κτηνιάτρου</h1>
            </div>
          </div>
        </div>

        {/* Form */}
        <form className="VetRegister-form" onSubmit={handleSubmit} noValidate>
          {/* Error Message */}
          {errors.form && (
            <div className="VetRegister-form-error">
              <i className="fa-solid fa-exclamation-circle"></i>
              {errors.form}
            </div>
          )}

          {/* Personal Information Section */}
          <div className="VetRegister-form-section">
            <h3>Προσωπικά Στοιχεία</h3>
            
            <div className="VetRegister-form-grid">
              <div className="VetRegister-form-group">
                <label>Όνομα *</label>
                <input
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  onBlur={handleBlur}
                  placeholder="Όνομα"
                  className={errors.firstName ? "error" : ""}
                />
                {errors.firstName && (
                  <span className="VetRegister-field-error">
                    <i className="fa-solid fa-exclamation-triangle"></i>
                    {errors.firstName}
                  </span>
                )}
              </div>

              <div className="VetRegister-form-group">
                <label>Επώνυμο *</label>
                <input
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  onBlur={handleBlur}
                  placeholder="Επώνυμο"
                  className={errors.lastName ? "error" : ""}
                />
                {errors.lastName && (
                  <span className="VetRegister-field-error">
                    <i className="fa-solid fa-exclamation-triangle"></i>
                    {errors.lastName}
                  </span>
                )}
              </div>
            </div>

            <div className="VetRegister-form-grid">
              <div className="VetRegister-form-group">
                <label>Email *</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  onBlur={handleBlur}
                  placeholder="π.χ. user@email.com"
                  className={errors.email ? "error" : ""}
                />
                {errors.email && (
                  <span className="VetRegister-field-error">
                    <i className="fa-solid fa-exclamation-triangle"></i>
                    {errors.email}
                  </span>
                )}
              </div>

              <div className="VetRegister-form-group">
                <label>Κινητό *</label>
                <div style={{ display: "flex", alignItems: "center", border: errors.phone ? "1px solid #dc3545" : "1px solid #ddd", borderRadius: "4px", overflow: "hidden" }}>
                  <CountryCodeSelector 
                    countryCode={formData.countryCode}
                    onCountryCodeChange={(code) => setFormData(prev => ({ ...prev, countryCode: code }))}
                  />
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    placeholder="6912345678"
                    className={errors.phone ? "error" : ""}
                    style={{ border: "none", flex: 1, padding: "8px 10px" }}
                  />
                </div>
                {errors.phone && (
                  <span className="VetRegister-field-error">
                    <i className="fa-solid fa-exclamation-triangle"></i>
                    {errors.phone}
                  </span>
                )}
              </div>
            </div>

            <div className="VetRegister-form-grid">
              <div className="VetRegister-form-group">
                <label>ΑΦΜ *</label>
                <input
                  type="text"
                  name="taxId"
                  value={formData.taxId}
                  onChange={handleInputChange}
                  onBlur={handleBlur}
                  placeholder="ΑΦΜ"
                  maxLength="9"
                  className={errors.taxId ? "error" : ""}
                />
                {errors.taxId && (
                  <span className="VetRegister-field-error">
                    <i className="fa-solid fa-exclamation-triangle"></i>
                    {errors.taxId}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Address Section */}
          <div className="VetRegister-form-section">
            <h3>Διεύθυνση</h3>
            
            <div className="VetRegister-form-group">
              <label>Διεύθυνση *</label>
              <div className="VetRegister-location-wrapper" ref={locationRef}>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleAddressChange}
                  onBlur={handleBlur}
                  placeholder="Αναζητήστε διεύθυνση..."
                  className={errors.address ? "error" : ""}
                  autoComplete="off"
                />
                {searchingLocation && (
                  <i className="fa-solid fa-spinner VetRegister-location-loading"></i>
                )}
                {showSuggestions && locationSuggestions.length > 0 && (
                  <ul className="VetRegister-location-suggestions">
                    {locationSuggestions.map((suggestion) => (
                      <li
                        key={suggestion.place_id}
                        onClick={() => handleSelectLocation(suggestion)}
                      >
                        <i className="fa-solid fa-map-marker-alt"></i>
                        <span>{suggestion.display_name}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {errors.address && (
                <span className="VetRegister-field-error">
                  <i className="fa-solid fa-exclamation-triangle"></i>
                  {errors.address}
                </span>
              )}
            </div>

            <div className="VetRegister-form-grid">
              <div className="VetRegister-form-group">
                <label>Ταχυδρομικός Κώδικας *</label>
                <input
                  type="text"
                  name="postalCode"
                  value={formData.postalCode}
                  onChange={handleInputChange}
                  onBlur={handleBlur}
                  placeholder="Τ.Κ."
                  className={errors.postalCode ? "error" : ""}
                />
                {errors.postalCode && (
                  <span className="VetRegister-field-error">
                    <i className="fa-solid fa-exclamation-triangle"></i>
                    {errors.postalCode}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Security Section */}
          <div className="VetRegister-form-section">
            <h3>Ασφάλεια</h3>
            
            <div className="VetRegister-form-grid">
              <div className="VetRegister-form-group">
                <label>Κωδικός *</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    placeholder="Κωδικός (τουλάχιστον 6 χαρακτήρες)"
                    className={errors.password ? "error" : ""}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '5px',
                      display: 'flex',
                      alignItems: 'center',
                      color: '#666'
                    }}
                    aria-label={showPassword ? "Απόκρυψη κωδικού" : "Εμφάνιση κωδικού"}
                  >
                    {showPassword ? (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                        <line x1="1" y1="1" x2="23" y2="23"></line>
                      </svg>
                    ) : (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg>
                    )}
                  </button>
                </div>
                {errors.password && (
                  <span className="VetRegister-field-error">
                    <i className="fa-solid fa-exclamation-triangle"></i>
                    {errors.password}
                  </span>
                )}
              </div>

              <div className="VetRegister-form-group">
                <label>Επιβεβαίωση Κωδικού *</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    placeholder="Επιβεβαίωση κωδικού"
                    className={errors.confirmPassword ? "error" : ""}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '5px',
                      display: 'flex',
                      alignItems: 'center',
                      color: '#666'
                    }}
                    aria-label={showConfirmPassword ? "Απόκρυψη κωδικού" : "Εμφάνιση κωδικού"}
                  >
                    {showConfirmPassword ? (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                        <line x1="1" y1="1" x2="23" y2="23"></line>
                      </svg>
                    ) : (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg>
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <span className="VetRegister-field-error">
                    <i className="fa-solid fa-exclamation-triangle"></i>
                    {errors.confirmPassword}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="VetRegister-form-actions">
            <button type="submit" className="VetRegister-btn-submit">
              <i className="fa-solid fa-user-plus"></i>
              Εγγραφή
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default VetRegister;
