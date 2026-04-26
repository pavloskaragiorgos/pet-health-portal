import React, { useState, useEffect, useRef } from "react";
import { MdArrowBack } from "react-icons/md";
import { useNavigate } from "react-router-dom";
import Breadcrumbs from "../components/Breadcrumps";
import DatePicker from "../components/DatePicker";
import { isoToday, isoNDaysAgo } from "../utils";
import "./PetDeclarations.css";

const LostPetDeclaration = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Location autocomplete
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchingLocation, setSearchingLocation] = useState(false);
  const locationRef = useRef(null);
  const debounceRef = useRef(null);
  
  // Form data
  const [formData, setFormData] = useState({
    area: "",
    postalCode: "",
    lossDate: "",
    extraInfo: "",
    recentPhoto: null,
    recentPhotoPreview: null
  });

  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState("");

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("mypet_user"));
    if (!storedUser || storedUser.role !== "vet") {
      navigate("/");
      return;
    }
    setUser(storedUser);
    setLoading(false);
  }, [navigate]);

  // --- Helper: Create Notification (Moved to top level of component) ---
  const createOwnerNotification = async (ownerId, petName, type, details) => {
    try {
      // Determine article based on vet gender
      const article = user?.gender === 'female' ? 'Η' : 'Ο';
      // Resolve owner userId (ownerId may be an AFM/taxId stored on records)
      let targetUserId = ownerId;
      try {
        const maybeTax = String(ownerId);
        const ures = await fetch(`${"http://localhost:3001"}/users?taxId=${encodeURIComponent(maybeTax)}`);
        if (ures.ok) {
          const users = await ures.json();
          if (Array.isArray(users) && users.length > 0) targetUserId = users[0].id;
        }
      } catch (e) {
        // ignore
      }

      const notification = {
        userId: targetUserId,
        type: type, 
        title:  "Δήλωση Απώλειας από Κτηνίατρο",
        message: 
           `${article} κτηνίατρος ${user.firstName} ${user.lastName} δήλωσε την απώλεια του κατοικιδίου σας ${petName}.`,
         details: details,
        petName: petName,
        createdAt: new Date().toISOString(),
        isRead: false,
      };
  
      await fetch("http://localhost:3001/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(notification)
      });
    } catch (error) {
      console.error("Failed to send notification to owner:", error);
    }
  };
  // Close location suggestions when clicking outside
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

  const handleLocationChange = (e) => {
    const value = e.target.value;
    setFormData(prev => ({
      ...prev,
      area: value
    }));
    
    if (errors.area) {
      setErrors(prev => ({ ...prev, area: "" }));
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
      area: displayName,
      postalCode: postcode || prev.postalCode
    }));
    setShowSuggestions(false);
    setLocationSuggestions([]);
    
    if (errors.area) {
      setErrors(prev => ({ ...prev, area: "" }));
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
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };

  const handleDateChange = (date) => {
    setFormData(prev => ({ ...prev, lossDate: date }));
    const minDate = isoNDaysAgo(14);
    const maxDate = isoToday();
    if (!date) {
      setErrors(prev => ({ ...prev, lossDate: `Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}` }));
    } else {
      const d = new Date(date);
      if (isNaN(d.getTime()) || d < new Date(minDate) || d > new Date(maxDate)) {
        setErrors(prev => ({ ...prev, lossDate: `Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}` }));
      } else if (errors.lossDate) {
        setErrors(prev => ({ ...prev, lossDate: "" }));
      }
    }
  };

  // Initialize photo from pet record on mount
  useEffect(() => {
    const storedPetData = sessionStorage.getItem("currentPetForDeclaration");
    if (storedPetData) {
      const petDetails = JSON.parse(storedPetData);
      if (petDetails.image) {
        setFormData(prev => ({
          ...prev,
          recentPhotoPreview: petDetails.image
        }));
      }
    }
  }, []);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setFormData(prev => ({
          ...prev,
          recentPhoto: file,
          recentPhotoPreview: event.target?.result
        }));
        if (errors.recentPhoto) {
          setErrors(prev => ({
            ...prev,
            recentPhoto: ""
          }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeletePhoto = () => {
    setFormData(prev => ({
      ...prev,
      recentPhoto: null,
      recentPhotoPreview: null
    }));
  };

  const validateField = (name, value) => {
    let error = "";

    switch (name) {
      case "area":
        if (!value.trim()) {
          error = "Η τοποθεσία είναι υποχρεωτική";
        }
        break;
      case "postalCode":
        if (!value.trim()) {
          error = "Ο Τ.Κ. είναι υποχρεωτικός";
        }
        break;
      case "lossDate":
        if (!value) {
          const minDate = isoNDaysAgo(14);
          const maxDate = isoToday();
          error = `Η ημερομηνία απώλειας είναι υποχρεωτική. Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}`;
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

  const handleDateBlur = () => {
    const error = validateField("lossDate", formData.lossDate);
    
    setErrors(prev => {
      if (error) {
        return { ...prev, lossDate: error };
      } else {
        const { lossDate: _, ...rest } = prev;
        return rest;
      }
    });
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.area.trim()) {
      newErrors.area = "Η τοποθεσία είναι υποχρεωτική";
    }

    if (!formData.postalCode.trim()) {
      newErrors.postalCode = "Ο Τ.Κ. είναι υποχρεωτικός";
    }

    const minDate = isoNDaysAgo(14);
    const maxDate = isoToday();
    if (!formData.lossDate) {
      newErrors.lossDate = `Η ημερομηνία απώλειας είναι υποχρεωτική. Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}`;
    } else {
      const d = new Date(formData.lossDate);
      if (isNaN(d.getTime()) || d < new Date(minDate) || d > new Date(maxDate)) {
        newErrors.lossDate = `Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}`;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const getMissingFieldsTooltip = () => {
    const missingFields = [];
    
    if (!formData.area.trim()) {
      missingFields.push("Τοποθεσία");
    }
    if (!formData.postalCode.trim()) {
      missingFields.push("Ταχυδρομικός Κώδικας");
    }
    
    const minDate = isoNDaysAgo(14);
    const maxDate = isoToday();
    if (!formData.lossDate) {
      missingFields.push("Ημερομηνία Απώλειας");
    } else {
      const d = new Date(formData.lossDate);
      if (isNaN(d.getTime()) || d < new Date(minDate) || d > new Date(maxDate)) {
        missingFields.push("Έγκυρη Ημερομηνία Απώλειας");
      }
    }
    
    if (missingFields.length === 0) {
      return "";
    }
    return `Συμπληρώστε τα υποχρεωτικά πεδία *`;
  };

  const isFormValid = () => {
    return !errors.area && !errors.postalCode && !errors.lossDate && 
           formData.area.trim() && formData.postalCode.trim() && formData.lossDate;
  };

  const handleSubmitForm = async (e, saveType = "final") => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }
    const storedPetData = sessionStorage.getItem("currentPetForDeclaration");
    let petDetails = {};
    
    if (storedPetData) {
        petDetails = JSON.parse(storedPetData);
    }
    
    try {

      // 2. Fetch the full pet record to guarantee we have the Owner's AFM
      let finalOwnerAFM = petDetails.ownerAFM; 

      // If AFM is missing in session storage, fetch it from DB using the ID
      if (!finalOwnerAFM && petDetails.petId) {
          const petRes = await fetch(`http://localhost:3001/petRecords/${petDetails.petId}`);
          if (petRes.ok) {
              const fullPetData = await petRes.json();
              finalOwnerAFM = fullPetData.ownerAFM; // Get the authoritative AFM
          }
      }

      if (!finalOwnerAFM) {
          throw new Error("Could not find Owner AFM for this pet.");
      }

      // ============================================================
      // 1. CREATE ENTRY IN LOSTPETS TABLE FIRST (when final submit)
      // ============================================================
      
      if (saveType === "final") {
        
        // Fetch the full pet record to get the stored photo
        let petPhoto = "";
        if (petDetails.petId) {
          try {
            const petRes = await fetch(`http://localhost:3001/petRecords/${petDetails.petId}`);
            if (petRes.ok) {
              const fullPetData = await petRes.json();
              petPhoto = fullPetData.photo || "";
            }
          } catch (err) {
            console.error(" Error fetching pet photo:", err);
          }
        }

        // Use new photo if uploaded, otherwise use photo from petRecord
        const photoToUse = formData.recentPhoto ? formData.recentPhotoPreview : petPhoto;

        const lostPet = {
          id: `lost-${Date.now()}`, // Generate unique ID for each lost report
          petId: petDetails.petId, // Store the original pet ID as reference
          name: petDetails.petName || "",
          type: petDetails.petType || "",
          gender: petDetails.gender || "",
          microchip: petDetails.microchip || "",
          area: formData.area,
          date: formData.lossDate,
          image: photoToUse,
          details: formData.extraInfo || "",
          postalCode: formData.postalCode,
          ownerAFM: finalOwnerAFM,
          status: "lost",
          createdAt: new Date().toISOString()
        };
        
        const lostPetsResponse = await fetch("http://localhost:3001/lostPets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(lostPet)
        });
        
        if (!lostPetsResponse.ok) {
          const errorText = await lostPetsResponse.text();
          throw new Error("Failed to add pet to lost pets");
        }
      }

      // ============================================================
      // 2. CREATE DECLARATION RECORD (AFTER lostPets)
      // ============================================================
      const declaration = {
        id: `decl-${Date.now()}`,
        ownerId: finalOwnerAFM,
        petId: petDetails.petId || null,
        petName: petDetails.petName || "",
        petType: petDetails.petType || "",
        microchip: petDetails.microchip || "",
        declarationType: "loss",
        area: formData.area,
        postalCode: formData.postalCode,
        declarationDate: formData.lossDate,
        description: formData.extraInfo,
        status: saveType === "temp" ? "draft" : "active",
        submittedBy: "vet", // Mark as submitted by vet
        vetName: `${user.firstName} ${user.lastName}`,
        vetGender: user.gender,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const response = await fetch("http://localhost:3001/petDeclarations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(declaration)
      });

      if (!response.ok) throw new Error("Failed to submit declaration");

      // Update the pet record with the declaration type if one was being viewed
      if (saveType === "final") {
        const petData = sessionStorage.getItem("currentPetForDeclaration");
        if (petData) {
          const { petId } = JSON.parse(petData);
          try {
            const petResponse = await fetch(`http://localhost:3001/petRecords/${petId}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                lastDeclarationType: "lost",
                lastDeclarationDate: new Date().toISOString()
              })
            });
            if (petResponse.ok) {
              sessionStorage.removeItem("currentPetForDeclaration");
            }
          } catch (err) {
            console.error("Error updating pet record:", err);
          }
        }

        // --- NEW: SEND NOTIFICATION TO OWNER ---
        const article = user?.gender === 'female' ? 'Η' : 'Ο';
        await createOwnerNotification(
            finalOwnerAFM, 
            petDetails.petName, 
            "lost-pet", 
            `Η δήλωση απώλειας για το κατοικίδιο ${petDetails.petName} καταχωρήθηκε επιτυχώς από τον κτηνίατρο ${user.firstName} ${user.lastName}.`
        );
      }

      // Show success message
      if (saveType === "temp") {
        setSubmittedMessage("Η δήλωση αποθηκεύθηκε προσωρινά!");
      } else {
        setSubmittedMessage("Η δήλωση υποβλήθηκε επιτυχώς!");
      }
      setSubmitted(true);
      
      // Auto-close after 3 seconds and go back
      setTimeout(() => {
        setSubmitted(false);
        navigate("/pet-record", { state: { preserveSearch: true } });
      }, 3000);
    } catch (error) {
      console.error("Error submitting declaration:", error);
      setErrors({ submit: "Αποτυχία υποβολής. Προσπαθήστε ξανά." });
    }
  };

  const handleBackClick = () => {
    navigate("/pet-record", { state: { preserveSearch: true } });
  };

  if (loading || !user) {
    return <div>Φόρτωση...</div>;
  }

  return (
    <div className="PetDeclarations-container">
      <Breadcrumbs />
      <h1>Δήλωση Απώλειας Κατοικιδίου</h1>
       <button 
                  onClick={() => navigate(-1)} 
                  style={{ background: 'none', paddingBottom: '10px', border: 'none', cursor: 'pointer', color: '#666', display: 'flex', alignItems: 'center' }}
                  title="Πίσω"
              >
                  <MdArrowBack size={28} />
              </button>
              

      <div className="PetDeclarations-form-container">
        {submitted ? (
          <div className="PetDeclarations-success">
            <i className="fa-solid fa-circle-check"></i>
            <h2>{submittedMessage}</h2>
            <p>Ανακατεύθυνση στη καταγραφή κατοικιδίου...</p>
          </div>
        ) : (
          <>
            <div className="PetDeclarations-form-header">
              <h2>
                <i className="fa-solid fa-magnifying-glass"></i>
                Δήλωση Απώλειας Κατοικιδίου
              </h2>
            </div>

            <form onSubmit={(e) => handleSubmitForm(e, "final")} className="PetDeclarations-form">
              {/* Location/Area Field with Autocomplete */}
              <div className="PetDeclarations-form-group" ref={locationRef}>
                <label htmlFor="area">Τοποθεσία Απώλειας *</label>
                <div className="PetDeclarations-location-wrapper">
                  <input
                    type="text"
                    id="area"
                    name="area"
                    placeholder="Αναζήτηση τοποθεσίας..."
                    value={formData.area}
                    onChange={handleLocationChange}
                    onFocus={() => locationSuggestions.length > 0 && setShowSuggestions(true)}
                    onBlur={handleBlur}
                    className={errors.area ? "error" : ""}
                    autoComplete="off"
                  />
                  {searchingLocation && (
                    <span className="PetDeclarations-location-loading">
                      <i className="fa-solid fa-spinner fa-spin"></i>
                    </span>
                  )}
                  {showSuggestions && locationSuggestions.length > 0 && (
                    <ul className="PetDeclarations-location-suggestions">
                      {locationSuggestions.map((suggestion, index) => (
                        <li 
                          key={index}
                          onClick={() => handleSelectLocation(suggestion)}
                        >
                          <i className="fa-solid fa-location-dot"></i>
                          <span>{suggestion.display_name}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {errors.area && <span className="PetDeclarations-error">{errors.area} <i className="fa-solid fa-circle-exclamation"></i></span>}
              </div>

              {/* Postal Code Field */}
              <div className="PetDeclarations-form-group">
                <label htmlFor="postalCode">Τ.Κ.*</label>
                <div className="PetDeclarations-location-wrapper">
                  <input
                    type="text"
                    id="postalCode"
                    name="postalCode"
                    placeholder="Τ.Κ."
                    value={formData.postalCode}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    className={errors.postalCode ? "error" : ""}
                    autoComplete="off"
                  />
                </div>
                {errors.postalCode && <span className="PetDeclarations-error">{errors.postalCode} <i className="fa-solid fa-circle-exclamation"></i></span>}
              </div>

              {/* Loss Date Field with DatePicker */}
              <div className="PetDeclarations-form-group">
                <label htmlFor="lossDate">Ημερομηνία Απώλειας*</label>
                <div onBlur={handleDateBlur} tabIndex="0">
                  <DatePicker
                    value={formData.lossDate}
                    onChange={handleDateChange}
                    placeholder="ΗΗ/ΜΜ/ΕΕΕΕ"
                    error={errors.lossDate}
                    minDate={isoNDaysAgo(14)}
                    maxDate={isoToday()}
                  />
                </div>
                {errors.lossDate && <span className="PetDeclarations-error">{errors.lossDate} <i className="fa-solid fa-circle-exclamation"></i></span>}
              </div>

              {/* Extra Information Field (Optional) */}
              <div className="PetDeclarations-form-group">
                <label htmlFor="extraInfo">Επιπλέον Πληροφορίες</label>
                <textarea
                  id="extraInfo"
                  name="extraInfo"
                  value={formData.extraInfo}
                  onChange={handleInputChange}
                  placeholder="Προσθέστε λεπτομέρειες για την απώλεια (π.χ. περιγραφή κολάρου, συμπεριφορά, τελευταία αναφορά)..."
                  rows="4"
                  className="PetDeclarations-textarea"
                />
              </div>

              {/* Recent Photo Upload */}
              <div className="PetDeclarations-form-group">
                <label htmlFor="recentPhoto">Πρόσφατη Φωτογραφία</label>
                <div className="PetDeclarations-upload-area">
                  {!formData.recentPhotoPreview && (
                    <>
                      <input
                        type="file"
                        id="recentPhoto"
                        name="recentPhoto"
                        accept="image/*"
                        onChange={handlePhotoChange}
                        className="PetDeclarations-file-input"
                      />
                      <label htmlFor="recentPhoto" className="PetDeclarations-upload-label">
                        <i className="fa-solid fa-cloud-arrow-up"></i>
                        <span>Κάντε κλικ για να ανεβάσετε φωτογραφία</span>
                      </label>
                    </>
                  )}
                  {formData.recentPhotoPreview && (
                    <div className="PetDeclarations-file-preview">
                      <div className="PetDeclarations-image-preview">
                        <img src={formData.recentPhotoPreview} alt="Preview" />
                      </div>
                      <div className="PetDeclarations-file-info">
                        <div className="PetDeclarations-file-name">
                          <i className="fa-solid fa-file-image"></i> 
                          <span>{formData.recentPhoto?.name || 'Existing Photo'}</span>
                        </div>
                        <button 
                          type="button" 
                          className="PetDeclarations-file-delete"
                          onClick={handleDeletePhoto}
                        >
                          <i className="fa-solid fa-trash"></i>
                          <span>Διαγραφή</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {errors.submit && (
                <div className="PetDeclarations-error-message">
                  {errors.submit}
                </div>
              )}

              <div className="PetDeclarations-form-actions">
                <button
                  type="button"
                  className="PetDeclarations-btn-cancel"
                  onClick={handleBackClick}
                >
                  Ακύρωση
                </button>
                <div
                  className="PetDeclarations-btn-wrapper"
                  title={!isFormValid() ? getMissingFieldsTooltip() : undefined}
                >
                  <button
                    type="button"
                    className="PetDeclarations-btn-temp-save"
                    onClick={(e) => handleSubmitForm(e, "temp")}
                    disabled={!isFormValid()}
                    style={{
                      cursor: isFormValid() ? "pointer" : "not-allowed",
                      opacity: isFormValid() ? 1 : 0.5
                    }}
                  >
                    <i className="fa-solid fa-floppy-disk"></i>
                    Προσωρινή Αποθήκευση
                  </button>
                </div>
                <div
                  className="PetDeclarations-btn-wrapper"
                  title={!isFormValid() ? getMissingFieldsTooltip() : undefined}
                >
                  <button 
                    type="submit" 
                    className="PetDeclarations-btn-submit"
                    disabled={!isFormValid()}
                    style={{
                      cursor: isFormValid() ? "pointer" : "not-allowed",
                      opacity: isFormValid() ? 1 : 0.5
                    }}
                  >
                    <i className="fa-solid fa-paper-plane"></i>
                    Τελική Υποβολή
                  </button>
                </div>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default LostPetDeclaration;