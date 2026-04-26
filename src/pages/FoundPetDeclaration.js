import React, { useState, useEffect, useRef } from "react";
import { MdArrowBack } from "react-icons/md";
import { isoToday, isoNDaysAgo } from "../utils";
import { useNavigate } from "react-router-dom";
import Breadcrumbs from "../components/Breadcrumps";
import DatePicker from "../components/DatePicker";
import "./PetDeclarations.css";

const FoundPetDeclaration = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lossDate, setLossDate] = useState(null);
  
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
    foundDate: "",
    extraInfo: "",
  });

  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState("");

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("mypet_user"));
    if (!storedUser || (storedUser.role !== "vet" && storedUser.role !== "owner")) {
      navigate("/");
      return;
    }
    setUser(storedUser);
    setLoading(false);

    // Fetch the loss date from lostPets or petDeclarations
    const fetchLossDate = async () => {
      try {
        const storedPetData = sessionStorage.getItem("currentPetForDeclaration");
        if (storedPetData) {
          const petDetails = JSON.parse(storedPetData);
          
          // Try to find the loss date from lostPets
          const lostPetsResponse = await fetch("http://localhost:3001/lostPets");
          if (lostPetsResponse.ok) {
            const lostPets = await lostPetsResponse.json();
            const match = lostPets.find(pet => 
              (petDetails.petId && pet.petId === petDetails.petId) || 
              (petDetails.microchip && pet.microchip === petDetails.microchip)
            );
            if (match && match.date) {
              setLossDate(match.date);
              return;
            }
          }

          // If not found in lostPets, try petDeclarations
          const declResponse = await fetch("http://localhost:3001/petDeclarations?status=active");
          if (declResponse.ok) {
            const declarations = await declResponse.json();
            const lossDecl = declarations.find(decl => {
              const isLoss = String(decl.declarationType || "").toLowerCase().includes("loss");
              const matchesPetId = petDetails.petId && decl.petId && String(decl.petId) === String(petDetails.petId);
              const matchesMicrochip = petDetails.microchip && decl.microchip && String(decl.microchip) === String(petDetails.microchip);
              return isLoss && (matchesPetId || matchesMicrochip);
            });
            if (lossDecl && lossDecl.declarationDate) {
              setLossDate(lossDecl.declarationDate);
            }
          }
        }
      } catch (error) {
        console.error("Error fetching loss date:", error);
      }
    };

    fetchLossDate();
  }, [navigate]);

  // --- Helper: Create Notification (Moved here, Top Level) ---
  const createOwnerNotification = async (ownerId, petName, type, details, relatedInfo) => {
    try {
        const article = user?.gender === 'female' ? 'Η' : 'Ο';
      // Resolve owner userId in `users` collection if ownerId looks like a taxId
      let targetUserId = ownerId;
      try {
        const maybeTax = String(ownerId);
        const ures = await fetch(`${"http://localhost:3001"}/users?taxId=${encodeURIComponent(maybeTax)}`);
        if (ures.ok) {
          const users = await ures.json();
          if (Array.isArray(users) && users.length > 0) {
            targetUserId = users[0].id;
          }
        }
      } catch (e) {
        // ignore
      }

      const notification = {
        userId: targetUserId,
            type: type,
            title: "Ενημέρωση από Κτηνίατρο: Βρέθηκε το κατοικίδιό σας!",
            message: `${article} κτηνίατρος ${user.firstName} ${user.lastName} δήλωσε την εύρεση του κατοικιδίου σας ${petName}.`,
            details: details,
            petName: petName,
            // Add specific fields from your DB example
            finderName: `${user.firstName} ${user.lastName}`, // Vet's name
            finderPhone: user.phone, // Vet's phone
            foundDate: formData.foundDate,
            area: formData.area,
            relatedInfo: relatedInfo,
            createdAt: new Date().toISOString(),
            isRead: false,
            actionUrl: "/notifications",
            actionLabel: "Προβολή λεπτομερειών"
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
    setFormData(prev => ({ ...prev, foundDate: date }));
    const minDate = lossDate || isoNDaysAgo(14);
    const maxDate = isoToday();
    if (!date) {
      setErrors(prev => ({ ...prev, foundDate: `Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}` }));
    } else {
      const d = new Date(date);
      if (isNaN(d.getTime()) || d < new Date(minDate) || d > new Date(maxDate)) {
        setErrors(prev => ({ ...prev, foundDate: `Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}` }));
      } else if (errors.foundDate) {
        setErrors(prev => ({ ...prev, foundDate: "" }));
      }
    }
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
      case "foundDate":
        if (!value) {
          const minDate =lossDate || isoNDaysAgo(14);
          const maxDate = isoToday();
          error = `Η ημερομηνία εύρεσης είναι υποχρεωτική. Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}`;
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
    const error = validateField("foundDate", formData.foundDate);
    
    setErrors(prev => {
      if (error) {
        return { ...prev, foundDate: error };
      } else {
        const { foundDate: _, ...rest } = prev;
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
    if (!formData.foundDate) {
      newErrors.foundDate = `Η ημερομηνία εύρεσης είναι υποχρεωτική. Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}`;
    } else {
      const d = new Date(formData.foundDate);
      if (isNaN(d.getTime()) || d < new Date(minDate) || d > new Date(maxDate)) {
        newErrors.foundDate = `Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}`;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmitForm = async (e, saveType = "final") => {
    e.preventDefault();
    if (!validateForm()) return;

    // 1. Get Pet and Owner Data
    const storedPetData = sessionStorage.getItem("currentPetForDeclaration");
    let petDetails = {};
    if (storedPetData) {
        petDetails = JSON.parse(storedPetData);
    }

    // Verify Owner AFM
    let finalOwnerAFM = petDetails.ownerAFM;
    if (!finalOwnerAFM && petDetails.petId) {
        const petRes = await fetch(`http://localhost:3001/petRecords/${petDetails.petId}`);
        if (petRes.ok) {
            const fullPetData = await petRes.json();
            finalOwnerAFM = fullPetData.ownerAFM;
        }
    }
    if (!finalOwnerAFM) {
        setErrors({ submit: "Δεν βρέθηκε το ΑΦΜ του ιδιοκτήτη." });
        return;
    }

    try {
        // ============================================================
        // 1. HANDLE "FOUND" DECLARATION (Cleanup from lostPets)
        // ============================================================
        if (saveType === "final") {
          try {
            // A. Remove all matching entries from lostPets table (by petId OR microchip)
            const lostPetsResponse = await fetch("http://localhost:3001/lostPets");
            const lostPets = await lostPetsResponse.json();
            const matches = lostPets.filter(pet => (petDetails.petId && pet.petId === petDetails.petId) || (pet.microchip && pet.microchip === petDetails.microchip));
            for (const lp of matches) {
              try {
                await fetch(`http://localhost:3001/lostPets/${lp.id}`, { method: "DELETE" });
              } catch (e) {
                console.warn("Failed to delete lostPets entry", lp.id, e);
              }
            }
          } catch (err) {
            console.error("Error removing from lostPets:", err);
          }
        }

        // ============================================================
        // 2. Find and Close the EXISTING "Lost" Report
        // ============================================================
        if (saveType === "final") {
          try {
            // Search for ANY active declarations, then close those that represent a 'loss' and match petId OR microchip
            const declRes = await fetch(`http://localhost:3001/petDeclarations?status=active`);
            const decls = await declRes.json();

            const lossDecls = decls.filter(d => {
              const t = String(d.declarationType || "").toLowerCase();
              return t === "loss" || t === "lost" || t.startsWith("loss");
            });

            const toClose = lossDecls.filter(d => {
              const byPetId = petDetails.petId && d.petId && String(d.petId) === String(petDetails.petId);
              const byMicro = petDetails.microchip && d.microchip && String(d.microchip) === String(petDetails.microchip);
              return byPetId || byMicro;
            });

            for (const lossDecl of toClose) {
              try {
                await fetch(`http://localhost:3001/petDeclarations/${lossDecl.id}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ status: "resolved", updatedAt: new Date().toISOString() })
                });
              } catch (e) {
                console.warn("Failed to close declaration", lossDecl.id, e);
              }
            }
          } catch (err) {
            console.error("Error closing existing loss declaration:", err);
          }
        }

        // ============================================================
        // 3. Create the NEW "Found" Report
        // ============================================================
        const declaration = {
            id: `decl-${Date.now()}`,
            ownerId: finalOwnerAFM,
            petId: petDetails.petId || null,
            petName: petDetails.petName || "",
            petType: petDetails.petType || "",
            microchip: petDetails.microchip || "",
            declarationType: "found",
            area: formData.area,
            postalCode: formData.postalCode,
            declarationDate: formData.foundDate,
            description: formData.extraInfo,
            // CHANGE HERE: If Vet finds it, the case is immediately RESOLVED.
            status: saveType === "temp" ? "draft" : "resolved",
            submittedBy: user.role, // Mark as submitted by vet or owner
            ...(user.role === "vet" && {
                vetName: `${user.firstName} ${user.lastName}`,
                vetGender: user.gender,
            }),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        const response = await fetch("http://localhost:3001/petDeclarations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(declaration)
        });

        if (!response.ok) throw new Error("Failed to submit declaration");

        // ============================================================
        // 4. Update the Pet Record (For Buttons)
        // ============================================================
        if (saveType === "final" && petDetails.petId) {
            await fetch(`http://localhost:3001/petRecords/${petDetails.petId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    lastDeclarationType: "found",
                    lastDeclarationDate: new Date().toISOString()
                })
            });
            sessionStorage.removeItem("currentPetForDeclaration");
        }

        // ============================================================
        // 5. Send Notification to Owner (NEW)
        // ============================================================
        if (saveType === "final") {
            const article = user?.gender === 'female' ? 'Η' : 'Ο';
            await createOwnerNotification(
                finalOwnerAFM,
                petDetails.petName,
                "pet-found",
                `${article} κτηνίατρος ${user.firstName} ${user.lastName} δήλωσε ότι βρέθηκε το κατοικίδιο σας ${petDetails.petName} στην περιοχή ${formData.area}.`,
                {
                    petName: petDetails.petName,
                    foundDate: formData.foundDate,
                    foundLocation: formData.area
                }
            );
        }

        // 6. Finish
        setSubmittedMessage("Η δήλωση υποβλήθηκε και η απώλεια τακτοποιήθηκε!");
        setSubmitted(true);

        setTimeout(() => {
            setSubmitted(false);
            navigate("/pet-record", { state: { preserveSearch: true } });
        }, 3000);

    } catch (error) {
        console.error("Error submitting form:", error);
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
      <h1>Δήλωση Εύρεσης Κατοικιδίου</h1>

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
            <p>Ανακατεύθυνση στη καταγραφή κατοικιδίων...</p>
          </div>
        ) : (
          <>
            <div className="PetDeclarations-form-header">
              <h2>
                <i className="fa-solid fa-heart"></i>
                Δήλωση Εύρεσης Κατοικιδίου
              </h2>
            </div>

            <form onSubmit={(e) => handleSubmitForm(e, "final")} className="PetDeclarations-form">
              {/* Location/Area Field with Autocomplete */}
              <div className="PetDeclarations-form-group" ref={locationRef}>
                <label htmlFor="area">Τοποθεσία Εύρεσης *</label>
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
                {errors.area && (
                  <span className="PetDeclarations-error">
                    <i className="fa-solid fa-exclamation-triangle"></i>
                    {errors.area}
                  </span>
                )}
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
                {errors.postalCode && (
                  <span className="PetDeclarations-error">
                    <i className="fa-solid fa-exclamation-triangle"></i>
                    {errors.postalCode}
                  </span>
                )}
              </div>

              {/* Found Date Field with DatePicker */}
              <div className="PetDeclarations-form-group">
                <label htmlFor="foundDate">Ημερομηνία Εύρεσης*</label>
                <div onBlur={handleDateBlur} tabIndex="0">
                  <DatePicker
                    value={formData.foundDate}
                    onChange={handleDateChange}
                    placeholder="ΗΗ/ΜΜ/ΕΕΕΕ"
                    error={errors.foundDate}
                    minDate={lossDate || isoNDaysAgo(14)}
                    maxDate={isoToday()}
                  />
                </div>
                {errors.foundDate && (
                  <span className="PetDeclarations-error">
                    <i className="fa-solid fa-exclamation-triangle"></i>
                    {errors.foundDate}
                  </span>
                )}
              </div>

              {/* Extra Information Field (Optional) */}
              <div className="PetDeclarations-form-group">
                <label htmlFor="extraInfo">Επιπλέον Πληροφορίες</label>
                <textarea
                  id="extraInfo"
                  name="extraInfo"
                  value={formData.extraInfo}
                  onChange={handleInputChange}
                  placeholder="Προσθέστε λεπτομέρειες για την εύρεση (π.χ. πού ήταν το ζώο, κατάσταση, άλλα χαρακτηριστικά)..."
                  rows="4"
                  className="PetDeclarations-textarea"
                />
              </div>

              <div className="PetDeclarations-form-actions">
                <button
                  type="button"
                  className="PetDeclarations-btn-cancel"
                  onClick={handleBackClick}
                >
                  Ακύρωση
                </button>
                <button
                  type="button"
                  className="PetDeclarations-btn-temp-save"
                  onClick={(e) => handleSubmitForm(e, "temp")}
                >
                  <i className="fa-solid fa-floppy-disk"></i>
                  Προσωρινή Αποθήκευση
                </button>
                <button type="submit" className="PetDeclarations-btn-submit">
                  <i className="fa-solid fa-paper-plane"></i>
                  Τελική Υποβολή
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default FoundPetDeclaration;