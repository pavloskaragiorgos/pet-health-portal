import { useState, useEffect, useRef } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import DatePicker from "../components/DatePicker";
import { isoToday, isoNDaysAgo } from "../utils";
import Breadcrumbs from "../components/Breadcrumps";
import CountryCodeSelector from "../components/CountryCodeSelector";
import { MdArrowBack } from "react-icons/md";

import "./FoundPetReport.css";

const FoundPetReport = () => {
  const { petId } = useParams();
  const navigate = useNavigate();
  const [pet, setPet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  
  // Location autocomplete
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchingLocation, setSearchingLocation] = useState(false);
  const locationRef = useRef(null);
  const debounceRef = useRef(null);
  
  // Image preview
  const [imagePreview, setImagePreview] = useState(null);
  
  // Form data
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    countryCode: "+30",
    phone: "",
    email: "",
    location: "",
    postalCode: "",
    foundDate: "",
    photo: null
  });

  // Form errors
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (petId) {
      fetchPet();
    }
  }, [petId]);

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

  const fetchPet = async () => {
    try {
      console.log("Fetching pet with ID:", petId);
      const response = await fetch("http://localhost:3001/lostPets");
      if (!response.ok) {
        console.error("Failed to fetch pets, status:", response.status);
        setLoading(false);
        return;
      }
      const data = await response.json();
      console.log("Fetched pets:", data);
      const foundPet = data.find(pet => String(pet.id) === String(petId));
      console.log("Found pet:", foundPet);
      if (foundPet) {
        // Also fetch the lost declaration for this pet
        try {
          const declarationsResponse = await fetch("http://localhost:3001/petDeclarations");
          const declarations = await declarationsResponse.json();
          const lossDeclaration = declarations.find(
            d => d.declarationType === "loss" && 
                 String(d.petId) === String(foundPet.petId) && 
                 d.status === "active"
          );
          setPet({
            ...foundPet,
            lostDeclaration: lossDeclaration || null
          });
        } catch (error) {
          console.error("Error fetching declaration:", error);
          setPet(foundPet);
        }
      } else {
        console.error("Pet not found in data");
      }
      setLoading(false);
    } catch (error) {
      console.error("Error fetching pet:", error);
      setLoading(false);
    }
  };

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
      location: value
    }));
    
    if (errors.location) {
      setErrors(prev => ({ ...prev, location: "" }));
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
      location: displayName,
      postalCode: postcode || prev.postalCode
    }));
    setShowSuggestions(false);
    setLocationSuggestions([]);
    
    if (errors.location) {
      setErrors(prev => ({ ...prev, location: "" }));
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

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({
        ...prev,
        photo: file
      }));
      // Create image preview URL
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);
      
      if (errors.photo) {
        setErrors(prev => ({
          ...prev,
          photo: ""
        }));
      }
    }
  };

  // Convert file to Base64
  const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = error => reject(error);
    });
  };

  const handleRemovePhoto = () => {
    // Revoke the object URL to free memory
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setFormData(prev => ({ ...prev, photo: null }));
    setImagePreview(null);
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
        if (value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          error = "Εισάγετε έγκυρη διεύθυνση email";
        }
        break;
      case "phone":
        if (!value.trim()) {
          error = "Το κινητό είναι υποχρεωτικό";
        } else if (!/^\d{10}$/.test(value.replace(/\s/g, ""))) {
          error = "Εισάγετε έγκυρο αριθμό κινητού";
        }
        break;
      case "location":
        if (!value.trim()) {
          error = "Η τοποθεσία είναι υποχρεωτική";
        }
        break;
      case "postalCode":
        if (!value.trim()) {
          error = "Ο Τ.Κ. είναι υποχρεωτικός";
        }
        break;
      case "foundDate":
        if (!value) {
          const minDate = isoNDaysAgo(14);
          const maxDate = isoToday();
          error = `Η ημερομηνία είναι υποχρεωτική. Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}`;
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

    if (!formData.email.trim() && formData.email.trim() !== "") {
      // email is optional, but if provided must be valid
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        newErrors.email = "Εισάγετε έγκυρη διεύθυνση email";
      }
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Το κινητό είναι υποχρεωτικό";
    } else if (!/^\d{10}$/.test(formData.phone.replace(/\s/g, ""))) {
      newErrors.phone = "Εισάγετε έγκυρο αριθμό κινητού";
    }

    if (!formData.location.trim()) {
      newErrors.location = "Η τοποθεσία είναι υποχρεωτική";
    }

    if (!formData.postalCode.trim()) {
      newErrors.postalCode = "Ο Τ.Κ. είναι υποχρεωτικός";
    }

    const minDate = pet?.date || isoNDaysAgo(14);
    const maxDate = isoToday();
    if (!formData.foundDate) {
      newErrors.foundDate = `Η ημερομηνία είναι υποχρεωτική. Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}`;
    } else {
      const d = new Date(formData.foundDate);
      if (isNaN(d.getTime()) || d < new Date(minDate) || d > new Date(maxDate)) {
        newErrors.foundDate = `Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}`;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (validateForm()) {
      try {
        // Prepare data without the image
        const reportData = {
          petId: parseInt(petId),
          firstName: formData.firstName,
          lastName: formData.lastName,
          phone: formData.phone,
          phoneCountryCode: formData.countryCode,
          email: formData.email,
          location: formData.location,
          postalCode: formData.postalCode,
          foundDate: formData.foundDate,
          submittedAt: new Date().toISOString()
        };

        const response = await fetch("http://localhost:3001/foundPetReports", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(reportData)
        });

        if (!response.ok) {
          throw new Error("Failed to submit report");
        }

        const foundReport = await response.json();

        // Convert image to Base64 if available
        let photoBase64 = null;
        if (formData.photo) {
          try {
            photoBase64 = await fileToBase64(formData.photo);
          } catch (photoError) {
            console.warn("Could not convert photo to Base64:", photoError);
          }
        }

        // Fetch pet declarations to find the owner of this lost pet
        if (pet) {
          try {
            const declarationsResponse = await fetch("http://localhost:3001/petDeclarations");
            const declarations = await declarationsResponse.json();
            
            // Find the active loss declaration for this pet
            const lossDeclaration = declarations.find(
              d => d.petId === pet.petId && d.declarationType === "loss" && d.status === "active"
            );

            if (lossDeclaration) {
              // Fetch users to find the actual user ID by taxId
              const usersResponse = await fetch("http://localhost:3001/users");
              const users = await usersResponse.json();
              const owner = users.find(u => u.taxId === lossDeclaration.ownerId);
              
              if (owner) {
                // Use correct Greek article based on pet gender
                const genderArticle = pet.gender && pet.gender.toLowerCase() === "female" ? "την" : "τον";
                
                const notificationData = {
                  userId: owner.id, // Use the actual user ID, not taxId
                  type: "pet-found",
                  title: `Βρέθηκε το κατοικίδιό σας!`,
                  message: `Κάποιος νομίζει ότι βρήκε ${genderArticle} ${pet.name} σας`,
                  details: `Ο/Η ${formData.firstName} ${formData.lastName} νομίζει ότι βρήκε το κατοικίδιό σας. Παρακαλώ ελέγξτε τις λεπτομέρειες και επιβεβαιώστε εάν πρόκειται για το κατοικίδιό σας.`,
                  petName: pet.name,
                  finderName: `${formData.firstName} ${formData.lastName}`,
                  finderPhone: formData.phone,
                  finderEmail: formData.email,
                  foundDate: formData.foundDate,
                  area: formData.location,
                  description: formData.description || "",
                  postalCode: formData.postalCode || "",
                  relatedInfo: {
                    "petName": pet.name,
                    "finderName": `${formData.firstName} ${formData.lastName}`,
                    "finderPhone": formData.phone,
                    "finderEmail": formData.email,
                    "foundDate": formData.foundDate,
                    "foundLocation": formData.location
                  },
                  petId: pet.id,
                  petDeclarationId: lossDeclaration.id,
                  foundReportId: foundReport.id,
                  photo: photoBase64, // Use Base64 image instead of blob URL
                  actionUrl: "/notifications",
                  actionLabel: "Προβολή λεπτομερειών",
                  isRead: false,
                  createdAt: new Date().toISOString()
                };

                const notificationResponse = await fetch("http://localhost:3001/notifications", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json"
                  },
                  body: JSON.stringify(notificationData)
                });

                if (!notificationResponse.ok) {
                  console.warn("Failed to create notification, but report was saved");
                }
              }
            }
          } catch (declarationError) {
            console.warn("Could not fetch pet declarations for notification:", declarationError);
          }
        }

        console.log("Report saved successfully");
        setSubmitted(true);
        
        // Redirect after 3 seconds
        setTimeout(() => {
          navigate("/lost-pets");
        }, 3000);
      } catch (error) {
        console.error("Error submitting report:", error);
        alert("Υπήρξε πρόβλημα κατά την αποθήκευση. Παρακαλώ δοκιμάστε ξανά.");
      }
    }
  };

  const handleClear = () => {
    setFormData({
      firstName: "",
      lastName: "",
      phone: "",
      email: "",
      location: "",
      postalCode: "",
      foundDate: "",
      photo: null
    });
    setErrors({});
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
      setImagePreview(null);
    }
  };

  if (loading) {
    return <div className="FoundPet-loading">Φόρτωση...</div>;
  }

  if (!pet) {
    return <div className="FoundPet-loading">Το ζώο δεν βρέθηκε</div>;
  }

  if (submitted) {
    return (
      <div className="FoundPet-page">
        <div className="FoundPet-success">
          <i className="fa-solid fa-circle-check"></i>
          <h2>Η αναφορά υποβλήθηκε επιτυχώς!</h2>
          <p>Θα ενημερωθεί ο ιδιοκτήτης του ζώου.</p>
          <p>Ανακατεύθυνση στην πλατφόρμα...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="FoundPet-page">
      <Breadcrumbs />

      {/* Header */}
      <header className="FoundPet-header">
        <div className="FoundPet-header-content">
          <div className="FoundPet-header-text">
            <h1>Πλατφόρμα Χαμένων Κατοικιδίων</h1>
          </div>
        </div>
      </header>
         <button 
            onClick={() => navigate(-1)} 
            style={{ background: 'none', paddingBottom: '15px', border: 'none', cursor: 'pointer', color: '#666', display: 'flex', alignItems: 'center' }}
            title="Πίσω"
        >
            <MdArrowBack size={28} />
        </button>

      {/* Pet Info Table */}
      <div className="FoundPet-info-table">
        <div className="FoundPet-info-row">
          <div className="FoundPet-info-cell">
            <span className="FoundPet-info-label">Φωτογραφία Ζώου</span>
            <div className="FoundPet-info-photo">
              {pet.image ? (
                <img src={pet.image} alt={pet.name} />
              ) : (
                <span>Χωρίς φωτογραφία</span>
              )}
            </div>
          </div>
          <div className="FoundPet-info-cell">
            <span className="FoundPet-info-label">Όνομα Ζώου</span>
            <span className="FoundPet-info-value">{pet.name}</span>
          </div>
          <div className="FoundPet-info-cell">
            <span className="FoundPet-info-label">Περιοχή</span>
            <span className="FoundPet-info-value">{pet.area}</span>
          </div>
        </div>
        <div className="FoundPet-info-row">
          <div className="FoundPet-info-cell">
            <span className="FoundPet-info-label">Φύλο/Είδος</span>
            <span className="FoundPet-info-value">{pet.gender} / {pet.type}</span>
          </div>
          <div className="FoundPet-info-cell">
            <span className="FoundPet-info-label">Ημερομηνία Απώλειας</span>
            <span className="FoundPet-info-value">{pet.date}</span>
          </div>
          <div className="FoundPet-info-cell">
            <span className="FoundPet-info-label">Λοιπές Πληροφορίες</span>
            <span className="FoundPet-info-value">{pet.details}</span>
          </div>
        </div>
        <div className="FoundPet-info-row">
          <div className="FoundPet-info-cell">
            <span className="FoundPet-info-label">Κωδικός Microchip</span>
            <span className="FoundPet-info-value">{pet.microchip}</span>
          </div>
        </div>
      </div>

      {/* Form */}
      <form className="FoundPet-form" onSubmit={handleSubmit}>
        {/* Finder Details Section */}
        <div className="FoundPet-form-section">
          <h3>Στοιχεία Ευρέτη:</h3>
          
          <div className="FoundPet-form-group">
            <label htmlFor="firstName">Όνομα*</label>
            <input
              type="text"
              id="firstName"
              name="firstName"
              placeholder="Όνομα"
              value={formData.firstName}
              onChange={handleInputChange}
              onBlur={handleBlur}
              className={errors.firstName ? "error" : ""}
            />
            {errors.firstName && <span className="FoundPet-error"><i className="fa-solid fa-exclamation-triangle"></i>{errors.firstName}</span>}
          </div>

          <div className="FoundPet-form-group">
            <label htmlFor="lastName">Επώνυμο*</label>
            <input
              type="text"
              id="lastName"
              name="lastName"
              placeholder="Επώνυμο"
              value={formData.lastName}
              onChange={handleInputChange}
              onBlur={handleBlur}
              className={errors.lastName ? "error" : ""}
            />
            {errors.lastName && <span className="FoundPet-error"><i className="fa-solid fa-exclamation-triangle"></i>{errors.lastName}</span>}
          </div>

          <div className="FoundPet-form-group">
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
            {errors.phone && <span className="FoundPet-error"><i className="fa-solid fa-exclamation-triangle"></i>{errors.phone}</span>}
          </div>

          <div className="FoundPet-form-group">
            <label htmlFor="email">email</label>
            <input
              type="email"
              id="email"
              name="email"
              placeholder="email"
              value={formData.email}
              onChange={handleInputChange}
              onBlur={handleBlur}
              className={errors.email ? "error" : ""}
            />
            {errors.email && <span className="FoundPet-error"><i className="fa-solid fa-exclamation-triangle"></i>{errors.email}</span>}
          </div>
        </div>

        {/* Finding Details Section */}
        <div className="FoundPet-form-section">
          <h3>Στοιχεία Εύρεσης:</h3>
          
          <div className="FoundPet-form-group" ref={locationRef}>
            <label htmlFor="location">Τοποθεσία Εύρεσης*</label>
            <div className="FoundPet-location-wrapper">
              <input
                type="text"
                id="location"
                name="location"
                placeholder="Αναζήτηση τοποθεσίας..."
                value={formData.location}
                onChange={handleLocationChange}
                onFocus={() => locationSuggestions.length > 0 && setShowSuggestions(true)}
                onBlur={handleBlur}
                className={errors.location ? "error" : ""}
                autoComplete="off"
              />
              {searchingLocation && (
                <span className="FoundPet-location-loading">
                  <i className="fa-solid fa-spinner fa-spin"></i>
                </span>
              )}
              {showSuggestions && locationSuggestions.length > 0 && (
                <ul className="FoundPet-location-suggestions">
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
            {errors.location && <span className="FoundPet-error"><i className="fa-solid fa-exclamation-triangle"></i>{errors.location}</span>}
          </div>

          <div className="FoundPet-form-group">
            <label htmlFor="postalCode">Τ.Κ.*</label>
            <input
              type="text"
              id="postalCode"
              name="postalCode"
              placeholder="Τ.Κ."
              value={formData.postalCode}
              onChange={handleInputChange}
              onBlur={handleBlur}
              className={errors.postalCode ? "error" : ""}
            />
            {errors.postalCode && <span className="FoundPet-error"><i className="fa-solid fa-exclamation-triangle"></i>{errors.postalCode}</span>}
          </div>

          <div className="FoundPet-form-group">
            <label>Ημερομηνία Εύρεσης*</label>
            <DatePicker
              value={formData.foundDate}
              onChange={(date) => {
                setFormData(prev => ({ ...prev, foundDate: date }));
                if (errors.foundDate) {
                  setErrors(prev => ({ ...prev, foundDate: "" }));
                }
              }}
              error={errors.foundDate}
              minDate={pet?.date || isoNDaysAgo(14)}
              maxDate={isoToday()}
            />
            {errors.foundDate && <span className="FoundPet-error"><i className="fa-solid fa-exclamation-triangle"></i>{errors.foundDate}</span>}
          </div>

          <div className="FoundPet-form-group">
            <label htmlFor="photo">Φωτογραφία Ζώου</label>
            <div className="FoundPet-upload-area">
              {!formData.photo && (
                <>
                  <input
                    type="file"
                    id="photo"
                    name="photo"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="FoundPet-file-input"
                  />
                  <label htmlFor="photo" className="FoundPet-upload-label" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "10px" }}>
                    <i className="fa-solid fa-cloud-arrow-up" style={{ fontSize: "32px" }}></i>
                    <span style={{ textAlign: "center" }}>Κάντε κλικ για να ανεβάσετε φωτογραφία</span>
                  </label>
                </>
              )}
              {formData.photo && imagePreview && (
                <div className="FoundPet-file-preview">
                  <div className="FoundPet-image-preview">
                    <img src={imagePreview} alt="Preview" />
                  </div>
                  <div className="FoundPet-file-info">
                    <div className="FoundPet-file-name">
                      <i className="fa-solid fa-file-image"></i> 
                      <span>{formData.photo.name}</span>
                    </div>
                    <button 
                      type="button" 
                      className="FoundPet-file-delete"
                      onClick={handleRemovePhoto}
                    >
                      <i className="fa-solid fa-trash"></i>
                      <span>Διαγραφή</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="FoundPet-form-actions">
          <button type="button" className="FoundPet-btn-clear" onClick={handleClear}>
            Εκκαθάριση Αλλαγών <i className="fa-solid fa-trash"></i>
          </button>
          <button type="submit" className="FoundPet-btn-submit">
            Υποβολή Αναφοράς
          </button>
        </div>
      </form>
    </div>
  );
};

export default FoundPetReport;
