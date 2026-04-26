import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import Breadcrumbs from "../components/Breadcrumps";
import CountryCodeSelector from "../components/CountryCodeSelector";
import { CiCirclePlus } from "react-icons/ci";
import "./EditProfile.css";

const EditVetProfile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [initialFormData, setInitialFormData] = useState(null);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    countryCode: "+30",
    phone: "",
    address: "",
    postalCode: "",
    taxId: "",
    gender: "",
    veterinaryLicense: "",
    educationLevel: "",
    experience: "",
    experienceType: "years",
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState("");

  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchingLocation, setSearchingLocation] = useState(false);
  const locationRef = useRef(null);
  const debounceRef = useRef(null);

  // Helper function to extract country code from phone number
  const extractCountryCode = (phone) => {
    const countryCodes = ["+30", "+1", "+44", "+33", "+49", "+39", "+34", "+43", "+32", "+31", "+41", "+45", "+46", "+47", "+358", "+48", "+420", "+36", "+40", "+359", "+385"];
    const sorted = [...countryCodes].sort((a, b) => b.length - a.length);
    for (const code of sorted) {
      if (phone.startsWith(code)) {
        return { code, phoneWithoutCode: phone.replace(code, "") };
      }
    }
    return { code: "+30", phoneWithoutCode: phone.replace(/^\+\d+/, "") };
  };

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("mypet_user"));
    if (!storedUser || storedUser.role !== "vet") {
      navigate("/");
      return;
    }
    setUser(storedUser);
    
    let phoneCountryCode = "+30";
    let phoneWithoutCode = "";
    
    if (storedUser.phoneCountryCode) {
      phoneCountryCode = storedUser.phoneCountryCode;
      phoneWithoutCode = storedUser.phone ? storedUser.phone.replace(storedUser.phoneCountryCode, "") : "";
    } else if (storedUser.phone && storedUser.phone.startsWith("+")) {
      const extracted = extractCountryCode(storedUser.phone);
      phoneCountryCode = extracted.code;
      phoneWithoutCode = extracted.phoneWithoutCode;
    } else {
      phoneWithoutCode = storedUser.phone || "";
    }
    
    const userData = {
      firstName: storedUser.firstName || "",
      lastName: storedUser.lastName || "",
      email: storedUser.email || "",
      countryCode: phoneCountryCode,
      phone: phoneWithoutCode,
      address: storedUser.address || "",
      postalCode: storedUser.postalCode || "",
      taxId: storedUser.taxId || "",
      gender: storedUser.gender || "",
      veterinaryLicense: storedUser.veterinaryLicense || "",
      educationLevel: storedUser.educationLevel || "",
      experience: storedUser.experience || "",
      experienceType: storedUser.experienceType || "years",
    };
    setFormData(userData);
    setInitialFormData(userData);
    setLoading(false);
  }, [navigate]);

  const hasChanges = useMemo(() => {
    if (!initialFormData) return false;
    const isFormChanged = JSON.stringify(formData) !== JSON.stringify(initialFormData);
    const isPasswordEntered = 
      passwordData.currentPassword !== "" || 
      passwordData.newPassword !== "" || 
      passwordData.confirmPassword !== "";
    return isFormChanged || isPasswordEntered;
  }, [formData, initialFormData, passwordData]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (locationRef.current && !locationRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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
        { headers: { 'Accept-Language': 'el' } }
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
    setFormData(prev => ({ ...prev, address: value }));
    if (errors.address) setErrors(prev => ({ ...prev, address: "" }));
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { searchLocations(value); }, 300);
  };

  const handleSelectLocation = (suggestion) => {
    const displayName = suggestion.display_name;
    const postcode = suggestion.address?.postcode || "";
    setFormData(prev => ({ ...prev, address: displayName, postalCode: postcode || prev.postalCode }));
    setShowSuggestions(false);
    setLocationSuggestions([]);
    if (errors.address) setErrors(prev => ({ ...prev, address: "" }));
    if (postcode && errors.postalCode) setErrors(prev => ({ ...prev, postalCode: "" }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: "" }));
  };

  const validateField = (name, value) => {
    let error = "";
    switch (name) {
      case "phone":
        if (!value.trim()) error = "Το κινητό είναι υποχρεωτικό";
        else if (!/^\d{10}$/.test(value.replace(/\s/g, ""))) error = "Εισάγετε έγκυρο αριθμό κινητού";
        break;
      case "address":
        if (!value.trim()) error = "Η διεύθυνση είναι υποχρεωτική";
        break;
      case "postalCode":
        if (!value.trim()) error = "Ο Τ.Κ. είναι υποχρεωτικός";
        break;
      case "veterinaryLicense":
        if (!value.trim()) error = "Η άδεια κτηνιατρείου είναι υποχρεωτική";
        else if (!/^\d{10}$/.test(value.trim())) error = "Η άδεια πρέπει να έχει ακριβώς 10 ψηφία";
        break;
      case "educationLevel":
        if (!value.trim()) error = "Το επίπεδο σπουδών είναι υποχρεωτικό";
        break;
      case "experience":
        if (!value.trim()) error = "Η εμπειρία είναι υποχρεωτική";
        else if (isNaN(parseInt(value))) error = "Η εμπειρία πρέπει να είναι αριθμός";
        break;
      default: break;
    }
    return error;
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    const error = validateField(name, value);
    setErrors(prev => {
      if (error) return { ...prev, [name]: error };
      else { const { [name]: _, ...rest } = prev; return rest; }
    });
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.phone.trim()) newErrors.phone = "Το κινητό είναι υποχρεωτικό";
    else if (!/^\d{10}$/.test(formData.phone.replace(/\s/g, ""))) newErrors.phone = "Εισάγετε έγκυρο αριθμό κινητού";
    if (!formData.address.trim()) newErrors.address = "Η διεύθυνση είναι υποχρεωτική";
    if (!formData.postalCode.trim()) newErrors.postalCode = "Ο Τ.Κ. είναι υποχρεωτικός";
    if (!formData.veterinaryLicense.trim()) newErrors.veterinaryLicense = "Η άδεια κτηνιατρείου είναι υποχρεωτική";
    else if (!/^\d{10}$/.test(formData.veterinaryLicense.trim())) newErrors.veterinaryLicense = "Η άδεια πρέπει να έχει ακριβώς 10 ψηφία";
    if (!formData.educationLevel.trim()) newErrors.educationLevel = "Το επίπεδο σπουδών είναι υποχρεωτικό";
    if (!formData.experience.trim()) newErrors.experience = "Η εμπειρία είναι υποχρεωτική";
    else if (isNaN(parseInt(formData.experience))) newErrors.experience = "Η εμπειρία πρέπει να είναι αριθμός";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validatePassword = () => {
    const newErrors = {};
    if (passwordData.currentPassword && passwordData.newPassword) {
      if (passwordData.currentPassword !== user.password) newErrors.currentPassword = "Ο τρέχων κωδικός είναι λάθος";
      if (!passwordData.newPassword.trim()) newErrors.newPassword = "Ο νέος κωδικός είναι υποχρεωτικός";
      else if (passwordData.newPassword.length < 6) newErrors.newPassword = "Ο κωδικός πρέπει να έχει τουλάχιστον 6 χαρακτήρες";
      else if (passwordData.newPassword === user.password) newErrors.newPassword = "Ο νέος κωδικός δεν μπορεί να είναι ίδιος με τον παλιό";
      if (!passwordData.confirmPassword.trim()) newErrors.confirmPassword = "Η επιβεβαίωση κωδικού είναι υποχρεωτική";
      else if (passwordData.confirmPassword !== passwordData.newPassword) newErrors.confirmPassword = "Οι κωδικοί δεν ταιριάζουν";
    } else if (passwordData.currentPassword || passwordData.newPassword || passwordData.confirmPassword) {
      if (!passwordData.currentPassword) newErrors.currentPassword = "Ο τρέχων κωδικός είναι υποχρεωτικός";
      if (!passwordData.newPassword) newErrors.newPassword = "Ο νέος κωδικός είναι υποχρεωτικός";
      if (!passwordData.confirmPassword) newErrors.confirmPassword = "Η επιβεβαίωση κωδικού είναι υποχρεωτική";
    }
    return newErrors;
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({ ...prev, [name]: value }));
    if (name === "newPassword" && value) {
      const fieldErrors = {};
      if (value.length < 6) fieldErrors.newPassword = "Ο κωδικός πρέπει να έχει τουλάχιστον 6 χαρακτήρες";
      else { setErrors(prev => { const { newPassword: _, ...rest } = prev; return rest; }); return; }
      setErrors(prev => ({ ...prev, ...fieldErrors }));
    }
    if (errors[name]) setErrors(prev => { const { [name]: _, ...rest } = prev; return rest; });
  };

  const handleClear = () => {
    if (initialFormData) setFormData(initialFormData);
    setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
    setErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    const passwordErrors = validatePassword();
    if (Object.keys(passwordErrors).length > 0) { setErrors(prev => ({ ...prev, ...passwordErrors })); return; }
    try {
      const updateData = { ...formData };
      if (passwordData.newPassword) updateData.password = passwordData.newPassword;
      updateData.phoneCountryCode = formData.countryCode;
      // Combine country code with phone for storage
      updateData.phone = formData.countryCode + formData.phone;
      const response = await fetch(`http://localhost:3001/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateData)
      });
      if (!response.ok) throw new Error("Failed to update profile");
      const updatedUser = { ...user, ...updateData };
      localStorage.setItem("mypet_user", JSON.stringify(updatedUser));
      setSuccessMessage("Το προφίλ ενημερώθηκε με επιτυχία!");
      setTimeout(() => {
        if (user.role === "vet") navigate("/vets");
        else navigate("/owners");
      }, 2000);
    } catch (error) {
      console.error("Error updating profile:", error);
      setErrors({ form: "Σφάλμα κατά την ενημέρωση του προφίλ" });
    }
  };

  const handleCancel = () => {
    navigate("/my-profile");
  };

  if (loading) return <div className="EditProfile-loading">Φόρτωση...</div>;

  return (
    <div className="EditProfile-page">
      <Breadcrumbs />
      {successMessage ? (
        <div className="EditProfile-success">
          <i className="fa-solid fa-circle-check"></i>
          <h2>ΕΠΙΤΥΧΗΣ ΑΛΛΑΓΗ ΣΤΟΙΧΕΙΩΝ!</h2>
          <p>Ανακατεύθυνση...</p>
        </div>
      ) : (
        <>
          {/* Header */}
          <div className="EditProfile-header">
            <div className="EditProfile-header-content">
              <div className="EditProfile-header-icon">
                <span>{user?.initials || user?.firstName?.charAt(0)}</span>
              </div>
              <div className="EditProfile-header-text">
                <h1>Επεξεργασία Προφίλ</h1>
              </div>
            </div>
          </div>

          {/* Cancel Button - Between Header and Form */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '15px' }}>
            <button
              type="button"
              className="EditProfile-btn-cancel"
              onClick={handleCancel}
            >
              Ακύρωση 
              <CiCirclePlus 
                size={30} 
                style={{ marginLeft: "6px", transform: "rotate(45deg)", transition: "transform 0.3s" }} 
              />
            </button>
          </div>

          <form className="EditProfile-form" onSubmit={handleSubmit}>
            <div className="EditProfile-form-section">
              <h3>Προσωπικά Στοιχεία:</h3>
              <div className="EditProfile-form-group">
                <label htmlFor="firstName">Όνομα <i className="fa-solid fa-lock"></i></label>
                <input type="text" id="firstName" name="firstName" placeholder="Όνομα" value={formData.firstName} disabled className="disabled" />
              </div>
              <div className="EditProfile-form-group">
                <label htmlFor="lastName">Επώνυμο <i className="fa-solid fa-lock"></i></label>
                <input type="text" id="lastName" name="lastName" placeholder="Επώνυμο" value={formData.lastName} disabled className="disabled" />
              </div>
              <div className="EditProfile-form-group">
                <label htmlFor="email">Email <i className="fa-solid fa-lock"></i></label>
                <input type="email" id="email" name="email" placeholder="Email" value={formData.email} disabled className="disabled" />
              </div>
              <div className="EditProfile-form-group">
                <label htmlFor="taxId">ΑΦΜ <i className="fa-solid fa-lock"></i></label>
                <input type="text" id="taxId" name="taxId" placeholder="ΑΦΜ" value={formData.taxId} disabled className="disabled" />
              </div>
              <div className="EditProfile-form-group">
                <label>Φύλο <i className="fa-solid fa-lock"></i></label>
                <div className="EditProfile-gender-display">
                  {formData.gender === "male" ? "Άντρας" : formData.gender === "female" ? "Γυναίκα" : "—"}
                </div>
              </div>
              <div className="EditProfile-form-group">
                <label htmlFor="phone">Κινητό*</label>
                <div style={{ display: "flex", alignItems: "center", border: errors.phone ? "1px solid #dc3545" : "1px solid #ddd", borderRadius: "4px", overflow: "hidden" }}>
                  <CountryCodeSelector 
                    countryCode={formData.countryCode}
                    onCountryCodeChange={(code) => setFormData(prev => ({ ...prev, countryCode: code }))}
                  />
                  <input 
                    type="tel" 
                    id="phone" 
                    name="phone" 
                    placeholder="6912345678" 
                    value={formData.phone} 
                    onChange={handleInputChange} 
                    onBlur={handleBlur} 
                    className={errors.phone ? "error" : ""}
                    style={{ border: "none", flex: 1, padding: "8px 10px" }}
                  />
                </div>
                {errors.phone && <span className="EditProfile-field-error"><i className="fa-solid fa-exclamation-triangle"></i>{errors.phone}</span>}
              </div>
            </div>

            <div className="EditProfile-form-section">
              <h3>Διεύθυνση Ιατρείου:</h3>
              <div className="EditProfile-form-group">
                <label htmlFor="veterinaryLicense">Άδεια Κτηνιατρείου*</label>
                <input type="text" id="veterinaryLicense" name="veterinaryLicense" placeholder="10 ψηφία" value={formData.veterinaryLicense} onChange={handleInputChange} onBlur={handleBlur} maxLength="10" className={errors.veterinaryLicense ? "error" : ""} />
                {errors.veterinaryLicense && <span className="EditProfile-field-error"><i className="fa-solid fa-exclamation-triangle"></i>{errors.veterinaryLicense}</span>}
              </div>
              <div className="EditProfile-form-group" ref={locationRef}>
                <label htmlFor="address">Διεύθυνση Ιατρείου* </label>
                <div className="EditProfile-location-wrapper">
                  <input type="text" id="address" name="address" placeholder="Αναζήτηση τοποθεσίας..." value={formData.address} onChange={handleAddressChange} onFocus={() => locationSuggestions.length > 0 && setShowSuggestions(true)} onBlur={handleBlur} className={errors.address ? "error" : ""} autoComplete="off" />
                  {searchingLocation && <span className="EditProfile-location-loading"><i className="fa-solid fa-spinner fa-spin"></i></span>}
                  {showSuggestions && locationSuggestions.length > 0 && (
                    <ul className="EditProfile-location-suggestions">
                      {locationSuggestions.map((suggestion, index) => (
                        <li key={index} onClick={() => handleSelectLocation(suggestion)}>
                          <i className="fa-solid fa-location-dot"></i><span>{suggestion.display_name}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {errors.address && <span className="EditProfile-field-error"><i className="fa-solid fa-exclamation-triangle"></i>{errors.address}</span>}
              </div>
              <div className="EditProfile-form-group">
                <label htmlFor="postalCode">Τ.Κ.* </label>
                <input type="text" id="postalCode" name="postalCode" placeholder="Τ.Κ." value={formData.postalCode} onChange={handleInputChange} onBlur={handleBlur} className={errors.postalCode ? "error" : ""} />
                {errors.postalCode && <span className="EditProfile-field-error"><i className="fa-solid fa-exclamation-triangle"></i>{errors.postalCode}</span>}
              </div>
            </div>

            <div className="EditProfile-form-section">
              <h3>Επαγγελματικές Πληροφορίες:</h3>
              <div className="EditProfile-form-group">
                <label htmlFor="educationLevel">Επίπεδο Σπουδών*</label>
                <select id="educationLevel" name="educationLevel" value={formData.educationLevel} onChange={handleInputChange} onBlur={handleBlur} className={errors.educationLevel ? "error" : ""}>
                  <option value="">Επιλέξτε επίπεδο</option>
                  <option value="1">Προπτυχιακό</option>
                  <option value="2">Μεταπτυχιακό</option>
                  <option value="3">Διδακτορικό</option>
                  <option value="4">Ειδικότητα</option>
                </select>
                {errors.educationLevel && <span className="EditProfile-field-error"><i className="fa-solid fa-exclamation-triangle"></i>{errors.educationLevel}</span>}
              </div>
              <div className="EditProfile-form-group EditProfile-form-experience-group">
                <label htmlFor="experience">Εμπειρία*</label>
                <div className="EditProfile-experience-inputs">
                  <input type="number" id="experience" name="experience" placeholder="0" value={formData.experience} onChange={handleInputChange} onBlur={handleBlur} className={errors.experience ? "error" : ""} min="0" />
                  <select id="experienceType" name="experienceType" value={formData.experienceType} onChange={handleInputChange} className={errors.experience ? "error" : ""}>
                    <option value="years">χρόνια</option>
                    <option value="months">μήνες</option>
                  </select>
                </div>
                {errors.experience && <span className="EditProfile-field-error"><i className="fa-solid fa-exclamation-triangle"></i>{errors.experience}</span>}
              </div>
            </div>

            <div className="EditProfile-form-section">
              <h3>Αλλαγή Κωδικού (Προαιρετικό):</h3>
              <div className="EditProfile-form-group">
                <label htmlFor="currentPassword">Τρέχων Κωδικός</label>
                <div style={{ position: 'relative' }}>
                  <input type={showCurrentPassword ? "text" : "password"} id="currentPassword" name="currentPassword" placeholder="Εισάγετε τον τρέχοντα κωδικό" value={passwordData.currentPassword} onChange={handlePasswordChange} className={errors.currentPassword ? "error" : ""} />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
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
                    aria-label={showCurrentPassword ? "Απόκρυψη κωδικού" : "Εμφάνιση κωδικού"}
                  >
                    {showCurrentPassword ? (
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
                {errors.currentPassword && <span className="EditProfile-field-error"><i className="fa-solid fa-exclamation-triangle"></i>{errors.currentPassword}</span>}
              </div>
              <div className="EditProfile-form-group">
                <label htmlFor="newPassword">Νέος Κωδικός</label>
                <div style={{ position: 'relative' }}>
                  <input type={showNewPassword ? "text" : "password"} id="newPassword" name="newPassword" placeholder="Εισάγετε τον νέο κωδικό" value={passwordData.newPassword} onChange={handlePasswordChange} className={errors.newPassword ? "error" : ""} />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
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
                    aria-label={showNewPassword ? "Απόκρυψη κωδικού" : "Εμφάνιση κωδικού"}
                  >
                    {showNewPassword ? (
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
                {errors.newPassword && <span className="EditProfile-field-error"><i className="fa-solid fa-exclamation-triangle"></i>{errors.newPassword}</span>}
              </div>
              <div className="EditProfile-form-group">
                <label htmlFor="confirmPassword">Επιβεβαίωση Νέου Κωδικού</label>
                <div style={{ position: 'relative' }}>
                  <input type={showConfirmPassword ? "text" : "password"} id="confirmPassword" name="confirmPassword" placeholder="Επιβεβαιώστε τον νέο κωδικό" value={passwordData.confirmPassword} onChange={handlePasswordChange} className={errors.confirmPassword ? "error" : ""} />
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
                {errors.confirmPassword && <span className="EditProfile-field-error"><i className="fa-solid fa-exclamation-triangle"></i>{errors.confirmPassword}</span>}
              </div>
            </div>

            <div className="EditProfile-form-actions">
              <button type="button" className="EditProfile-btn-undo" onClick={handleClear} disabled={!hasChanges}>
                ΑΝΑΙΡΕΣΗ ΑΛΛΑΓΩΝ <i className="fa-solid fa-rotate-left"></i>
              </button>
              <button type="submit" className="EditProfile-btn-submit" disabled={!hasChanges}>
                ΑΠΟΘΗΚΕΥΣΗ ΑΛΛΑΓΩΝ
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
};

export default EditVetProfile;