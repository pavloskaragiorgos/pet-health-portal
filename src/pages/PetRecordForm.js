import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { MdOutlineSaveAs } from "react-icons/md";
import { MdDeleteForever, MdModeEdit, MdUndo, MdAdd, MdClose } from "react-icons/md"; 
import { CiCirclePlus } from "react-icons/ci";
import "./PetRecordForm.css";
import Breadcrumbs from "../components/Breadcrumps";
import DatePicker from "../components/DatePicker";
import CountryCodeSelector from "../components/CountryCodeSelector";
import AlertModal from "../components/AlertModal";

const breedsBySpecies = {
  "Σκύλος": [
    "Αγγλικό Κόκερ Σπάνιελ",
    "Αλάσκαν Μάλαμουτ",
    "Αυστραλιανός Ποιμενικός",
    "Βελγικός Ποιμενικός Μαλινουά",
    "Γαλλικό Μπουλντόγκ",
    "Γερμανικό Σπίτς (Μεσαίο)",
    "Γκόλντεν Ριτρίβερ",
    "Γουέστ Χάιλαντ Γουάιτ Τεριέ",
    "Δαλματίας",
    "Ερντέιλ Τεριέ",
    "Ιαπωνικό Ακίτα",
    "Ιαπωνικό Σίμπα Ίνου",
    "Καβαλιέρ Κινγκ Τσαρλς Σπάνιελ",
    "Κανίς / Πουντλ (Τόι)",
    "Λαμπραντόρ Ριτρίβερ",
    "Μαλτέζ",
    "Μπασέ Χάουντ",
    "Μπασέντζι",
    "Μπίγκλ",
    "Μπισόν Φριζέ",
    "Μπολονέζ",
    "Μπόξερ",
    "Μπόρντερ Κόλεϊ",
    "Μπόστον Τεριέ",
    "Μπουλντόγκ",
    "Νέας Γης",
    "Ντόμπερμαν",
    "Παγκ",
    "Πάρσον Ράσελ Τεριέ",
    "Ποιμενικός Βέρνης",
    "Πομεράνιαν",
    "Ροτβάιλερ",
    "Σιβηρικό Χάσκι",
    "Σι Τσου",
    "Σταφορντσάιρ Μπουλ Τεριέ",
    "Τσιουάουα"
  ],
  "Γάτα": [
    "Αβησσυνίας",
    "Βεγγάλης",
    "Βιρμανίας",
    "Βρετανική Κοντότριχη",
    "Εξωτική Κοντότριχη",
    "Μέιν Κουν",
    "Νορβηγική Δάσους",
    "Περσική",
    "Ράγκντολ",
    "Ρωσική Μπλε",
    "Σιάμ",
    "Σιβηρίας",
    "Σκωτσέζικη Φολντ",
    "Σφίγγα / Σφυνξ"
  ],
  "Κουνέλι": [
    "Αμερικανικό",
    "Ανγκόρα",
    "Κριός",
    "Λεοντοκέφαλο",
    "Νάνος Ολλανδίας",
    "Πολωνικό",
    "Ρεξ",
    "Φλάνδρας (Γίγαντας)"
  ],
  "Χάμστερ": [
    "Κάμπελ Νάνος",
    "Κινέζικο",
    "Ρομπορόφσκι",
    "Ρωσικό Νάνος (Γουίντερ Γουάιτ)",
    "Συριακό"
  ],
  "Χελώνα": [
    "Ελληνική (Ξηράς)",
    "Κιτρινομάγουλη (Νερού)",
    "Κοκκινομάγουλη (Νερού)",
    "Μεσογειακή / Χέρμαν (Ξηράς)",
    "Ρωσική (Ξηράς)"
  ],
  "Φίδι": [
    "Βασιλικός Πύθωνας",
    "Βασιλικό Φίδι (Kingsnake)",
    "Βόας Σφιγκτήρας",
    "Γαλατόφιδο",
    "Δυτικός Χογκνόουζ",
    "Καλαμπόφιδο"
  ],
  "Παπαγάλος": [
    "Αμαζονίου",
    "Ζακό (Αφρικανικός Γκρίζος)",
    "Κακατού",
    "Κοκατίλ",
    "Κονούρα",
    "Λάβμπερντ",
    "Μακάο",
    "Μπάτζι",
    "Ρινγκνεκ"
  ]
};

const bloodTypesBySpecies = {
  "Σκύλος": ["Άγνωστο", "DEA 1.1+", "DEA 1.1-"],
  "Γάτα": ["Άγνωστο", "Ομάδα A", "Ομάδα Β", "Ομάδα AB", "Ομάδα MIC"],
  "Κουνέλι": ["Άγνωστο", "A", "B", "C", "D", "E"]
};

const additionalDEATypes = ["DEA 3", "DEA 4", "DEA 5", "DEA 6", "DEA 7", "DEA 8"];

const allBreeds = ["Ημίαιμο", ...Object.values(breedsBySpecies).flat().sort()];

const PetRecordForm = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [formData, setFormData] = useState({
    photo: null,
    microchip: "",
    species: "",
    breed: "",
    gender: "",
    age: "",
    ageUnit: "",
    bloodType: "",
    bloodTypeAdditional: [],
    name: "",
    size: "",
    givenbirth: false,
    numberOfbirths: "",
    lifeEventType: "",
    lifeEventDate: "",
    ownerAFM: "",
    ownerCountryCode: "+30",
    ownerPhone: "",
    newOwnerAFM: "",
    newOwnerCountryCode: "+30",
    newOwnerPhone: ""
  });

  const [errors, setErrors] = useState({});
  const [searchMicrochip, setSearchMicrochip] = useState("");
  const [searchError, setSearchError] = useState("");
  const [filteredBreeds, setFilteredBreeds] = useState([]);
  const [showBreedDropdown, setShowBreedDropdown] = useState(false);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [foundPet, setFoundPet] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isTemporarySaved, setIsTemporarySaved] = useState(false);
  
  // AlertModal state
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertType, setAlertType] = useState("info");

  // Helper function to show alerts
  const showAlert = (message, type = "info") => {
    setAlertMessage(message);
    setAlertType(type);
    setAlertOpen(true);
  };

  // Restore search state when returning from declaration pages
  useEffect(() => {
    if (location.state?.preserveSearch) {
      const savedSearch = sessionStorage.getItem("petRecordSearch");
      if (savedSearch) {
        setSearchMicrochip(savedSearch);
        // Auto-search after setting the value
        sessionStorage.setItem("autoSearch", "true");
      }
    }
  }, [location.state?.preserveSearch]);
  // Auto-search when returning from declaration pages
  useEffect(() => {
    if (sessionStorage.getItem("autoSearch") === "true" && searchMicrochip && /^\d{15}$/.test(searchMicrochip)) {
      sessionStorage.removeItem("autoSearch");
      // Trigger search
      handleSearchMicrochip({ preventDefault: () => {} });
    }
  }, [searchMicrochip]);

  const handleInputChange = (e) => {
    const { name, value, type, checked, files } = e.target;
    const inputValue = type === "checkbox" ? checked : type === "file" ? files[0] : value;

    setFormData((prev) => {
      const updated = { ...prev, [name]: inputValue };

      // Reset Breed if Species changes ---
      if (name === "species") {
        updated.breed = ""; 
        //reset blood type too since it depends on species
        updated.bloodType = ""; 
        updated.bloodTypeAdditional = [];
      }

      return updated;
    });

    // Also clear the dropdown list so the old breeds don't linger
    if (name === "species") {
      setFilteredBreeds([]);
      setShowBreedDropdown(false);
    }
  };

  const handleBlur = async (e) => {
    const { name, value } = e.target;

    // standard validation
    validateField(name, value);

    // If the field is 'microchip' and it has the correct format
    if (name === "microchip" && /^\d{15}$/.test(value)) {
      
      // Check the database
      const exists = await checkMicrochipExists(value);

      if (exists) {
        setErrors((prev) => ({
          ...prev,
          microchip: "Το Microchip υπάρχει ήδη στη βάση δεδομένων."
        }));
      }
    }
  };
  const checkMicrochipExists = async (microchipValue) => {
      try {
        const response = await fetch('http://localhost:3001/petRecords?microchip=' + microchipValue);
        const data = await response.json();
        
        // If data array is not empty, the microchip exists
        if (data.length > 0) {
          // EDGE CASE: If we are editing a draft, the DB will find OURSELVES.
          // We only count it as a "duplicate" if the ID found is DIFFERENT from our current ID.
          if (foundPet && foundPet.id === data[0].id) {
              return false; // It's me, not a duplicate
          }
          return true; // It's someone else
        }
        return false;
      } catch (error) {
        console.error("Error checking microchip:", error);
        return false;
      }
    };
  const validateField = (name, value) => {
    const newErrors = { ...errors };

    switch (name) {
      case "microchip":
        if (value && !/^\d{15}$/.test(value)) {
          const microchipDigits = value.replace(/\D/g, '').length;
          newErrors.microchip = 'Το Microchip πρέπει να έχει 15 ψηφία (δώσατε ' + microchipDigits + ')';
        } else {
          delete newErrors.microchip;
        }
        break;
      case "breed":
        if (!value) {
          newErrors.breed = "Υποχρεωτικό πεδίο";
        } else {
          delete newErrors.breed;
        }
        break;
      case "species":
        if (!value) {
          newErrors.species = "Υποχρεωτικό πεδίο";
        } else {
          delete newErrors.species;
        }
        break;
      case "gender":
        if (!value) {
          newErrors.gender = "Υποχρεωτικό πεδίο";
        } else {
          delete newErrors.gender;
        }
        break;
      case "age":
        if (!value) {
          newErrors.age = "Υποχρεωτικό πεδίο";
        } else {
          delete newErrors.age;
        }
        break;
      case "bloodType":
        if (!value) {
          newErrors.bloodType = "Υποχρεωτικό πεδίο";
        } else {
          delete newErrors.bloodType;
        }
        break;
      case "name":
        if (!value) {
          newErrors.name = "Υποχρεωτικό πεδίο";
        } else {
          delete newErrors.name;
        }
        break;
      case "size":
        if (!value) {
          newErrors.size = "Υποχρεωτικό πεδίο";
        } else {
          delete newErrors.size;
        }
        break;
      case "ownerAFM":
        if (value && !/^\d{9}$/.test(value)) {
          const afmDigits = value.replace(/\D/g, '').length;
          newErrors.ownerAFM = 'Το ΑΦΜ πρέπει να έχει 9 ψηφία (δώσατε ' + afmDigits + ')';
        } else {
          delete newErrors.ownerAFM;
        }
        break;
      case "ownerPhone":
        if (value && !/^\d{10}$/.test(value)) {
          const phoneDigits = value.replace(/\D/g, '').length;
          newErrors.ownerPhone = 'Το τηλέφωνο πρέπει να έχει 10 ψηφία (δώσατε ' + phoneDigits + ')';
        } else {
          delete newErrors.ownerPhone;
        }
        break;
      case "newOwnerAFM":
        if (value && !/^\d{9}$/.test(value)) {
          const newAfmDigits = value.replace(/\D/g, '').length;
          newErrors.newOwnerAFM = 'Το ΑΦΜ πρέπει να έχει 9 ψηφία (δώσατε ' + newAfmDigits + ')';
        } else {
          delete newErrors.newOwnerAFM;
        }
        break;
      case "newOwnerPhone":
        if (value && !/^\d{10}$/.test(value)) {
          const newPhoneDigits = value.replace(/\D/g, '').length;
          newErrors.newOwnerPhone = 'Το τηλέφωνο πρέπει να έχει 10 ψηφία (δώσατε ' + newPhoneDigits + ')';
        } else {
          delete newErrors.newOwnerPhone;
        }
        break;
      case "numberOfbirths":
      if (formData.givenbirth) {
        if (!value) {
            newErrors.numberOfbirths = "Υποχρεωτικό πεδίο";
        } else if (Number(value) < 1 || Number(value) > 40) {
          newErrors.numberOfbirths = " Πλήθος γεννήσεων: 1-40";
        } else if (isEditing && foundPet && foundPet?.numberOfbirths) {
             // If new value is LESS than old value, show error
             if (Number(value) < Number(foundPet?.numberOfbirths)) {
                newErrors.numberOfbirths = 'Ο αριθμός δεν μπορεί να μειωθεί (Τρέχον: ' + foundPet?.numberOfbirths + ')';
             } else {
                delete newErrors.numberOfbirths;
             }
        }else {
          delete newErrors.numberOfbirths;
        }
      } else {
          // If checkbox is unchecked, clear any errors
          delete newErrors.numberOfbirths;
      }
      break;
      default:
        break;
    }

    setErrors(newErrors);
  };
 const isFormChanged = () => {
    if (!foundPet) return false;

    // Helper to safely compare values
    const normalize = (val) => String(val || "").trim();

    // --- STANDARD FIELDS ---
    const isNameChanged = normalize(formData.name) !== normalize(foundPet.name);
    const isSpeciesChanged = normalize(formData.species) !== normalize(foundPet.species);
    const isBreedChanged = normalize(formData.breed) !== normalize(foundPet.breed);
    const isGenderChanged = normalize(formData.gender) !== normalize(foundPet.gender);
    const isAgeChanged = normalize(formData.age) !== normalize(foundPet.age);
    const isAgeUnitChanged = normalize(formData.ageUnit) !== normalize(foundPet.ageUnit);
    const isBloodTypeChanged = normalize(formData.bloodType) !== normalize(foundPet.bloodType);
    const isSizeChanged = normalize(formData.size) !== normalize(foundPet.size);

    // --- COMPLEX FIELDS (Arrays & Booleans) ---
    
    // 1. Compare Arrays (DEA Checkboxes)
    // We create copies (.slice), sort them, and compare as JSON strings
    const currentDEA = (formData.bloodTypeAdditional || []).slice().sort();
    const originalDEA = (foundPet.additionalDEA || []).slice().sort();
    const isDEAChanged = JSON.stringify(currentDEA) !== JSON.stringify(originalDEA);

    // 2. Booleans & Numbers
    const isGivenBirthChanged = formData.givenbirth !== (foundPet.givenbirth || false);
    const isBirthsChanged = Number(formData.numberOfbirths || 0) !== Number(foundPet?.numberOfbirths || 0);
    
    // 3. Photo
    const isPhotoChanged = 
      (typeof formData.photo === 'object' && formData.photo !== null) || 
      (formData.photo === null && foundPet.photo !== null);

    // --- OWNER DETAILS ---
    const formOwnerPhone = formData.ownerPhone ? formData.ownerCountryCode + formData.ownerPhone : "";
    const isOwnerPhoneChanged = normalize(formOwnerPhone) !== normalize(foundPet.ownerPhone);
    const isOwnerAfmChanged = normalize(formData.ownerAFM) !== normalize(foundPet.ownerAFM);

    // --- LIFE EVENTS ---
    const formNewOwnerPhone = formData.newOwnerPhone ? formData.newOwnerCountryCode + formData.newOwnerPhone : "";
    const isNewOwnerPhoneChanged = normalize(formNewOwnerPhone) !== normalize(foundPet.newOwnerPhone);
    const isNewOwnerAfmChanged = normalize(formData.newOwnerAFM) !== normalize(foundPet.newOwnerAFM);
    const isLifeEventChanged = normalize(formData.lifeEventType) !== normalize(foundPet.lifeEventType);

    return (
      isNameChanged || 
      isSpeciesChanged || 
      isBreedChanged || 
      isGenderChanged || 
      isAgeChanged ||
      isAgeUnitChanged ||
      isBloodTypeChanged ||
      isDEAChanged || 
      isSizeChanged || 
      isGivenBirthChanged || 
      isBirthsChanged || 
      isPhotoChanged || 
      isOwnerPhoneChanged || 
      isOwnerAfmChanged || 
      isNewOwnerPhoneChanged || 
      isNewOwnerAfmChanged || 
      isLifeEventChanged
    );
  };
  const fileInputRef = useRef(null);

  const isFormEmpty = () => {
    return (
      !formData.photo &&
      !formData.microchip &&
      !formData.species &&
      !formData.breed &&
      !formData.name &&
      !formData.gender &&
      !formData.age &&
      !formData.bloodType &&
      !formData.ownerAFM &&
      !formData.ownerPhone &&
      !formData.givenbirth 
      // We ignore 'size' and 'ageUnit' here because they have default values ("Μικρό", "χρονών")
    );
  };
  const convertToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const fileReader = new FileReader();
    fileReader.readAsDataURL(file);
    fileReader.onload = () => {
      resolve(fileReader.result);
    };
    fileReader.onerror = (error) => {
      reject(error);
    };
  });
};
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const isDuplicate = await checkMicrochipExists(formData.microchip);
    if (isDuplicate) {
      // Set the error so the red text appears
      setErrors((prev) => ({
        ...prev,
        microchip: "Το Microchip υπάρχει ήδη στη βάση δεδομένων."
      }));
      showAlert("Δεν μπορείτε να αποθηκεύσετε εγγραφή με Microchip που υπάρχει ήδη.", "error");
      return; // <--- STOP THE FUNCTION HERE
    }
    // Validate required fields
    const requiredFields = ["microchip", "species", "breed", "gender", "age", "ageUnit", "bloodType", "name", "size", "ownerAFM", "ownerPhone"];
    const missingFields = requiredFields.filter(field => !formData[field]);
    if (missingFields.length > 0) {
      showAlert('Παρακαλώ συμπληρώστε τα υποχρεωτικά πεδία: ' + missingFields.join(", "), "warning");
      return;
    }

    try {
      // Prepare pet record data
      // let photoBase64 = null;
      let photoBase64 = formData.photo;
      // if (formData.photo) {
      //   photoBase64 = await convertToBase64(formData.photo);
      // }
      if (formData.photo && typeof formData.photo === 'object') {
        photoBase64 = await convertToBase64(formData.photo);
      }
      const petRecord = {
        id: isEditing ? foundPet.id : Date.now().toString(),
        microchip: formData.microchip,
        photo: photoBase64,
        species: formData.species,
        breed: formData.breed,
        name: formData.name,
        gender: formData.gender,
        age: formData.age,
        ageUnit: formData.ageUnit,
        size: formData.size,
        bloodType: formData.bloodType,
        additionalDEA: formData.bloodTypeAdditional || [],
        givenbirth: formData.givenbirth,
        numberOfbirths: formData.givenbirth ? formData.numberOfbirths : null,
        ownerAFM: formData.ownerAFM,
        ownerPhone: formData.ownerCountryCode + formData.ownerPhone,
        ownerPhoneCountryCode: formData.ownerCountryCode,
        lifeEventType: formData.lifeEventType || null,
        lifeEventDate: formData.lifeEventDate || null,
        newOwnerAFM: formData.newOwnerAFM || null,
        newOwnerPhone: formData.newOwnerPhone ? formData.newOwnerCountryCode + formData.newOwnerPhone : null,
        newOwnerPhoneCountryCode: formData.newOwnerCountryCode || null,
        createdAt: isEditing ? foundPet.createdAt : new Date().toISOString()
      };

      // Send to json-server
      const url = isEditing 
        ? 'http://localhost:3001/petRecords/' + foundPet.id 
        : "http://localhost:3001/petRecords";
      
      const method = isEditing ? "PUT" : "POST";

      const response = await fetch(url, {
        method: method,
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(petRecord)
      });

      if (response.ok) {
        // If creating a new record (not editing), update owner's allPets field
        if (!isEditing) {
          try {
            // Find the owner user by taxId matching ownerAFM
            const ownerResponse = await fetch('http://localhost:3001/users?taxId=' + formData.ownerAFM + '&role=owner');
            const owners = await ownerResponse.json();
            
            if (owners.length > 0) {
              const owner = owners[0];
              // Initialize allPets if it doesn't exist, then add the new microchip
              const updatedAllPets = owner.allPets ? [...owner.allPets, formData.microchip] : [formData.microchip];
              
              // Update the owner's record with the new allPets array
              await fetch('http://localhost:3001/users/' + owner.id, {
                method: "PATCH",
                headers: {
                  "Content-Type": "application/json"
                },
                body: JSON.stringify({
                  allPets: updatedAllPets
                })
              });
            }
          } catch (error) {
            console.error("Error updating owner's allPets:", error);
            // Don't block the main success flow if this fails
          }
        }
        
        showAlert(isEditing ? "Τα στοιχεία ενημερώθηκαν!" : "Το κατοικίδιο καταγράφηκε με επιτυχία!", "success");
        setFoundPet(petRecord); // Update the display view with the new data 
        setSearchMicrochip(formData.microchip); // Update the search bar to match
        handleClear();
        setIsNewRecord(false);
        setIsEditing(false);
        setIsTemporarySaved(false);
      } else {
        showAlert("Σφάλμα κατά την αποθήκευση. Δοκιμάστε ξανά.", "error");
      }
    } catch (error) {
      console.error("Error submitting form:", error);
      showAlert("Σφάλμα σύνδεσης με τη βάση δεδομένων", "error");
    }
  };
  const handleTemporarySave = async (e) => {
    e.preventDefault();

    // 1. Validation for Draft (Microchip required)
    if (!/^\d{15}$/.test(formData.microchip)) {
      showAlert("Το Microchip πρέπει να έχει ακριβώς 15 ψηφία για να γίνει αποθήκευση.", "warning");
      return;
    }
    const isDuplicate = await checkMicrochipExists(formData.microchip);
    if (isDuplicate) {
       // Set the error so the red text appears
       setErrors((prev) => ({
          ...prev,
          microchip: "Το Microchip υπάρχει ήδη στη βάση δεδομένων."
       }));
       showAlert("Δεν μπορείτε να αποθηκεύσετε εγγραφή με Microchip που υπάρχει ήδη.", "error");
       return; // <--- STOP THE FUNCTION HERE
    }
    try {
      // 2. Photo Handling
      let photoBase64 = formData.photo;
      if (formData.photo && typeof formData.photo === 'object') {
         if (formData.photo.size > 2 * 1024 * 1024) {
            showAlert("Η φωτογραφία είναι πολύ μεγάλη (>2MB).", "error");
            return;
         }
         photoBase64 = await convertToBase64(formData.photo);
      }

      // 3. Construct Record
      const petRecord = {
        // If we found a pet or already saved once (isEditing), use that ID. Else new ID.
        id: (foundPet && foundPet.id) ? foundPet.id : Date.now().toString(),
        microchip: formData.microchip,
        photo: photoBase64,
        species: formData.species,
        breed: formData.breed,
        name: formData.name,
        gender: formData.gender,
        age: formData.age,
        ageUnit: formData.ageUnit,
        size: formData.size,
        bloodType: formData.bloodType,
        additionalDEA: formData.bloodTypeAdditional || [],
        givenbirth: formData.givenbirth,
        numberOfbirths: formData.givenbirth ? formData.numberOfbirths : null,
        ownerAFM: formData.ownerAFM,
        ownerPhone: formData.ownerPhone ? "+30" + formData.ownerPhone : "",
        lifeEventType: formData.lifeEventType || null,
        lifeEventDate: formData.lifeEventDate || null,
        newOwnerAFM: formData.newOwnerAFM || null,
        newOwnerPhone: formData.newOwnerPhone ? "+30" + formData.newOwnerPhone : null,
        createdAt: (foundPet && foundPet.createdAt) ? foundPet.createdAt : new Date().toISOString(),
        status: "draft" // Optional flag
      };

      // 4. API Request Logic
      // Check isEditing OR if we have a foundPet with an ID (implies we just saved it)
      const isUpdating = isEditing || (foundPet && foundPet.id);
      
      const url = isUpdating
        ? 'http://localhost:3001/petRecords/' + petRecord.id 
        : "http://localhost:3001/petRecords";
      
      const method = isUpdating ? "PUT" : "POST";

      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(petRecord)
      });

      if (response.ok) {
        
        setFoundPet(petRecord); 

        setIsTemporarySaved(true);

        //  Ensure the form stays visible
        setIsNewRecord(true);

        showAlert("Η προσωρινή αποθήκευση ολοκληρώθηκε! Μπορείτε να συνεχίσετε την επεξεργασία.", "success");
        
      } else {
        showAlert("Σφάλμα κατά την προσωρινή αποθήκευση.", "error");
      }

    } catch (error) {
      console.error("Temporary Save Error:", error);
      showAlert("Σφάλμα συστήματος.", "error");
    }
  };
  const handleLifeEventSubmit = async () => {
    // 1. Validation based on event type
    if (formData.lifeEventType === "birth") {
      // For birth events, validate births count
      if (!formData.numberOfbirths || formData.numberOfbirths < 1) {
        showAlert("Παρακαλώ εισάγετε τον αριθμό των νεογνών.", "warning");
        return;
      }
    } else {
      // For transfer/adoption/foster, validate new owner details
      if (!formData.newOwnerAFM || !/^\d{9}$/.test(formData.newOwnerAFM)) {
        showAlert("Το ΑΦΜ πρέπει να έχει 9 ψηφία.", "warning");
        return;
      }
      if (!formData.newOwnerPhone || !/^\d{10}$/.test(formData.newOwnerPhone)) {
        showAlert("Το τηλέφωνο πρέπει να έχει 10 ψηφία.", "warning");
        return;
      }
    }

    try {
      const eventDate = new Date().toISOString();
      
      if (formData.lifeEventType === "birth") {
        // Handle Birth Event
        const birthsCount = parseInt(formData.numberOfbirths, 10);
        const currentBirths = parseInt(foundPet.numberOfbirths || 0, 10);
        const childrenLabel = birthsCount === 1 ? "νεογνό" : "νεογνών";
        
        const updatedPetRecord = {
          ...foundPet,
          numberOfbirths: currentBirths + 1,
          givenbirth: true,
          
          // --- ADD TO VISIT HISTORY ---
          visitsHistory: [
            ...(foundPet.visitsHistory || []),
            {
              type: "Γέννηση",
              detail: 'Γέννηση ' + birthsCount + ' ' + childrenLabel,
              date: eventDate.split('T')[0],
              createdAt: eventDate
            }
          ]
        };

        const response = await fetch('http://localhost:3001/petRecords/' + foundPet.id, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedPetRecord)
        });

        if (response.ok) {
          showAlert('Η γέννηση με ' + birthsCount + ' νεογνό/ά καταχωρήθηκε!', "success");
          setFoundPet(updatedPetRecord);
          setFormData(prev => ({
            ...prev,
            lifeEventType: "",
            numberOfbirths: ""
          }));
        } else {
          alert("Σφάλμα κατά την καταχώρηση.");
        }
      } else {
        // Handle Transfer/Adoption/Foster Events
        const eventTypeMap = {
          'transfer': 'Μεταβίβαση',
          'adoption': 'Υιοθεσία',
          'foster': 'Αναδοχή'
        };
        
        const eventTypeName = eventTypeMap[formData.lifeEventType] || formData.lifeEventType;
        
        // Update owner info in petDeclarations
        try {
          const declarationsResponse = await fetch('http://localhost:3001/petDeclarations');
          const declarations = await declarationsResponse.json();
          const petDeclsToUpdate = declarations.filter(d => d.petId === foundPet.id && d.status !== "resolved");
          
          for (const decl of petDeclsToUpdate) {
            await fetch('http://localhost:3001/petDeclarations/' + decl.id, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ownerId: formData.newOwnerAFM
              })
            });
          }
        } catch (err) {
          console.error("Error updating petDeclarations:", err);
        }
        
        // Update owner info in lostPets
        try {
          const lostPetsResponse = await fetch('http://localhost:3001/lostPets');
          const lostPets = await lostPetsResponse.json();
          const lostPetEntry = lostPets.find(pet => pet.petId === foundPet.id || pet.microchip === foundPet.microchip);
          
          if (lostPetEntry) {
            await fetch('http://localhost:3001/lostPets/' + lostPetEntry.id, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ownerAFM: formData.newOwnerAFM
              })
            });
          }
        } catch (err) {
          console.error("Error updating lostPets:", err);
        }
        
        // Remove microchip from old owner's allPets
        try {
          const oldOwnerResponse = await fetch('http://localhost:3001/users?taxId=' + foundPet.ownerAFM + '&role=owner');
          const oldOwners = await oldOwnerResponse.json();
          
          if (oldOwners.length > 0) {
            const oldOwner = oldOwners[0];
            const updatedAllPets = (oldOwner.allPets || []).filter(chip => chip !== foundPet.microchip);
            
            await fetch('http://localhost:3001/users/' + oldOwner.id, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ allPets: updatedAllPets })
            });
          }
        } catch (err) {
          console.error("Error removing from old owner's allPets:", err);
        }
        
        // Add microchip to new owner's allPets
        try {
          const newOwnerResponse = await fetch('http://localhost:3001/users?taxId=' + formData.newOwnerAFM + '&role=owner');
          const newOwners = await newOwnerResponse.json();
          
          if (newOwners.length > 0) {
            const newOwner = newOwners[0];
            const updatedAllPets = newOwner.allPets ? [...newOwner.allPets, foundPet.microchip] : [foundPet.microchip];
            
            await fetch('http://localhost:3001/users/' + newOwner.id, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ allPets: updatedAllPets })
            });
          }
        } catch (err) {
          console.error("Error adding to new owner's allPets:", err);
        }
        
        const updatedPetRecord = {
          ...foundPet,
          ownerAFM: formData.newOwnerAFM,
          ownerPhone: "+30" + formData.newOwnerPhone, 
          lastLifeEventType: formData.lifeEventType,
          lastLifeEventDate: eventDate,
          visitsHistory: [
            ...(foundPet.visitsHistory || []),
            {
              type: eventTypeName,
              detail: 'Ολοκληρώθηκε',
              date: eventDate.split('T')[0],
              createdAt: eventDate
            }
          ],
          newOwnerAFM: null, 
          newOwnerPhone: null,
          lifeEventType: null 
        };

        const response = await fetch('http://localhost:3001/petRecords/' + foundPet.id, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedPetRecord)
        });

        if (response.ok) {
          showAlert('Η ' + getEventName(formData.lifeEventType) + ' ολοκληρώθηκε! Ο ιδιοκτήτης ενημερώθηκε.', "success");
          
          setFoundPet(updatedPetRecord);
          
          setFormData(prev => ({
            ...prev,
            ownerAFM: formData.newOwnerAFM,
            ownerPhone: formData.newOwnerPhone, 
            newOwnerAFM: "",
            newOwnerPhone: "",
            lifeEventType: "" 
          }));
        } else {
          alert("Σφάλμα κατά την καταχώρηση.");
        }
      }
    } catch (error) {
      console.error("Life Event Error:", error);
      showAlert("Σφάλμα σύνδεσης.", "error");
    }
  };

  // Helper to make the alert message look nice
  const getEventName = (type) => {
      if (type === 'transfer') return 'μεταβίβαση';
      if (type === 'adoption') return 'υιοθεσία';
      if (type === 'foster') return 'αναδοχή';
      return 'ενέργεια';
  };
  const handleEdit = () => {
    //Populate formData with the found pet's data
    // Extract country code from phone number
    const ownerPhoneCode = foundPet.ownerPhoneCountryCode || (foundPet.ownerPhone ? foundPet.ownerPhone.substring(0, foundPet.ownerPhone.search(/\d{2,}/)) : "+30");
    const ownerPhoneWithoutCode = foundPet.ownerPhone ? foundPet.ownerPhone.replace(/^\+\d{1,3}/, "") : "";
    
    const newOwnerPhoneCode = foundPet.newOwnerPhoneCountryCode || (foundPet.newOwnerPhone ? foundPet.newOwnerPhone.substring(0, foundPet.newOwnerPhone.search(/\d{2,}/)) : "+30");
    const newOwnerPhoneWithoutCode = foundPet.newOwnerPhone ? foundPet.newOwnerPhone.replace(/^\+\d{1,3}/, "") : "";
    
    setFormData({
      ...foundPet,
      // Ensure specific fields match the form structure if they differ in DB
      bloodTypeAdditional: foundPet.additionalDEA || [],
      ownerCountryCode: ownerPhoneCode,
      ownerPhone: ownerPhoneWithoutCode,
      newOwnerCountryCode: newOwnerPhoneCode,
      newOwnerPhone: newOwnerPhoneWithoutCode,
      photo: foundPet.photo ,
      givenbirth: foundPet.givenbirth || false,
      numberOfbirths: foundPet.numberOfbirths || "",
    });
    
    // Set mode to Editing
    setIsEditing(true);
    
    // Show the form (reuse the New Record view)
    setIsNewRecord(true);
  };
  const handleUndo = () => {
    if (!foundPet) return;
    
    // Reuse the exact same mapping logic from handleEdit
    // Extract country code from phone number
    const ownerPhoneCode = foundPet.ownerPhoneCountryCode || (foundPet.ownerPhone ? foundPet.ownerPhone.substring(0, foundPet.ownerPhone.search(/\d{2,}/)) : "+30");
    const ownerPhoneWithoutCode = foundPet.ownerPhone ? foundPet.ownerPhone.replace(/^\+\d{1,3}/, "") : "";
    
    const newOwnerPhoneCode = foundPet.newOwnerPhoneCountryCode || (foundPet.newOwnerPhone ? foundPet.newOwnerPhone.substring(0, foundPet.newOwnerPhone.search(/\d{2,}/)) : "+30");
    const newOwnerPhoneWithoutCode = foundPet.newOwnerPhone ? foundPet.newOwnerPhone.replace(/^\+\d{1,3}/, "") : "";
    
    setFormData({
      ...foundPet,
      bloodTypeAdditional: foundPet.additionalDEA || [],
      ownerCountryCode: ownerPhoneCode,
      ownerPhone: ownerPhoneWithoutCode,
      newOwnerCountryCode: newOwnerPhoneCode,
      newOwnerPhone: newOwnerPhoneWithoutCode,
      ownerAFM: foundPet.ownerAfm || foundPet.ownerAFM || "", 
      newOwnerAFM: foundPet.newOwnerAFM || "",
      photo: foundPet.photo 
    });
  };

  // Removes the selected photo
  const handleRemovePhoto = (e) => {
    e.preventDefault(); // Prevent default button behavior
    e.stopPropagation(); // Stop the click from triggering the file input <label>
    setFormData(prev => ({ ...prev, photo: null }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };
  

  const handleSearchMicrochip = async (e) => {
    e.preventDefault();
    if (!/^\d{15}$/.test(searchMicrochip)) {
      const digits = searchMicrochip.replace(/\D/g, '').length;
      setSearchError('Το Microchip πρέπει να έχει ακριβώς 15 ψηφία (δώσατε ' + digits + ')');
      return;
    }
    setIsTemporarySaved(false);
    setSearchError("");

    try {
      const response = await fetch('http://localhost:3001/petRecords?microchip=' + searchMicrochip + '&_t=${Date.now()}');
      if (!response.ok) throw new Error("Network response was not ok");
      
      const data = await response.json();
      
      if (data.length > 0) {
        setFoundPet(data[0]); // Take the first result
        setIsNewRecord(false); // Hide the new record form
      } else {
        setFoundPet(null);
        setSearchError("Δεν βρέθηκε κατοικίδιο με αυτό το microchip.");
      }


      
    } catch (error) {
      console.error("Search error:", error);
      setSearchError("Σφάλμα κατά την αναζήτηση.");
    }
  };

  const handleSearchMicrochipChange = (e) => {
    const { value } = e.target;
    setSearchMicrochip(value);
    if (value && value.length > 0) {
      const digits = value.replace(/\D/g, '').length;
      if (digits < 15) {
        setSearchError('Εισάγετε ακόμα ' + 15 - digits + ' ψηφίο/ψηφία');
      } else if (digits > 15) {
        setSearchError('Πολλά ψηφία (απαιτούνται 15)');
      } else {
        setSearchError("");
      }
    } else {
      setSearchError("");
    }
  };
  const toggleNewRecord = () => {
    setIsTemporarySaved(false);
    if (isNewRecord) {
       setIsNewRecord(false);
       setIsEditing(false); // Reset editing
       handleClear();
    } else {
      setIsNewRecord(true);
      setIsEditing(false);
      setFoundPet(null); // Clear found pet when opening new record
      handleClear();
      setSearchMicrochip("");
      setSearchError("");
    }
  };
  const handleBreedChange = (e) => {
    const { value } = e.target;
    setFormData({ ...formData, breed: value });
    
    if (value === "") {
      setFilteredBreeds([]);
      setShowBreedDropdown(false);
      return;
    }

    const breedList = formData.species && breedsBySpecies[formData.species] 
      ? ["Ημίαιμο", ...breedsBySpecies[formData.species]]
      : allBreeds;

    const filtered = breedList.filter(breed =>
      breed.toLowerCase().includes(value.toLowerCase())
    );

    setFilteredBreeds(filtered);
    setShowBreedDropdown(true);
  };
  // const handleBreedChange = (e) => {
  //   const { value } = e.target;
  //   setFormData({ ...formData, breed: value });
    
  //   // 1. Get the master list
  //   const breedList = formData.species && breedsBySpecies[formData.species] 
  //     ? ["Ημίαιμο", ...breedsBySpecies[formData.species]]
  //     : allBreeds;

  //   // 2. FIX: If input is cleared, show ALL breeds (don't close dropdown)
  //   if (value === "") {
  //     setFilteredBreeds(breedList);
  //     setShowBreedDropdown(true);
  //     return;
  //   }

  //   // 3. Normal Filter Logic
  //   const filtered = breedList.filter(breed =>
  //     breed.toLowerCase().includes(value.toLowerCase())
  //   );

  //   setFilteredBreeds(filtered);
  //   setShowBreedDropdown(true);
  // };

  const handleBreedSelect = (breed) => {
    setFormData({ ...formData, breed });
    setFilteredBreeds([]);
    setShowBreedDropdown(false);
  };

  const handleBreedFocus = () => {
    const breedList = formData.species && breedsBySpecies[formData.species] 
      ? ["Ημίαιμο", ...breedsBySpecies[formData.species]]
      : allBreeds;
    
    // if (formData.breed === "") {
    //   setFilteredBreeds(breedList);
    // } else {
    //   const filtered = breedList.filter(breed =>
    //     breed.toLowerCase().includes(formData.breed.toLowerCase())
    //   );
    //   setFilteredBreeds(filtered);
    // }
    setFilteredBreeds(breedList);
    setShowBreedDropdown(true);
  };

  const handleBreedBlur = () => {
    setTimeout(() => setShowBreedDropdown(false), 200);
  };

  const handleBloodTypeChange = (e) => {
    const { value } = e.target;
    setFormData({ ...formData, bloodType: value });
    if (formData.species === "Σκύλος") {
      setFormData(prev => ({ ...prev, bloodType: value, bloodTypeAdditional: [] }));
    }
  };

  const handleAdditionalDEAChange = (dea) => {
    setFormData(prev => {
      const updated = prev.bloodTypeAdditional.includes(dea)
        ? prev.bloodTypeAdditional.filter(d => d !== dea)
        : [...prev.bloodTypeAdditional, dea];
      return { ...prev, bloodTypeAdditional: updated };
    });
  };

  const handleClear = () => {
    setFormData({
      photo: null,
      microchip: "",
      species: "",
      breed: "",
      gender: "",
      age: "",
      ageUnit: "χρονών",
      bloodType: "",
      bloodTypeAdditional: [],
      name: "",
      size: "",
      givenbirth: false,
      numberOfbirths: "",
      lifeEventType: "",
      lifeEventDate: "",
      ownerAFM: "",
      ownerPhone: ""
    });
    setErrors({});
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const isAllRequiredFieldsFilled = () => {
    return (
      formData.photo &&
      formData.microchip &&
      formData.species &&
      formData.gender &&
      formData.age &&
      formData.bloodType &&
      formData.name &&
      formData.size &&
      formData.ownerAFM &&
      formData.ownerPhone
    );
  };
  const ReadOnlyField = ({ label, value }) => (
    <div className="PetRecordForm-field">
      <label className="PetRecordForm-label">{label}</label>
      <div style={{ 
        // borderRadius: "2px",
        color: "#333",
        fontSize: "14px",
        minHeight: "42px",
        borderTop: "2px solid #eee",
        width: "65%",
        display: "flex",
        alignItems: "center"
      }}>
        {value || "-"}
      </div>
    </div>
  );
const ReadOnlyFieldNoBorder = ({ label, value }) => (
    <div className="HealthBooklet-field">
      <label className="HealthBooklet-label">{label}</label>
      <div style={{ 
        // borderRadius: "2px",
        color: "#000000",
        fontSize: "14px",
        minHeight: "42px",
        // borderTop: "2px solid #eee",
        width: "65%",
        display: "flex",
        alignItems: "center"
        //make bold

      }}>
        {value || "-"}
      </div>
    </div>
  );
  return (
    <div className="Page">
      <Breadcrumbs style={{ textAlign: "left" }} />
      <h1 style={{ textAlign: "left" }}>Καταγραφή Στοιχείων Κατοικιδίου</h1>

      <div className="PetRecordForm-header">
        <p className="PetRecordForm-instructions">
          Εισάγετε το microchip για να εμφανιστούν τα στοιχεία του κατοικιδίου ή δημιουργείστε νέα καταγραφή
        </p>
        <div className="PetRecordForm-search" style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <div style={{ display: "flex", gap: "10px", alignItems: "center", width: "100%" }}>
            <input
              type="text"
              placeholder="Εισάγετε το microchip του κατοικιδίου"
              className="PetRecordForm-search-input"
              value={searchMicrochip}
              onChange={handleSearchMicrochipChange}
              maxLength="15"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSearchMicrochip(e);
                }
              }}
            />
            <button className="PetRecordForm-search-btn" onClick={handleSearchMicrochip} disabled={!/^\d{15}$/.test(searchMicrochip)} style={{ opacity: /^\d{15}$/.test(searchMicrochip) ? 1 : 0.5, cursor: /^\d{15}$/.test(searchMicrochip) ? "pointer" : "not-allowed" }}>Αναζήτηση</button>
            <button 
              type="button"
              // onClick={() => setIsNewRecord(!isNewRecord)}
              onClick={toggleNewRecord}
              style={{
                backgroundColor: isNewRecord ? "#dc3545" : "#28a745" ,
                color: "white",
                border: "none",
                padding: "10px 20px",
                borderRadius: "6px",
                fontSize: "16px",
                fontWeight: "600",
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(40, 167, 69, 0.3)",
                minWidth: "auto",
                display: "flex",
                alignItems: "center", 
                gap: "2px",
                marginLeft: "auto"
              }}
                // onMouseEnter={(e) => e.target.style.backgroundColor = "#218838"}
                // onMouseLeave={(e) => e.target.style.backgroundColor = "#28a745"}
              >
              {/* Νέα Καταγραφή <CiCirclePlus size={30} style={{ marginLeft: "6px" }} /> */}
              {isNewRecord ? "Ακύρωση" : "Νέα Καταγραφή"} <CiCirclePlus size={30} style={{ marginLeft: "6px", transform: isNewRecord ? "rotate(45deg)" : "none", transition: "transform 0.3s" }} />
            </button>
          </div>
          {searchError && <div className="PetRecordForm-error" style={{ fontSize: "13px" }}>{searchError}</div>}
        </div>
      </div>

      <div className="PetRecordForm-form" style={{width: "100%"}}>
      {/* <form className="PetRecordForm-form" onSubmit={handleSubmit}> */}
          {/* Pet Identity Section */}
          {foundPet && !isNewRecord && (//display only found pet info, edit if needed
             <div className="PetRecordForm-section" >
                <h2 className="PetRecordForm-section-title">Ταυτότητα Κατοικιδίου</h2>
                
                <div style={{ display: "flex", gap: "20px", marginBottom: "20px", width: "100%" }}>
                  <div style={{ flex: "0 0 25%", aspectRatio: "1" }}>
                    <label className="PetRecordForm-label">Φωτογραφία</label>
                    <div style={{
                      width: "100%",
                      height: "100%",
                      border: "1px solid #ddd",
                      borderRadius: "8px",
                      backgroundColor: "#f9f9f9",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      overflow: "hidden"
                    }}>
                       {foundPet.photo ? (
                          <img 
                            src={foundPet.photo}
                            alt="Pet preview" 
                            style={{ width: "100%", height: "100%", objectFit: "cover" }} 
                          />
                      ) : (
                       <span style={{color: "#999", fontSize: "14px"}}>No Image</span>
                       )}
                    </div>
                  </div>
                </div>

                <div className="PetRecordForm-grid-2">
                  <ReadOnlyField label="Microchip" value={foundPet.microchip} />
                  <ReadOnlyField label="Είδος" value={foundPet.species} />
                </div>

                <div className="PetRecordForm-grid-2">
                  <ReadOnlyField label="Ράτσα" value={foundPet.breed} />
                  <ReadOnlyField label="Μέγεθος" value={foundPet.size} />
                </div>

                <div className="PetRecordForm-grid-2">
                  <ReadOnlyField label="Όνομα" value={foundPet.name} />
                  <ReadOnlyField label="Φύλο" value={foundPet.gender} />
                </div>

                <div className="PetRecordForm-grid-2">
                   <ReadOnlyField label="Ηλικία" value={foundPet.age + ' ' + foundPet.ageUnit} />
                    <ReadOnlyField 
                      label="Ομάδα Αίματος" 
                      value={
                        foundPet.bloodType + 
                        //if additional DEAs exist, print them
                        (foundPet.species === "Σκύλος" && foundPet.additionalDEA && foundPet.additionalDEA.length > 0 
                          ? ' , ' + foundPet.additionalDEA.join(", ") 
                          : "")
                      } 
                    />
                </div>
              {foundPet.gender==="Θηλυκό" && (
                
                <div className="PetRecordForm-grid-2">
                  <ReadOnlyField label="Γεννήσεις" value={foundPet?.numberOfbirths > 0 ? foundPet?.numberOfbirths : "-"} />
                </div>
                  )}

                  <h2 className="PetRecordForm-section-title">Στοιχεία Ιδιοκτήτη</h2>
                {/* <hr style={{ border: "0", borderTop: "3px solid rgba(30, 200, 187, 0.5)", margin: "20px 0" }} /> */}
                <div className="PetRecordForm-grid-2">
                  <ReadOnlyField label="ΑΦΜ" value={foundPet.ownerAFM} />
                  <ReadOnlyField label="Τηλέφωνο" value={foundPet.ownerPhone} />
                </div>
                
                {/* Additional info specific to found pets if needed */}
                {/* <div style={{marginTop: "20px", padding: "15px", backgroundColor: "#e8f4f8", borderRadius: "8px", color: "#0c5460"}}>//will use for temporare
                    <p style={{margin: 0}}><strong>Κατάσταση:</strong> Ολοκληρωμένη Εγγραφή ({new Date(foundPet.createdAt).toLocaleDateString()})</p>
                </div> */}
                <button 
                  type="button" 
                  onClick={handleEdit}
                  className="PetRecordForm-btn"
                  style={{
                    backgroundColor: "#1ec8bb", // Orange/Yellow for edit
                    color: "#ffffff",
                    border: "none",
                    padding: "10px 14px",
                    fontSize: "14px",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontWeight: "600",
                    //align to the right
                    marginTop: "20px",
                    marginLeft: "auto",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: "6px"
                  }}
                >
                  Επεξεργασία <MdModeEdit />
                </button>
             </div>
          )}
          {isNewRecord && (
          <div className="PetRecordForm-section">
            <h2 className="PetRecordForm-section-title">Ταυτότητα Κατοικιδίου</h2>

            <div style={{ display: "flex", gap: "20px", marginBottom: "20px" }}>
              <div style={{ flex: "0 0 25%", aspectRatio: "1" }}>
                <label className="PetRecordForm-label">Φωτογραφία κατοικιδίου*</label>
                <input
                  className="PetRecordForm-input"
                  type="file"
                  name="photo"
                  ref={fileInputRef}
                  onChange={handleInputChange}
                  accept="image/*"
                  style={{ display: "none" }}
                  id="photo-input"
                />
                <label htmlFor="photo-input" style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "100%",
                  height: "100%",
                  border: formData.photo ? "none" : "2px dashed #ccc",
                  borderRadius: "8px",
                  cursor: "pointer",
                  backgroundColor: formData.photo ? "transparent" : "#f9f9f9",
                  overflow: "visible",
                  position: "relative"
                }}>
                  {formData.photo ? (
                    <>
                    <img 
                     src={
                         // CHECK: Is it a string (Base64) or a File object?
                         typeof formData.photo === "string" 
                           ? formData.photo 
                           : URL.createObjectURL(formData.photo)
                       } 
                     alt="Pet preview" 
                     style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "8px", boxShadow: "0 2px 8px rgba(0,0,0,0.1)" }} 
                   />
                    <button
                     type="button"
                      onClick={handleRemovePhoto}
                      style={{
                        position: "absolute",
                        top: "-10px",   // <--- Move upwards outside the box
                        right: "-10px", // <--- Move rightwards outside the box
                        backgroundColor: "rgba(239, 67, 67, 0.9)",
                        border: "1px solid #ddd",
                        borderRadius: "50%",
                        width: "28px",
                        height: "28px",
                        color: "#fafafa",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 0,
                        zIndex: 10,
                        fontSize: "18px",
                        boxShadow: "0 2px 5px rgba(0,0,0,0.2)" // Shadow makes it pop
                      }}
                      title="Αφαίρεση φωτογραφίας"
                      >
                      &times;
                    </button>
                    </>
                    
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
                      <i className="fa-solid fa-cloud-arrow-up" style={{ fontSize: "32px", color: "#999" }}></i>
                      <span style={{ textAlign: "center", color: "#999" }}>Κάντε κλικ για να ανεβάσετε φωτογραφία</span>
                    </div>
                  )}
                </label>
              </div>
            </div>

            <div className="PetRecordForm-grid-2">
              <div className={"PetRecordForm-field " + (errors.microchip ? "hasError" : "")}>
                <label className="PetRecordForm-label">Microchip**</label>
                {isEditing || isTemporarySaved ? (
                  <div style={{ padding: "10px 0", fontSize: "14px", color: "#828282", fontWeight: "500" }}>
                    {formData.microchip}
                  </div>
                ) : (
                <input
                  className="PetRecordForm-input"
                  type="text"
                  name="microchip"
                  value={formData.microchip}
                  onChange={handleInputChange}
                  onBlur={handleBlur}
                  maxLength="15"
                  placeholder="π.χ. 112315697283192"
                />
              )}
                {errors.microchip && <div className="PetRecordForm-error"><i className="fa-solid fa-exclamation-triangle"></i> {errors.microchip}</div>}
              </div>

              <div className={"PetRecordForm-field " + (errors.species ? "hasError" : "")}>
                <label className="PetRecordForm-label">Είδος *</label>
                {isEditing ? (
                  <div style={{ padding: "10px 0", fontSize: "14px", color: "#828282", fontWeight: "500" }}>
                    {formData.microchip}
                  </div>
                ) : (
               
                <select
                  className="PetRecordForm-input"
                  name="species"
                  value={formData.species}
                  onChange={handleInputChange}
                  disabled={isEditing}
                  onBlur={handleBlur}
                >
                  <option value="">Επιλέξτε είδος</option>
                  <option value="Σκύλος">Σκύλος</option>
                  <option value="Γάτα">Γάτα</option>
                  <option value="Κουνέλι">Κουνέλι</option>
                  <option value="Χάμστερ">Χάμστερ</option>
                  <option value="Χελώνα">Χελώνα</option>
                  <option value="Φίδι">Φίδι</option>
                  <option value="Παπαγάλος">Παπαγάλος</option>
                  <option value="Άλλο">Άλλο</option>
                </select>
                )} {errors.species && <div className="PetRecordForm-error"><i className="fa-solid fa-exclamation-triangle"></i> {errors.species}</div>}
              </div>
            </div>

            <div className="PetRecordForm-grid-2">
              <div className="PetRecordForm-field" style={{ position: "relative" }}>
                <label className="PetRecordForm-label">Ράτσα*</label>
                {isEditing ? (
                  <div style={{ padding: "10px 0", fontSize: "14px", color: "#828282", fontWeight: "500" }}>
                    {formData.breed}
                  </div>
                ) : (
                <input
                  className="PetRecordForm-input"
                  type="text"
                  name="breed"
                  value={formData.breed}
                  onChange={handleBreedChange}
                  onFocus={handleBreedFocus}
                  onBlur={handleBreedBlur}
                  disabled={isEditing}
                  placeholder="Πληκτρολογήστε ή επιλέξτε ράτσα"
                  autoComplete="off"
                />
                )}
                {showBreedDropdown && filteredBreeds.length > 0 && (
                  <div style={{
                    position: "absolute",
                    top: "100%",
                    left: 0,
                    right: 0,
                    backgroundColor: "white",
                    border: "1px solid #ddd",
                    borderTop: "none",
                    borderRadius: "0 0 6px 6px",
                    maxHeight: "250px",
                    overflowY: "auto",
                    zIndex: 10,
                    boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)"
                  }}>
                    {filteredBreeds.map((breed, index) => (
                      <div
                        key={index}
                        onMouseDown={() => handleBreedSelect(breed)}
                        style={{
                          padding: "10px 12px",
                          cursor: "pointer",
                          backgroundColor: formData.breed === breed ? "#1ec8bb" : "white",
                          borderBottom: "1px solid #f0f0f0",
                          fontSize: "14px",
                          color: "#333"
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.backgroundColor = "#1E90FF"; // Blue background
                          e.target.style.color = "white";             // White text
                        }}

                       onMouseLeave={(e) => {
                        // Revert background logic
                        e.target.style.backgroundColor = formData.breed === breed ? "#1ec8bb" : "white";
                        // Revert text color to default
                        e.target.style.color = "#333";
                      }}
                      >
                        {breed}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="PetRecordForm-field">
                <label className="PetRecordForm-label">Μέγεθος*</label>
                
                <select className="PetRecordForm-input" name="size" value={formData.size} onChange={handleInputChange}>
                  {!isEditing && <option value="">Επιλέξτε μέγεθος</option>}
                  <option value="Μικρό < 5kg">Μικρό &lt; 5kg</option>
                  <option value="Μεσαίο < 10kg">Μεσαίο &lt; 10kg</option>
                  <option value="Μεγάλο > 10kg">Μεγάλο &gt; 10kg</option>
                </select>
                {errors.size && <div className="PetRecordForm-error"><i className="fa-solid fa-exclamation-triangle"></i> {errors.size}</div>}
              </div>
            </div>

            <div className="PetRecordForm-grid-2">
              <div className="PetRecordForm-field">
                <label className="PetRecordForm-label">Όνομα*</label>
                <input
                  className="PetRecordForm-input"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  // placeholder="π.χ. 60cm"
                />
              </div>

              <div className={"PetRecordForm-field " + (errors.gender ? "hasError" : "")}>
                <label className="PetRecordForm-label">Φύλο *</label>
                {isEditing ? (
              <div style={{ padding: "10px 0", fontSize: "14px", color: "#828282", fontWeight: "500" }}>
                {formData.gender}
              </div>
            ) : (
                <div className="PetRecordForm-radio-group">
                  <label className="PetRecordForm-radio-label">
                    
                    <input
                      type="radio"
                      name="gender"
                      value="Θηλυκό"
                      checked={formData.gender === "Θηλυκό"}
                      onChange={handleInputChange}
                      onBlur={handleBlur}
                      disabled={isEditing}
                    />
                    <span className="PetRecordForm-radio-custom"></span>
                    Θηλυκό
                  </label>
                  <label className="PetRecordForm-radio-label">
                    <input
                      type="radio"
                      name="gender"
                      value="Αρσενικό"
                      checked={formData.gender === "Αρσενικό"}
                      onChange={handleInputChange}
                      onBlur={handleBlur}
                      disabled={isEditing}
                    />
                    <span className="PetRecordForm-radio-custom"></span>
                    Αρσενικό
                  </label>
                </div>
         )}
          {errors.gender && <div className="PetRecordForm-error">{errors.gender}</div>}
              </div>
            </div>

            <div className="PetRecordForm-grid-2">
              <div className={"PetRecordForm-field " + (errors.age ? "hasError" : "")}>
                <label className="PetRecordForm-label">Ηλικία *</label>
                {isEditing ? (
                  <div style={{ padding: "10px 0", fontSize: "14px", color: "#828282", fontWeight: "500" }}>
                    {formData.age} {formData.ageUnit}
                  </div>
                ) : (
                <div style={{ display: "flex", gap: "10px" }}>
                  <input
                    className="PetRecordForm-input"
                    type="number"
                    name="age"
                    value={formData.age}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    placeholder="π.χ. 5"
                    style={{ flex: 1 }}
                  />
                  <select
                    className="PetRecordForm-input"
                    name="ageUnit"
                    value={formData.ageUnit}
                    onChange={handleInputChange}
                    style={{ flex: 0.8 }}
                  >
                    <option value="μηνών">μηνών</option>
                    <option value="χρονών">χρονών</option>
                  </select>
                </div>
                )}
                {errors.age && <div className="PetRecordForm-error"><i className="fa-solid fa-exclamation-triangle"></i> {errors.age}</div>}
              </div>
              
               <div className="PetRecordForm-field">
                <label className="PetRecordForm-label">Ομάδα Αίματος*</label>
                <select
                  className="PetRecordForm-input"
                  name="bloodType"
                  value={formData.bloodType}
                  onChange={handleBloodTypeChange}
                  onBlur={handleBlur}
                >
                  {!isEditing && <option value="">Επιλέξτε ομάδα αίματος</option>}
                  {formData.species === "Σκύλος" && (
                    <>
                      {bloodTypesBySpecies["Σκύλος"].map((bt, idx) => (
                        <option key={idx} value={bt}>{bt}</option>
                      ))}
                    </>
                  )}
                  {formData.species === "Γάτα" && (
                    <>
                      {!isEditing && <option value="">Επιλέξτε ομάδα αίματος</option>}
                      {bloodTypesBySpecies["Γάτα"].map((bt, idx) => (
                        <option key={idx} value={bt}>{bt}</option>
                      ))}
                    </>
                  )}
                  {formData.species === "Κουνέλι" && (
                    <>
                      {!isEditing && <option value="">Επιλέξτε ομάδα αίματος</option>}
                      {bloodTypesBySpecies["Κουνέλι"].map((bt, idx) => (
                        <option key={idx} value={bt}>{bt}</option>
                      ))}
                    </>
                  )}
                  {formData.species && formData.species !== "Σκύλος" && formData.species !== "Γάτα" && formData.species !== "Κουνέλι" && (
                    <option value="Άγνωστο">Άγνωστο</option>
                  )}
                  {!formData.species && (
                    <option value="">Επιλέξτε ομάδα αίματος</option>
                  )}
                </select>
                {formData.species === "Σκύλος" && formData.bloodType && formData.bloodType !== "Άγνωστο" && (
                  <div style={{ marginTop: "10px", paddingTop: "10px", borderTop: "1px solid #e0e0e0" }}>
                    <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "8px", color: "#333" }}>Πρόσθετες ομάδες DEA</label>
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      {additionalDEATypes.map((dea, idx) => (
                        <label key={idx} className="PetRecordForm-checkbox-label" style={{ marginBottom: 0, fontSize: "13px" }}>
                          <input
                            type="checkbox"
                            checked={formData.bloodTypeAdditional.includes(dea)}
                            onChange={() => handleAdditionalDEAChange(dea)}
                          />
                          {dea}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

            {/* Additional Info */}
             <div className="PetRecordForm-field">
                <label className="PetRecordForm-label">Γεννήσεις</label>
                  <div style={{ padding: "10px 0", fontSize: "14px", color: "#828282", fontWeight: "500" }}>
                    {foundPet?.numberOfbirths > 0 ? foundPet.numberOfbirths : "-"}
                  </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: "12px", marginBottom: "15px" }}>
              <div className={"PetRecordForm-field " + (errors.ownerAFM ? "hasError" : "")} style={{ flex: "0 0 30%" }}>
                <label className="PetRecordForm-label">ΑΦΜ ιδιοκτήτη*</label>
                <input
                  className="PetRecordForm-input"
                  type="text"
                  name="ownerAFM"
                  value={formData.ownerAFM}
                  onChange={handleInputChange}
                  onBlur={handleBlur}
                  maxLength="9"
                  style={{ fontSize: "13px", padding: "8px 10px" }}
                />
                {errors.ownerAFM && <div className="PetRecordForm-error"><i className="fa-solid fa-exclamation-triangle"></i> {errors.ownerAFM}</div>}
              </div>
              <div className={"PetRecordForm-field " + (errors.ownerPhone ? "hasError" : "")} style={{ flex: "0 0 30%" }}>
                <label className="PetRecordForm-label">Τηλέφωνο ιδιοκτήτη*</label>
                <div style={{ display: "flex", alignItems: "center", border: errors.ownerPhone ? "1px solid #dc3545" : "1px solid #ddd", borderRadius: "6px", overflow: "hidden" }}>
                  <CountryCodeSelector 
                    countryCode={formData.ownerCountryCode}
                    onCountryCodeChange={(code) => setFormData(prev => ({ ...prev, ownerCountryCode: code }))}
                  />
                  <input
                    className="PetRecordForm-input"
                    type="text"
                    name="ownerPhone"
                    value={formData.ownerPhone}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    style={{ border: "none", flex: 1, padding: "8px 10px", fontSize: "13px" }}
                  />
                </div>
                {errors.ownerPhone && <div className="PetRecordForm-error"><i className="fa-solid fa-exclamation-triangle"></i> {errors.ownerPhone}</div>}
              </div>
              <div style={{ flex: 1 }}></div>
             {!isEditing && (
              <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
                <button 
                type="button" 
                onClick={handleClear} 
                disabled={isFormEmpty()}
                className="PetRecordForm-btn" 
                style={{ 
                  
                  backgroundColor: isFormEmpty() ? "#ccc" : "#533d3f",
                  cursor: isFormEmpty() ? "not-allowed" : "pointer",
                  padding: "10px 20px",
                  fontSize: "14px",
                  minWidth: "auto",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px"
                }}>
                  Εκκαθάριση <MdDeleteForever style={{ fontSize: "20px" }} />
                </button>
              </div>
             )}
            </div>
            {!isEditing && (
              <div style={{ display: "flex", gap: "15px", marginTop: "20px", alignItems: "flex-end" }}>
                <div style={{ flex: 1 }}></div>
                <button type="button" 
                onClick={handleTemporarySave} 
                className="PetRecordForm-btn" 
                disabled={!/^\d{15}$/.test(formData.microchip) || !!errors.microchip} 
                style={{ 
                  backgroundColor: (/^\d{15}$/.test(formData.microchip) && !errors.microchip) ? "#1ec8bb" : "#a8e6d9",
                
                 cursor: (/^\d{15}$/.test(formData.microchip) && !errors.microchip) ? "pointer" : "not-allowed",
                  transition: "background-color 0.3s",
                  minWidth: "auto",
                    display: "flex",
                    alignItems: "center", 
                    gap: "8px"
                }}>
                  Προσωρινή Αποθήκευση <MdOutlineSaveAs style={{ fontSize: "20px" }} />
                </button>
                <button type="button" 
  onClick={handleSubmit}
   className="PetRecordForm-btn" disabled={!/^\d{15}$/.test(formData.microchip) || !!errors.microchip || !isAllRequiredFieldsFilled()} style={{ 
                  backgroundColor: (isAllRequiredFieldsFilled() && !errors.microchip) ? "#28a745" : "#a8e6c3",
                  cursor: (isAllRequiredFieldsFilled() && !errors.microchip) ? "pointer" : "not-allowed",
                  transition: "background-color 0.3s"
                }}>
                  Οριστική Υποβολή
                </button>
              </div>
            )}
            {isEditing && (
              <div style={{ display: "flex", gap: "15px", marginTop: "20px", alignItems: "flex-end" }}>
                <div style={{ flex: 1 }}></div>
                <button 
                  type="button" 
                  onClick={handleUndo}
                  disabled={!isFormChanged()} // Only enabled if there are changes to undo
                  className="PetRecordForm-btn" 
                  style={{ 
                    backgroundColor: isFormChanged() ? "#533d3f" : "#e0e0e0", // Yellow when active, gray when disabled
                    color: isFormChanged() ? "#f6f6f6" : "#999",
                    cursor: isFormChanged() ? "pointer" : "not-allowed",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    minWidth: "auto",
                    transition: "all 0.3s"
                  }}
                >
                  Αναίρεση Αλλαγών <MdUndo size={20} />
                </button>

                <button type="button" 
                onClick={handleSubmit}
                className="PetRecordForm-btn" 
                disabled={!isFormChanged() || !isAllRequiredFieldsFilled()}style={{ 
                  backgroundColor: (isFormChanged() && isAllRequiredFieldsFilled()) ? "#28a745" : "#a8e6c3",
                    cursor: (isFormChanged() && isAllRequiredFieldsFilled()) ? "pointer" : "not-allowed",
                  transition: "background-color 0.3s"
                }}>
                  Αποθήκευση
                </button>
              </div>
            )}
            
          </div>
          )}

          {/* Life Events Section */}
          {foundPet && !isNewRecord && (
          <div className="PetRecordForm-section">
            <h2 className="PetRecordForm-section-title">Συμβάντα Ζωής</h2>
           {/* found lost buttons */}
           {/* <div style={{ display: "flex", gap: "10px", marginTop: "15px", marginBottom: "15px" }}>
  


</div> */}
<div style={{ display: "flex", gap: "10px", marginTop: "15px", marginBottom: "15px" }}>

  <div 
    className="PetRecordForm-btn-wrapper"
    title={foundPet?.lastDeclarationType === "lost" ? "Δεν μπορείτε να δηλώσετε νέα απώλεια ενώ υπάρχει ήδη ενεργή δήλωση απώλειας" : "Αναφορά απώλειας κατοικίδιου"}
  >
    <button 
      type="button"
      onClick={() => {
        if (searchMicrochip) {
          sessionStorage.setItem("petRecordSearch", searchMicrochip);
        }
        if (foundPet?.id && foundPet?.microchip) {
          sessionStorage.setItem("currentPetForDeclaration", JSON.stringify({
            petId: foundPet.id,
            microchip: foundPet.microchip,
            petName: foundPet.name,
            petType: foundPet.species
          }));
        }
        navigate("/lost-pet-declaration");
      }}
      disabled={foundPet?.lastDeclarationType === "lost"}
      className="PetRecordForm-btn-loss"
    >
      Απώλεια
    </button>
  </div>

  <div 
    className="PetRecordForm-btn-wrapper"
    title={foundPet?.lastDeclarationType !== "lost" ? "Πρέπει να υπάρχει ενεργή δήλωση απώλειας για να δηλώσετε εύρεση" : "Αναφορά εύρεσης κατοικίδιου"}
  >
    <button 
      type="button"
      onClick={() => {
        if (searchMicrochip) {
          sessionStorage.setItem("petRecordSearch", searchMicrochip);
        }
        if (foundPet?.id && foundPet?.microchip) {
          sessionStorage.setItem("currentPetForDeclaration", JSON.stringify({
            petId: foundPet.id,
            microchip: foundPet.microchip,
            petName: foundPet.name,
            petType: foundPet.species
          }));
        }
        navigate("/found-pet-declaration");
      }}
      disabled={foundPet?.lastDeclarationType !== "lost"}
      className="PetRecordForm-btn-found"
    >
      Εύρεση
    </button>
  </div>

</div>
            
            <div className="PetRecordForm-grid-2" style={{ borderTop: "1px solid #eee", paddingTop: "20px", marginTop: "20px" }}>
              <div className="PetRecordForm-field">
                {/* <label className="PetRecordForm-label">Τύπος Συμβάντος</label> */}
                <div className="PetRecordForm-radio-group">
                  <label className="PetRecordForm-radio-label" style={{ opacity: foundPet?.lastDeclarationType === "lost" ? 0.5 : 1, cursor: foundPet?.lastDeclarationType === "lost" ? "not-allowed" : "pointer" }}>
                    <input
                      type="radio"
                      name="lifeEventType"
                      value="transfer"
                      checked={formData.lifeEventType === "transfer"}
                      onChange={handleInputChange}
                      disabled={foundPet?.lastDeclarationType === "lost"}
                    />
                    <span className="PetRecordForm-radio-custom"></span>
                    Μεταβίβαση
                  </label>
                  <label className="PetRecordForm-radio-label" style={{ opacity: foundPet?.lastDeclarationType === "lost" ? 0.5 : 1, cursor: foundPet?.lastDeclarationType === "lost" ? "not-allowed" : "pointer" }}>
                    <input
                      type="radio"
                      name="lifeEventType"
                      value="adoption"
                      checked={formData.lifeEventType === "adoption"}
                      onChange={handleInputChange}
                      disabled={foundPet?.lastDeclarationType === "lost"}
                    />
                    <span className="PetRecordForm-radio-custom"></span>
                    Υιοθεσία
                  </label>
                  <label className="PetRecordForm-radio-label" style={{ opacity: foundPet?.lastDeclarationType === "lost" ? 0.5 : 1, cursor: foundPet?.lastDeclarationType === "lost" ? "not-allowed" : "pointer" }}>
                    <input
                      type="radio"
                      name="lifeEventType"
                      value="foster"
                      checked={formData.lifeEventType === "foster"}
                      onChange={handleInputChange}
                      disabled={foundPet?.lastDeclarationType === "lost"}
                    />
                    <span className="PetRecordForm-radio-custom"></span>
                    Αναδοχή
                  </label>
                  {foundPet.gender === "Θηλυκό" && (
                  <label className="PetRecordForm-radio-label" style={{ opacity: foundPet?.lastDeclarationType === "lost" ? 0.5 : 1, cursor: foundPet?.lastDeclarationType === "lost" ? "not-allowed" : "pointer" }}>
                    <input
                      type="radio"
                      name="lifeEventType"
                      value="birth"
                      checked={formData.lifeEventType === "birth"}
                      onChange={handleInputChange}
                      disabled={foundPet?.lastDeclarationType === "lost"}
                    />
                    <span className="PetRecordForm-radio-custom"></span>
                    Γέννηση
                  </label>
                  )}

                </div>
              </div>
            </div>

            {/* Birth Count Field - Only show when "Γέννηση" is selected */}
            {formData.lifeEventType === "birth" && (
              <div style={{ marginTop: "20px", display: "flex", gap: "12px", alignItems: "flex-start" }}>
                <div className={"PetRecordForm-field " + (errors.numberOfbirths ? "hasError" : "")} style={{ flex: "0 0 20%" }}>
                  <label className="PetRecordForm-label">Αριθμός Νεογνών*</label>
                  <input
                    className="PetRecordForm-input"
                    type="number"
                    name="numberOfbirths"
                    value={formData.numberOfbirths}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    placeholder="0"
                    min="1"
                    style={{ fontSize: "13px", padding: "8px 10px" }}
                  />
                  {errors.numberOfbirths && <div className="PetRecordForm-error"><i className="fa-solid fa-exclamation-triangle"></i> {errors.numberOfbirths}</div>}
                </div>
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-start", paddingTop: "22px" }}>
                  <button 
                    type="button" 
                    className="PetRecordForm-btn" 
                    onClick={handleLifeEventSubmit}
                    disabled={!formData.numberOfbirths || formData.numberOfbirths < 1}
                    style={{ 
                      backgroundColor: (formData.numberOfbirths && formData.numberOfbirths >= 1) ? "#1ec8bb" : "#ccc",
                      color: (formData.numberOfbirths && formData.numberOfbirths >= 1) ? "white" : "#999",
                      padding: "10px 20px",
                      fontSize: "14px",
                      minWidth: "auto",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      cursor: (formData.numberOfbirths && formData.numberOfbirths >= 1) ? "pointer" : "not-allowed",
                      border: "none",
                      borderRadius: "6px",
                    }}
                  >
                    Εισαγωγή
                  </button>
                </div>
              </div>
            )}

            {/* <div className="PetRecordForm-grid-2"> */}
              {/* <div className="PetRecordForm-field">
                <label className="PetRecordForm-label">Ημερομηνία Συμβάντος</label>
                <DatePicker
                  selected={formData.lifeEventDate ? new Date(formData.lifeEventDate) : null}
                  onChange={(date) => setFormData({ ...formData, lifeEventDate: date ? date.toISOString().split('T')[0] : '' })}
                  value={formData.lifeEventDate}
                  positionTop={true}
                />
              </div> */}
            {/* </div> */}

            {(formData.lifeEventType === "transfer" || formData.lifeEventType === "adoption" || formData.lifeEventType === "foster") && (
              <div style={{ marginTop: "20px" }}>
                <h3 style={{ fontSize: "15px", fontWeight: "600", marginBottom: "15px", color: "#333" }}>Στοιχεία Νέου Ιδιοκτήτη</h3>
                <div style={{ display: "flex", gap: "12px", marginBottom: "15px", alignItems: "flex-start" }}>
                  <div className={"PetRecordForm-field " + (errors.newOwnerAFM ? "hasError" : "")} style={{ flex: "0 0 30%" }}>
                    <label className="PetRecordForm-label">ΑΦΜ*</label>
                    <input
                      className="PetRecordForm-input"
                      type="text"
                      name="newOwnerAFM"
                      value={formData.newOwnerAFM}
                      onChange={handleInputChange}
                      onBlur={handleBlur}
                      maxLength="9"
                      style={{ fontSize: "13px", padding: "8px 10px" }}
                    />
                    {errors.newOwnerAFM && <div className="PetRecordForm-error"><i className="fa-solid fa-exclamation-triangle"></i> {errors.newOwnerAFM}</div>}
                  </div>
                  <div className={"PetRecordForm-field " + (errors.newOwnerPhone ? "hasError" : "")} style={{ flex: "0 0 30%" }}>
                    <label className="PetRecordForm-label">Τηλέφωνο*</label>
                    <div style={{ display: "flex", alignItems: "center", border: errors.newOwnerPhone ? "1px solid #dc3545" : "1px solid #ddd", borderRadius: "6px", overflow: "hidden" }}>
                      <CountryCodeSelector 
                        countryCode={formData.newOwnerCountryCode}
                        onCountryCodeChange={(code) => setFormData(prev => ({ ...prev, newOwnerCountryCode: code }))}
                      />
                      <input
                        className="PetRecordForm-input"
                        type="text"
                        name="newOwnerPhone"
                        value={formData.newOwnerPhone}
                        onChange={handleInputChange}
                        onBlur={handleBlur}
                        style={{ border: "none", flex: 1, padding: "8px 10px", fontSize: "13px" }}
                      />
                    </div>
                    {errors.newOwnerPhone && <div className="PetRecordForm-error"><i className="fa-solid fa-exclamation-triangle"></i> {errors.newOwnerPhone}</div>}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-start", paddingTop: "22px" }}>
                    <button 
                      type="button" 
                      className="PetRecordForm-btn" 
                      onClick={handleLifeEventSubmit}
                      disabled={!formData.newOwnerAFM || !formData.newOwnerPhone || !/^\d{9}$/.test(formData.newOwnerAFM) || !/^\d{10}$/.test(formData.newOwnerPhone)}
                      style={{ 
                        backgroundColor: (/^\d{9}$/.test(formData.newOwnerAFM) && /^\d{10}$/.test(formData.newOwnerPhone)) ? "#1ec8bb" : "#ccc",
                        color: (/^\d{9}$/.test(formData.newOwnerAFM) && /^\d{10}$/.test(formData.newOwnerPhone)) ? "white" : "#999",
                        padding: "10px 20px",
                        fontSize: "14px",
                        minWidth: "auto",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        cursor: (formData.newOwnerAFM && formData.newOwnerPhone && formData.newOwnerAFM.length === 9 && formData.newOwnerPhone.length === 10) ? "pointer" : "not-allowed",
                        border: "none",
                        borderRadius: "6px",
                      }}
                    >
                      Εισαγωγή
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
          )}

        </div>
    <AlertModal 
      open={alertOpen} 
      message={alertMessage} 
      type={alertType}
      onClose={() => setAlertOpen(false)}
    />
    </div>
  );
};

export default PetRecordForm;
