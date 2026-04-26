// import React, { useState } from "react";
import { Link } from "react-router-dom";
import { MdOutlineSaveAs } from "react-icons/md";
import { MdDeleteForever, MdSearch, MdKeyboardArrowDown, MdKeyboardArrowUp, MdModeEdit, MdUndo, MdAdd, MdClose } from "react-icons/md"; 
import { CiCirclePlus } from "react-icons/ci";
import React, { useState, useRef, useEffect } from "react";
import "./HealthBooklet_Vet.css";
import Breadcrumbs from "../components/Breadcrumps";
import DatePicker from "../components/DatePicker";
import AlertModal from "../components/AlertModal";
import { isoToday, isoNDaysAgo } from "../utils";
import { BsArrowsFullscreen } from "react-icons/bs";
import { LuDownload } from "react-icons/lu";
import { FiPrinter } from "react-icons/fi";
import { BiExitFullscreen } from "react-icons/bi";


// Vaccines by species
const vaccinesBySpecies = {
  "Σκύλος": [
    "DHPP (Πολυδύναμο: Μόρβα, Ηπατίτιδα, Παρβοϊός, Παραϊνφλουέντζα)",
    "Λύσσα (Rabies)",
    "Λεπτοσπείρωση (Leptospirosis)",
    "Λεϊσμανίαση / Καλαζάρ (Leishmaniasis)",
    "Τραχειοβρογχίτιδα (Kennel Cough / Bordetella)",
    "Ερπητοϊός (Herpes virus - κυρίως για αναπαραγωγή)"
  ],
  "Γάτα": [
    "FVRCP (Τριπλό: Ρινοτραχειίτιδα, Καλυκοϊός, Πανλευκοπενία)",
    "Λύσσα (Rabies)",
    "Λευχαιμία (FeLV)",
    "Χλαμύδια (Chlamydia felis)"
  ],
  "Κουνέλι": [
    "Μυξωμάτωση (Myxomatosis)",
    "Αιμορραγική Νόσος τύπου 1 (RHD1)",
    "Αιμορραγική Νόσος τύπου 2 (RHD2)"
  ]
};
const surgeriesBySpecies = {
  "Σκύλος": {
    "Ρουτίνας / Πρόληψης": [
      "Καθαρισμός Δοντιών / Αποτρύγωση (Dental Scaling)"
    ],
    "Μαλακά Μόρια & Έκτακτα": [
      "Συστροφή Στομάχου (GDV)",
      "Πυομήτρα (Pyometra )",
      "Αφαίρεση ξένου σώματος (Εντεροτομή / Γαστροτομή)",
      "Αφαίρεση όγκων (Tumor removal / Biopsy)",
      "Κυστεοτομή (Αφαίρεση λίθων από την κύστη)"
    ],
    "Ορθοπεδικά": [
      "Ρήξη Χιαστού (TPLO / TTA / Lateral Suture)",
      "Εξάρθρημα Επιγονατίδας (Patellar Luxation)",
      "Κατάγματα (Οστεοσύνθεση)"
    ]
  },
  "Γάτα": {
    "Ρουτίνας / Πρόληψης": [
      "Καθαρισμός & Εξαγωγές δοντιών (FORL/Στοματίτιδα)"
    ],
    "Μαλακά Μόρια & Έκτακτα": [
      "Ουρηθροστομή (Perineal Urethrostomy)",
      "Πυομήτρα (Pyometra)",
      "Αποκατάσταση τραυμάτων",
      "Μαστεκτομή (Νεοπλασίες μαστού)"
    ],
    "Ορθοπεδικά": [
      "Κατάγματα (Πτώσεις - High Rise Syndrome)",
      "Ακρωτηριασμός (Σοβαρός τραυματισμός ουράς ή άκρου)"
    ]
  },
  "Κουνέλι": {
    "Οδοντιατρικά (Πολύ Συχνά)": [
      "Τρόχισμα δοντιών / Malocclusion",
      "Εξαγωγή δοντιών"
    ],
    "Μαλακά Μόρια": [
      "Διάνοιξη Αποστημάτων (Abscess removal)",
      "Ερευνητική Λαπαροτομία (έμφραξη εντέρου)"
    ]
  }
};

const vaccinesDB = [
  "Nobivac DHPPi",
  "Nobivac Lepto",
  "Nobivac Rabies",
  "Vangaurd Plus 5",
  "Eurican DAP",
  "Rabisin",
  "Bronchicine CAe"
];

const actionOptions = [
  "Εμβολιασμός",
  "Χειρουργείο",
  "Στείρωση",
  "Εξέταση"
];


const FormRow = ({ children }) => {
  return (
    <div style={{ display: "flex", gap: "20px", marginBottom: "20px" }}>
      {children}
    </div>
  );
};
const FormSection = ({ title, children }) => {
  return (
    <div className="form-section" style={{marginBottom: "20px" }}> 
      <h2 className="HealthBooklet-booklet-section-title">{title}</h2>
      {children}
    </div>
  );
};
const HistoryRow = ({ date, title, subtitle }) => (
  <div className="HistoryRow">
    <div className="HistoryRow-date">{date}</div>
    <div className="HistoryRow-content">
      <div className="HistoryRow-title">{title}</div>
      {subtitle && <div className="HistoryRow-subtitle">{subtitle}</div>}
    </div>
  </div>
);


const HealthBooklet = () => {

    const [formData, setFormData] = useState({
        sterilization: false,
        sterilizationDate: "",
        surgeryType: [],
        surgeryDate: [],  
        vaccines: [],
        name: "",
        size: "",
        numberOfbirths: "",
        dateOfbirths: [],
        visitsHistory: [],
      });
    const actionMenuRef = useRef(null);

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

    const [searchMicrochip, setSearchMicrochip] = useState("");
     const [searchError, setSearchError] = useState("");
     const [errors, setErrors] = useState({});
    const [foundPet, setFoundPet] = useState(null);
  const [dateKey, setDateKey] = useState(0);
     
    const [actionType, setActionType] = useState("Εμβολιασμός");
    const [showActionMenu, setShowActionMenu] = useState(false); // Controls the dropdown visibility
    
    const [actionDate, setActionDate] = useState(""); 
    
    const [vaccineSearch, setVaccineSearch] = useState("");
    const [surgerySearch, setSurgerySearch] = useState("");
    const [otherActionDetails, setOtherActionDetails] = useState("");
    const [showVaccineSuggestions, setShowVaccineSuggestions] = useState(false);
    const [showSurgerySuggestions, setShowSurgerySuggestions] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [selectedTransferOption, setSelectedTransferOption] = useState("");

    const isActionFormValid = () => {
        // Valid if: Action is selected AND Details are typed AND Date is picked
        const hasType = !!actionType;
        let detailsValue = "";
        if (actionType === "Εμβολιασμός") {
            detailsValue = vaccineSearch;
        } else if (actionType === "Χειρουργείο") {
            detailsValue = surgerySearch;
        }
        const hasDetails = detailsValue && detailsValue.trim().length > 0;
        const hasDate = !!actionDate;
        // enforce date range
        const minDate = isoNDaysAgo(14);
        const maxDate = isoToday();
        let dateInRange = true;
        if (hasDate) {
          const d = new Date(actionDate);
          dateInRange = !(isNaN(d.getTime()) || d < new Date(minDate) || d > new Date(maxDate));
        } else {
          dateInRange = false;
        }
        let returnvalue = false;
        returnvalue = (actionType === "Εμβολιασμός") || (actionType === "Χειρουργείο")
          ? (hasType && hasDetails && hasDate && dateInRange) // If action requires details
          : (hasType && hasDate && dateInRange);              // Else (for Στείρωση and Εξέταση)
        return returnvalue;
    };

    useEffect(() => {
        const handleClickOutside = (e) => {
            // If menu is open AND click is OUTSIDE the ref element
            if (showActionMenu && actionMenuRef.current && !actionMenuRef.current.contains(e.target)) {
                setShowActionMenu(false);
            }
            // Also close vaccine suggestions if clicking outside
            if (showVaccineSuggestions && e.target.closest(".Vaccine-search-wrapper") === null) {
                setShowVaccineSuggestions(false);
            }
            // Also close surgery suggestions if clicking outside
            if (showSurgerySuggestions && e.target.closest(".Surgery-search-wrapper") === null) {
                setShowSurgerySuggestions(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [showActionMenu, showVaccineSuggestions, showSurgerySuggestions]);

    const handleSearchMicrochipChange = (e) => {
    const { value } = e.target;
    setSearchMicrochip(value);
    if (value && value.length > 0) {
      const digits = value.replace(/\D/g, '').length;
      if (digits < 15) {
        setSearchError(`Εισάγετε ακόμα ${15 - digits} ψηφίο/ψηφία`);
      } else if (digits > 15) {
        setSearchError(`Πολλά ψηφία (απαιτούνται 15)`);
      } else {
        setSearchError("");
      }
    } else {
      setSearchError("");
    }
  };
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
  const ReadOnlyField = ({ label, value }) => (
    <div className="HealthBooklet-field">
      <label className="HealthBooklet-label">{label}</label>
      <div style={{ 
        color: "#333",
        fontSize: "14px",
        minHeight: "30px", // Reduced height slightly
        borderTop: "1px solid #e0e0e0", // Changed to 1px bottom border
        width: "65%", // Occupy full width of the grid column
        display: "flex",
        alignItems: "center",
        paddingBottom: "5px"
      }}>
        {value || "-"}
      </div>
    </div>
  );

  const handleSearchMicrochip = async (e) => {
    e.preventDefault();
    if (!/^\d{15}$/.test(searchMicrochip)) {
      const digits = searchMicrochip.replace(/\D/g, '').length;
      setSearchError(`Το Microchip πρέπει να έχει ακριβώς 15 ψηφία (δώσατε ${digits})`);
      return;
    }
    setSearchError("");

    try {
      const response = await fetch(`http://localhost:3001/petRecords?microchip=${searchMicrochip}`);
      if (!response.ok) throw new Error("Network response was not ok");
      
      const data = await response.json();
      
      if (data.length > 0) {
        setFoundPet(data[0]); // Take the first result
      } else {
        setFoundPet(null);
        setSearchError("Δεν βρέθηκε κατοικίδιο με αυτό το microchip.");
      }
    } catch (error) {
      console.error("Search error:", error);
      setSearchError("Σφάλμα κατά την αναζήτηση.");
    }
  };

  const handleVaccineChange = (e) => {
        setVaccineSearch(e.target.value);
        setShowVaccineSuggestions(true);
    };

    const selectVaccine = (vac) => {
        setVaccineSearch(vac);
        setShowVaccineSuggestions(false);
    };

    const selectSurgery = (surgery) => {
        setSurgerySearch(surgery);
        setShowSurgerySuggestions(false);
    };

  const handleActionSubmit = async (e) => {
    e.preventDefault(); 

    if (!isActionFormValid()) return;

    try {
        let detailText = "";
        if (actionType === "Εμβολιασμός") {
            detailText = vaccineSearch;
        } else if (actionType === "Χειρουργείο") {
            detailText = surgerySearch;
        } else if (actionType === "Εξέταση") {
            detailText = otherActionDetails;
        } else if (actionType === "Στείρωση") {
            detailText = otherActionDetails || "Στείρωση";
        }
        
        const newEvent = {
            type: actionType,
            detail: detailText,
            date: actionDate,
            createdAt: new Date().toISOString()
        };

        let updatedPet = { ...foundPet };

        if (!updatedPet.vaccines) updatedPet.vaccines = [];
        if (!updatedPet.surgeries) updatedPet.surgeries = [];
        if (!updatedPet.visitsHistory) updatedPet.visitsHistory = [];

        if (actionType === "Εμβολιασμός") {
            updatedPet.vaccines.push(newEvent);
        
        } else if (actionType === "Χειρουργείο") {
            updatedPet.surgeries.push(newEvent);
            
        } else if (actionType === "Στείρωση") {
            updatedPet.surgeries.push(newEvent); 
            updatedPet.sterilized = true;
            
        } else {
            updatedPet.visitsHistory.push(newEvent);
        }

        const response = await fetch(
            `http://localhost:3001/petRecords/${foundPet.id}`,
            {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updatedPet)
            }
        );

        if (!response.ok) throw new Error("Save failed");
        showAlert("Η ιατρική πράξη αποθηκεύτηκε επιτυχώς!", "success");
        
        setFoundPet(updatedPet);

        // Reset
        setVaccineSearch("");
        setSurgerySearch("");
        setActionDate("");
        setDateKey(prev => prev + 1);
        setActionType("Εμβολιασμός");

    } catch (err) {
        console.error(err);
        showAlert("Σφάλμα κατά την αποθήκευση", "error");
    }
};
    // Filter vaccines based on input and species
    const getVaccinesForSpecies = () => {
        if (!foundPet || !foundPet.species) return [];
        return vaccinesBySpecies[foundPet.species] || [];
      };
      
      const getSurgeriesForSpecies = () => {
        if (!foundPet || !foundPet.species) return [];
        const surgeries = surgeriesBySpecies[foundPet.species];
        if (!surgeries) return [];
        // Flatten the nested object into a single array
        return Object.values(surgeries).flat();
      };
      
    const filteredVaccines = getVaccinesForSpecies().filter(v => 
        v.toLowerCase().includes(vaccineSearch.toLowerCase())
    );
    const filteredSurgeries = getSurgeriesForSpecies().filter(s => 
        s.toLowerCase().includes(surgerySearch.toLowerCase())
    );
    // Fullscreen handler - Show only the booklet
    const handleFullscreen = async () => {
        const element = document.querySelector(".HealthBooklet-left-panel");
        if (element) {
            try {
                if (element.requestFullscreen) {
                    await element.requestFullscreen();
                    setIsFullscreen(true);
                } else if (element.webkitRequestFullscreen) {
                    await element.webkitRequestFullscreen();
                    setIsFullscreen(true);
                } else if (element.msRequestFullscreen) {
                    await element.msRequestFullscreen();
                    setIsFullscreen(true);
                }
            } catch (error) {
                console.error("Fullscreen error:", error);
            }
        }
    };

    // Exit fullscreen handler
    const handleExitFullscreen = () => {
        if (document.fullscreenElement || document.webkitFullscreenElement) {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            } else if (document.msExitFullscreen) {
                document.msExitFullscreen();
            }
            setIsFullscreen(false);
        }
    };

    // Listen for fullscreen changes
    useEffect(() => {
        const handleFullscreenChange = () => {
            if (!document.fullscreenElement && !document.webkitFullscreenElement) {
                setIsFullscreen(false);
            }
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
        };
    }, []);

    // Print handler - Hide everything except booklet
    const handlePrint = () => {
        // Temporarily hide navbar and other elements
        const navbar = document.querySelector('nav') || document.querySelector('.Navbar');
        const header = document.querySelector('.HealthBooklet-header');
        const rightPanel = document.querySelector('.HealthBooklet-right-panel');
        const searchInput = document.querySelector('.HealthBooklet-search');
        
        const elementsTohide = [navbar, header, rightPanel, searchInput].filter(el => el);
        elementsTohide.forEach(el => el.style.display = 'none');
        
        setTimeout(() => {
            window.print();
            elementsTohide.forEach(el => el.style.display = '');
        }, 100);
    };

    // PDF Download handler - Capture entire booklet
    const handleDownloadPDF = async () => {
        try {
            const html2pdf = (await import('html2pdf.js')).default;
            const element = document.querySelector(".HealthBooklet-left-panel");
            
            if (element) {
                // Clone the element for PDF generation
                const cloneElement = element.cloneNode(true);
                
                // Remove overflow constraints so all content is visible
                cloneElement.style.maxHeight = 'none';
                cloneElement.style.overflow = 'visible';
                cloneElement.style.position = 'relative';
                cloneElement.style.height = 'auto';
                
                // Hide the button bar
                const buttonBar = cloneElement.querySelector('div:first-child');
                if (buttonBar) {
                    buttonBar.style.display = 'none';
                }
                
                // Create temporary container
                const tempDiv = document.createElement('div');
                tempDiv.style.position = 'fixed';
                tempDiv.style.top = '-10000px';
                tempDiv.style.left = '-10000px';
                tempDiv.style.width = element.offsetWidth + 'px';
                tempDiv.appendChild(cloneElement);
                document.body.appendChild(tempDiv);
                
                // Give it time to render
                await new Promise(resolve => setTimeout(resolve, 200));
                
                const options = {
                    margin: 10,
                    filename: `HealthBooklet_${foundPet.microchip}.pdf`,
                    image: { type: 'jpeg', quality: 0.98 },
                    html2canvas: { 
                        scale: 2, 
                        useCORS: true, 
                        logging: false, 
                        allowTaint: true,
                        backgroundColor: '#ffffff'
                    },
                    jsPDF: { orientation: 'portrait', unit: 'mm', format: 'a4' },
                    pagebreak: { mode: 'avoid-all' }
                };
                
                await html2pdf().set(options).from(cloneElement).save();
                
                // Clean up
                document.body.removeChild(tempDiv);
            }
        } catch (error) {
            console.error("PDF download error:", error);
        }
    };









  return (
   <div className="Page">
      <Breadcrumbs />
      <h1  style={{ textAlign: "left" }}>Βιβλιάριο Υγείας Κατοικιδίου</h1>

      <div className="HealthBooklet-header">
        <div className="HealthBooklet-search" style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <input
              type="text"
              placeholder=" Εισάγετε το microchip για να εμφανιστεί το βιβλιάριο υγείας"
              className="HealthBooklet-search-input"
              value={searchMicrochip}
              onChange={handleSearchMicrochipChange}
              maxLength="15"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSearchMicrochip(e);
                }
              }}
            />
            <button className="HealthBooklet-search-btn" 
              onClick={handleSearchMicrochip} 
              disabled={!/^\d{15}$/.test(searchMicrochip)} 
              style={{ opacity: /^\d{15}$/.test(searchMicrochip) ? 1 : 0.5, cursor: /^\d{15}$/.test(searchMicrochip) ? "pointer" : "not-allowed" }}
              >Αναζήτηση</button>
          </div>
          {searchError && <div className="HealthBooklet-error" style={{ fontSize: "13px", color: "#dc3545" }}>{searchError}</div>}
        </div>
     </div>
    {foundPet && (
  // 1. MAIN SPLIT CONTAINER
  <div className="HealthBooklet-content">
    
    {/* --- LEFT PANEL: YOUR ORIGINAL CONTENT (RESIZED) --- */}
    <div className="HealthBooklet-left-panel">
      
      {/* Booklet Action Buttons - Top Sticky */}
      <div style={{ 
        display: "flex", 
        gap: "8px", 
        // marginBottom: "20px", 
        justifyContent: "flex-end",
        position: "sticky",
        top: "0",
        // backgroundColor: "white",
        padding: "2px 0",//SE FULLSCREEN PARAPANW
        zIndex: "50",
        // borderBottom: "1px solid #eee"
      }}>
        <button
          type="button"
          onClick={handlePrint}
          title="Εκτύπωση"
          style={{
            backgroundColor: "#6c757d",
            color: "white",
            border: "none",
            padding: "10px 12px",
            borderRadius: "6px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "6px",
            fontSize: "14px",
            fontWeight: "500",
            transition: "background 0.2s"
          }}
          onMouseEnter={(e) => e.target.style.backgroundColor = "#5a6268"}
          onMouseLeave={(e) => e.target.style.backgroundColor = "#6c757d"}
        >
          <FiPrinter size={18} />
        </button>

        <button
          type="button"
          onClick={handleDownloadPDF}
          title="Κατέβασμα ως PDF"
          style={{
            backgroundColor: "#28a745",
            color: "white",
            border: "none",
            padding: "10px 12px",
            borderRadius: "6px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "6px",
            fontSize: "14px",
            fontWeight: "500",
            transition: "background 0.2s"
          }}
          onMouseEnter={(e) => e.target.style.backgroundColor = "#218838"}
          onMouseLeave={(e) => e.target.style.backgroundColor = "#28a745"}
        >
          <LuDownload size={18} />
        </button>

        <button
          type="button"
          onClick={isFullscreen ? handleExitFullscreen : handleFullscreen}
          title={isFullscreen ? "Έξοδος από πλήρη οθόνη" : "Πλήρη οθόνη"}
          style={{
            backgroundColor: isFullscreen ? "#dc3545" : "#1ec8bb",
            color: "white",
            border: "none",
            padding: "10px 12px",
            borderRadius: "6px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "6px",
            fontSize: "14px",
            fontWeight: "600",
            transition: "all 0.2s",
            boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
          }}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = isFullscreen ? "#c82333" : "#17b3a7";
            e.target.style.boxShadow = "0 4px 8px rgba(0,0,0,0.15)";
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = isFullscreen ? "#dc3545" : "#1ec8bb";
            e.target.style.boxShadow = "0 2px 4px rgba(0,0,0,0.1)";
          }}
        >
          {isFullscreen ? <BiExitFullscreen size={18} /> : <BsArrowsFullscreen size={18} />}
        </button>
      </div>
      
      {/* Photo & Microchip - LEFT ALIGNED */}
      <div style={{ marginBottom: "20px", display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
        <div style={{ 
          width: "100px", // Fixed width for consistency
          height: "100px", 
          marginBottom: "10px",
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
            <span style={{color: "#999", fontSize: "12px"}}>No Image</span>
          )}
        </div>
        <label className="HealthBooklet-label" style={{ color: "#000000" }}>Microchip</label>
        <strong style={{ fontSize: "16px", color: "rgba(30, 200, 187, 1)", fontWeight: "700" }}>#{foundPet.microchip}</strong>
        </div>

      {/* --- ALL YOUR IDENTITY FIELDS --- */}
<FormSection title="Ταυτότητα Κατοικιδίου"/>

{/* Row 1 */}
<div className="HealthBooklet-grid-2">
  <ReadOnlyField label="Όνομα" value={foundPet.name} />
  <ReadOnlyField label="Φύλο" value={foundPet.gender} />
</div>

{/* Row 2 */}
<div className="HealthBooklet-grid-2">
  <ReadOnlyField label="Ηλικία" value={`${foundPet.age} ${foundPet.ageUnit}`} />
  <ReadOnlyField label="Μέγεθος" value={foundPet.size} />
</div>

{/* Row 3 */}
<div className="HealthBooklet-grid-2">
  <ReadOnlyField label="Ράτσα" value={foundPet.breed} />
  <ReadOnlyField 
    label="Ομάδα Αίματος" 
    value={
      foundPet.bloodType + 
      (foundPet.species === "Σκύλος" && foundPet.additionalDEA && foundPet.additionalDEA.length > 0 
        ? ` , ${foundPet.additionalDEA.join(", ")}` 
        : "")
    } 
  />
</div>

{/* Row 4 (Conditional) */}
{foundPet.gender === "Θηλυκό" && (
  <div className="HealthBooklet-grid-2">
     {/* If you want this to span 2 columns, you can add style={{gridColumn: "span 2"}} to the parent div or the field */}
    <ReadOnlyField label="Γεννήσεις" value={foundPet.numberOfbirths ? `${foundPet.numberOfbirths}` : '-'}  />
    {/* Empty div to keep grid alignment if needed, or leave empty */}
    <div></div> 
  </div>
)}
<FormSection title="Στοιχεία Ιδιοκτήτη"/>
<div className="HealthBooklet-grid-2">
  <ReadOnlyField label="ΑΦΜ" value={foundPet.ownerAFM} />
  <ReadOnlyField label="Τηλέφωνο" value={foundPet.ownerPhone} />
</div>
      {/* --- THE "WHOLES" (HISTORY SECTIONS) --- */}
      {/* These will stack vertically in the left panel */}
      <div style={{ marginTop: "20px" }}>
        <FormSection title="Εμβολιασμοί">
          {foundPet.vaccines && foundPet.vaccines.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {foundPet.vaccines
                .sort((a, b) => new Date(b.date) - new Date(a.date))
                .map((v, idx) => (
                  <div 
                    key={idx}
                    style={{
                      padding: "12px 14px",
                      backgroundColor: "rgba(30, 200, 187, 0.05)",
                      borderLeft: "3px solid #1ec8bb",
                      borderRadius: "4px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "12px"
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: "12px", color: "#999", fontWeight: "500", marginBottom: "4px" }}>
                        {v.date}
                      </div>
                      <div style={{ fontSize: "14px", color: "#333", fontWeight: "500" }}>
                        {v.detail}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <div className="EmptyState" style={{ textAlign: "", color: "#999", padding: "20px 0" }}>
              Δεν υπάρχουν καταχωρημένοι εμβολιασμοί
            </div>
          )}
        </FormSection>
       <FormSection title="Στείρωση">
        {foundPet.surgeries?.some(s => s.type === "Στείρωση") ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {[...foundPet.surgeries]
              .filter(s => s.type === "Στείρωση")
              .sort((a, b) => new Date(b.date) - new Date(a.date))
              .map((s, idx) => (
                <div 
                  key={idx}
                  style={{
                    padding: "12px 14px",
                    backgroundColor: "rgba(220, 53, 69, 0.05)",
                    borderLeft: "3px solid #dc3545",
                    borderRadius: "4px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start"
                  }}
                >
                  <div>
                    <div style={{ fontSize: "12px", color: "#999", fontWeight: "500", marginBottom: "4px" }}>
                      {s.date}
                    </div>
                    <div style={{ fontSize: "14px", color: "#333", fontWeight: "500" }}>
                      {s.detail || "Στείρωση"}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          <div style={{ padding: "20px 0", textAlign: "", color: "#999" }}>Όχι</div>
        )}
      </FormSection>

       <FormSection title="Χειρουργεία">
          {foundPet.surgeries?.some(s => s.type !== "Στείρωση") ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {[...foundPet.surgeries]
                .filter(s => s.type !== "Στείρωση")
                .sort((a, b) => new Date(b.date) - new Date(a.date))
                .map((s, idx) => (
                  <div 
                    key={idx}
                    style={{
                      padding: "12px 14px",
                      backgroundColor: "rgba(255, 193, 7, 0.05)",
                      borderLeft: "3px solid #ffc107",
                      borderRadius: "4px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start"
                    }}
                  >
                    <div>
                      <div style={{ fontSize: "12px", color: "#999", fontWeight: "500", marginBottom: "4px" }}>
                        {s.date}
                      </div>
                      <div style={{ fontSize: "14px", color: "#333", fontWeight: "500" }}>
                        {`${s.type} — ${s.detail}`}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <div style={{ padding: "20px 0", textAlign: "", color: "#999" }}>
              Δεν υπάρχουν χειρουργεία
            </div>
          )}
        </FormSection>

        <FormSection title="Γέννηση">
          {foundPet.visitsHistory && foundPet.visitsHistory.filter(v => v.type === "Γέννηση").length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {[...foundPet.visitsHistory]
                .filter(v => v.type === "Γέννηση")
                .sort((a, b) => new Date(b.date) - new Date(a.date))
                .map((v, idx) => (
                  <div 
                    key={idx}
                    style={{
                      padding: "12px 14px",
                      backgroundColor: "rgba(40, 167, 69, 0.05)",
                      borderLeft: "3px solid #28a745",
                      borderRadius: "4px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start"
                    }}
                  >
                    <div>
                      <div style={{ fontSize: "12px", color: "#999", fontWeight: "500", marginBottom: "4px" }}>
                        {v.date}
                      </div>
                      <div style={{ fontSize: "14px", color: "#000802", fontWeight: "600" }}>
                        {v.detail}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <div style={{ padding: "20px 0", textAlign: "", color: "#999" }}>
              Όχι
            </div>
          )}
        </FormSection>

      <FormSection title="Ιστορικό Επισκέψεων">
        {foundPet.visitsHistory && foundPet.visitsHistory.filter(v => v.type !== "Γέννηση").length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {[...foundPet.visitsHistory]
              .filter(v => v.type !== "Γέννηση")
              .sort((a, b) => new Date(b.date) - new Date(a.date))
              .map((v, idx) => (
                <div 
                  key={idx}
                  style={{
                    padding: "12px 14px",
                    backgroundColor: "rgba(172, 82, 211, 0.1)",
                    borderLeft: "3px solid #9769ba",
                    borderRadius: "4px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start"
                  }}
                >
                  <div>
                    <div style={{ fontSize: "12px", color: "#999", fontWeight: "500", marginBottom: "4px" }}>
                      {v.date}
                    </div>
                    <div style={{ fontSize: "14px", color: "#333", fontWeight: "500" }}>
                      {`${v.type} — ${v.detail}`}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          <div style={{ padding: "20px 0", textAlign: "", color: "#999" }}>
            Δεν υπάρχει ιστορικό επισκέψεων
          </div>
        )}
    </FormSection>

      </div>

    </div>

    {/* --- RIGHT PANEL: NEW MEDICAL ACTION (EMPTY FOR NOW) --- */}
    <div className="HealthBooklet-right-panel">
                <h2 style={{ fontSize: "20px", fontWeight: "700", marginBottom: "20px", color: "#333" }}>
                    Καινούρια Ιατρική Πράξη
                </h2>

                <div className="NewAction-container">
                    
                    <div 
                      className="ActionType-selector" 
                      onClick={() => setShowActionMenu(!showActionMenu)}
                      ref={actionMenuRef}
                    >
                        {actionType} 
                        {showActionMenu ? <MdKeyboardArrowUp /> : <MdKeyboardArrowDown />}
                        
                        {/* The Dropdown Menu */}
                        {showActionMenu && (
                          <div className="ActionType-menu">
                            {actionOptions.map((opt) => (
                              <div 
                                key={opt} 
                                className="ActionType-option"
                                onClick={(e) => {
                                  e.stopPropagation(); // Prevent closing immediately
                                  setActionType(opt);
                                  setShowActionMenu(false);
                                  // Reset vaccine-related fields when changing action type
                                  setVaccineSearch("");
                                  setShowVaccineSuggestions(false);
                                  setSelectedTransferOption("");
                                }}
                              >
                                {opt}
                              </div>
                            ))}
                          </div>
                        )}
                    </div>

                    <form onSubmit={(e) => handleActionSubmit(e)}>
                            <div className="NewAction-row">
                                
                                <div className="Vaccine-search-wrapper">
                               
                                <input 
                                    type="text" 
                                    placeholder={actionType === "Εμβολιασμός" ? "Όνομα εμβολίου..." : actionType==="Χειρουργείο" ?"Τύπος χειρουργείου..." :"Λεπτομέρειες..." }
                                    className="Vaccine-search-input"
                                    value={actionType === "Εμβολιασμός" ? vaccineSearch : actionType === "Χειρουργείο" ? surgerySearch : otherActionDetails}
                                    onChange={(e) => {
                                      if (actionType === "Εμβολιασμός") {
                                        setVaccineSearch(e.target.value);
                                        setShowVaccineSuggestions(true);
                                      } else if (actionType === "Χειρουργείο") {
                                        setSurgerySearch(e.target.value);
                                        setShowSurgerySuggestions(true);
                                      } else {
                                        setOtherActionDetails(e.target.value);
                                      }
                                    }}
                                    onFocus={() => {
                                      if (actionType === "Εμβολιασμός") {
                                        setShowVaccineSuggestions(true);
                                      } else if (actionType === "Χειρουργείο") {
                                        setShowSurgerySuggestions(true);
                                      }
                                    }}
                                    // onBlur={() => setTimeout(() => setShowVaccineSuggestions(false), 200)}
                                />
                                {(actionType==="Εμβολιασμός"|| actionType==="Χειρουργείο") &&
                                <MdSearch className="Vaccine-search-icon" size={20} />
                                }

                                {showVaccineSuggestions && filteredVaccines.length > 0 && actionType === "Εμβολιασμός" && (
                                    <div className="Vaccine-suggestions">
                                        {filteredVaccines.map((vac, idx) => (
                                            <div 
                                                key={idx} 
                                                className="Vaccine-suggestion-item"
                                                 onMouseDown={() => {
                                                    selectVaccine(vac);
                                                }}
                                            >
                                                {vac}
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {showSurgerySuggestions && filteredSurgeries.length > 0 && actionType === "Χειρουργείο" && (
                                    <div className="Vaccine-suggestions">
                                        {filteredSurgeries.map((surgery, idx) => (
                                            <div 
                                                key={idx} 
                                                className="Vaccine-suggestion-item"
                                                 onMouseDown={() => {
                                                    selectSurgery(surgery);
                                                }}
                                            >
                                                {surgery}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div style={{ width: "160px" }}>
                                <DatePicker 
                                key={dateKey}
                                    value={actionDate} 
                                    onChange={(date) => {
                                        // validate and set
                                        const minDate = isoNDaysAgo(14);
                                        const maxDate = isoToday();
                                        if (!date) {
                                          setErrors(prev => ({ ...prev, actionDate: `Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}` }));
                                          setActionDate("");
                                        } else {
                                          const d = new Date(date);
                                          if (isNaN(d.getTime()) || d < new Date(minDate) || d > new Date(maxDate)) {
                                            setErrors(prev => ({ ...prev, actionDate: `Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}` }));
                                            setActionDate(date);
                                          } else {
                                            if (errors.actionDate) setErrors(prev => ({ ...prev, actionDate: "" }));
                                            setActionDate(date);
                                          }
                                        }
                                    }} 
                                    placeholder="ΗΗ/ΜΜ/ΕΕΕΕ"
                                    size="small"
                                    minDate={isoNDaysAgo(14)}
                                    maxDate={isoToday()}
                                />
                                {errors.actionDate && <div className="HealthBooklet-error" style={{color: '#dc3545', fontSize: '12px', marginTop: '6px'}}>{errors.actionDate}</div>}
                            </div>
                        </div>
                        

                        <button 
            type="submit" 
            className="NewAction-submit"
            disabled={!isActionFormValid()}
            style={{
                position: "absolute",
                bottom: "20px",
                right: "20px",
                backgroundColor: isActionFormValid() ? "#28a745" : "#a8e6c3",
                cursor: isActionFormValid() ? "pointer" : "not-allowed",
                transition: "background-color 0.3s",
                color: "white",
                border: "none",
                padding: "10px 20px",
                borderRadius: "6px",
                fontSize: "14px",
                fontWeight: "600"
            }}
        >
            Υποβολή
        </button>
                    </form>
                </div>
            </div>

  </div>
)}
    <AlertModal 
      open={alertOpen} 
      message={alertMessage} 
      type={alertType}
      onClose={() => setAlertOpen(false)}
    />
    </div>
  );
};

export default HealthBooklet;
