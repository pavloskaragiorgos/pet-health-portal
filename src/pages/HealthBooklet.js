import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { MdDeleteForever, MdKeyboardArrowDown, MdKeyboardArrowUp, MdSearch } from "react-icons/md"; 
import "./HealthBooklet_Vet.css";
import "./HealthBooklet.css";
import "./PetDeclarations.css";
import Breadcrumbs from "../components/Breadcrumps";
import DatePicker from "../components/DatePicker";
import AlertModal from "../components/AlertModal";
import { BsArrowsFullscreen } from "react-icons/bs";
import { LuDownload } from "react-icons/lu";
import { FiPrinter } from "react-icons/fi";
import { BiExitFullscreen } from "react-icons/bi";
import html2pdf from "html2pdf.js";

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
  "Εξέταση",
  "Άλλο"
];

const transferOptions = [
  "Μεταβίβαση",
  "Υιοθεσία",
  "Αναδοχή",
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
    const navigate = useNavigate();
    
    // Owner authentication & pet loading
    const [user, setUser] = useState(null);
    const [pets, setPets] = useState([]);
    const [selectedPetId, setSelectedPetId] = useState(null);
    const [loading, setLoading] = useState(true);
    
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

    useEffect(() => {
        const storedUser = JSON.parse(localStorage.getItem("mypet_user"));
        if (!storedUser || storedUser.role !== "owner") {
            navigate("/");
            return;
        }
        setUser(storedUser);
        
        fetch("http://localhost:3001/petRecords")
            .then(res => res.json())
            .then(data => {
                const userPets = data.filter(pet => pet.ownerAFM === storedUser.taxId);
                setPets(userPets);
                if (userPets.length > 0) setSelectedPetId(userPets[0].id);
                setLoading(false);
            })
            .catch(error => {
                console.error("Error fetching pets:", error);
                setLoading(false);
            });
    }, [navigate]);

    // Use Loose Equality (==) here to match string ID from select with number ID from DB if necessary
    const selectedPet = pets.find(pet => pet.id == selectedPetId);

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

    const [errors, setErrors] = useState({});
    const [dateKey, setDateKey] = useState(0);
     
    const [actionType, setActionType] = useState("Εμβολιασμός");
    const [showActionMenu, setShowActionMenu] = useState(false);
    
    const [actionDate, setActionDate] = useState(""); 
    
    const [vaccineSearch, setVaccineSearch] = useState("");
    const [showVaccineSuggestions, setShowVaccineSuggestions] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [selectedTransferOption, setSelectedTransferOption] = useState("");

    const isActionFormValid = () => {
        // Valid if: Action is selected AND Details are typed AND Date is picked
        const hasType = !!actionType;
        const hasDetails = vaccineSearch && vaccineSearch.trim().length > 0;
        const hasDate = !!actionDate;
        
        return hasType && hasDetails && hasDate;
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
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [showActionMenu, showVaccineSuggestions]);

    const ReadOnlyFieldNoBorder = ({ label, value }) => (
        <div className="HealthBooklet-field">
          <label className="HealthBooklet-label">{label}</label>
          <div style={{ 
            color: "#000000",
            fontSize: "14px",
            minHeight: "42px",
            width: "65%",
            display: "flex",
            alignItems: "center"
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
            minHeight: "30px",
            borderTop: "1px solid #e0e0e0",
            width: "65%",
            display: "flex",
            alignItems: "center",
            paddingBottom: "5px"
          }}>
            {value || "-"}
          </div>
        </div>
      );

  const handleVaccineChange = (e) => {
        setVaccineSearch(e.target.value);
        setShowVaccineSuggestions(true);
    };

    const selectVaccine = (vac) => {
        setVaccineSearch(vac);
        setShowVaccineSuggestions(false);
    };

    const handleActionSubmit = async (e) => {
      e.preventDefault(); //  THIS IS CRITICAL

      if (!isActionFormValid()) return;

      try {
          const newEvent = {
              type: actionType,
              detail: vaccineSearch,
              date: actionDate,
              createdAt: new Date().toISOString()
          };

          let updatedPet = { ...selectedPet };

          if (!updatedPet.vaccines) updatedPet.vaccines = [];
          if (!updatedPet.surgeries) updatedPet.surgeries = [];
          if (!updatedPet.visitsHistory) updatedPet.visitsHistory = [];

          if (actionType === "Εμβολιασμός") {
              updatedPet.vaccines.push(newEvent);
          } else if (actionType === "Χειρουργείο" || actionType === "Στείρωση") {
              updatedPet.surgeries.push(newEvent);
              if (actionType === "Στείρωση") updatedPet.sterilized = true;
          } else {
              updatedPet.visitsHistory.push(newEvent);
          }

          const response = await fetch(
            `http://localhost:3001/petRecords/${selectedPet.id}`,
            {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(updatedPet)
            }
          );

          if (!response.ok) throw new Error("Save failed");
          showAlert("Η ιατρική πράξη αποθηκεύτηκε επιτυχώς!", "success");
          // Update UI immediately (in a real app you might want to refetch or update state)
          // For now, reload window or update local state
           window.location.reload(); 

          //Reset ONLY the action box
          setVaccineSearch("");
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
        if (!selectedPet || !selectedPet.species) return vaccinesDB;
        return vaccinesBySpecies[selectedPet.species] || vaccinesDB;
    };

    const filteredVaccines = getVaccinesForSpecies().filter(v => 
        v.toLowerCase().includes(vaccineSearch.toLowerCase())
    );

    // Fullscreen handler - Show only the booklet
    const handleFullscreen = async () => {
        const element = document.querySelector(".HealthBooklet-left-panel-owner");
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
        const breadcrumbs = document.querySelector('.Breadcrumbs');
        const petSelector = document.querySelector('.PetDeclarations-selector');
        
        const elementsTohide = [navbar, breadcrumbs, petSelector].filter(el => el);
        elementsTohide.forEach(el => el.style.display = 'none');
        
        setTimeout(() => {
            window.print();
            elementsTohide.forEach(el => el.style.display = '');
        }, 100);
    };

    // PDF Download handler - Capture entire booklet
    const handleDownloadPDF = async () => {
        try {
            // const html2pdf = (await import('html2pdf.js')).default;
            const element = document.querySelector(".HealthBooklet-left-panel-owner");
            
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
                    filename: `HealthBooklet_${selectedPet.microchip}.pdf`,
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

      if (pets.length === 0) {
    return (
      <div className="PetDeclarations-container">
        <Breadcrumbs />
        <h1>Βιβλιάριο Υγείας Κατοικιδίου</h1>
        <div className="PetDeclarations-empty-message">
          <p>Δεν έχετε καταχωρισμένα κατοικίδια.</p>
        </div>
      </div>
    );
  }


  return (
   <div className="PetDeclarations-container">
      <Breadcrumbs />
      <h1>Βιβλιάριο Υγείας Κατοικιδίου</h1>

      {loading ? (
        <div style={{ padding: "20px", textAlign: "center" }}>Φόρτωση...</div>
      ) : pets.length === 0 ? (
        <div style={{ padding: "20px", textAlign: "center" }}>Δεν έχετε καταχωρημένα κατοικίδια.</div>
      ) : (
        <>
                   {/* Pet Selector */}
          <div className="PetDeclarations-selector" >
            <label style={{ color: "black" }} >Επιλέξτε Κατοικίδιο:</label>
            <select
              value={selectedPetId || ""}
              onChange={(e) => setSelectedPetId(e.target.value)}
              className="PetDeclarations-select"
            >
              {pets.map(pet => (
                <option key={pet.id} value={pet.id}>
                  {pet.name} ({pet.species})
                </option>
              ))}
            </select>
          </div>

        </>
      )}
      {selectedPet && (
        // 1. MAIN SPLIT CONTAINER
        <div className="HealthBooklet-content">
    
    {/* --- LEFT PANEL: YOUR ORIGINAL CONTENT (RESIZED) --- */}
    <div className="HealthBooklet-left-panel-owner">
      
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
          {selectedPet.photo ? (
            <img
              src={selectedPet.photo}
              alt="Pet preview" 
              style={{ width: "100%", height: "100%", objectFit: "cover" }} 
            />
          ) : (
            <span style={{color: "#999", fontSize: "12px"}}>No Image</span>
          )}
        </div>
        <label className="HealthBooklet-label" style={{ color: "#000000" }}>Microchip</label>
        <strong style={{ fontSize: "16px", color: "rgba(30, 200, 187, 1)", fontWeight: "700" }}>#{selectedPet.microchip}</strong>
      </div>

      {/* --- ALL YOUR IDENTITY FIELDS --- */}
<FormSection title="Ταυτότητα Κατοικιδίου"/>

{/* Row 1 */}
<div className="HealthBooklet-grid-2">
  <ReadOnlyField label="Όνομα" value={selectedPet.name} />
  <ReadOnlyField label="Φύλο" value={selectedPet.gender} />
</div>

{/* Row 2 */}
<div className="HealthBooklet-grid-2">
  <ReadOnlyField label="Ηλικία" value={`${selectedPet.age} ${selectedPet.ageUnit}`} />
  <ReadOnlyField label="Μέγεθος" value={selectedPet.size} />
</div>

{/* Row 3 */}
<div className="HealthBooklet-grid-2">
  <ReadOnlyField label="Ράτσα" value={selectedPet.breed} />
  <ReadOnlyField 
    label="Ομάδα Αίματος" 
    value={
      selectedPet.bloodType + 
      (selectedPet.species === "Σκύλος" && selectedPet.additionalDEA && selectedPet.additionalDEA.length > 0 
        ? ` , ${selectedPet.additionalDEA.join(", ")}` 
        : "")
    } 
  />
</div>

{/* Row 4 (Conditional) */}
{selectedPet.gender === "Θηλυκό" && (
  <div className="HealthBooklet-grid-2">
      {/* If you want this to span 2 columns, you can add style={{gridColumn: "span 2"}} to the parent div or the field */}
    <ReadOnlyField label="Γεννήσεις" value={selectedPet.numberOfbirths ? `${selectedPet.numberOfbirths}` : '-'}  />
    {/* Empty div to keep grid alignment if needed, or leave empty */}
    <div></div> 
  </div>
)}
  <FormSection title="Στοιχεία Ιδιοκτήτη"/>
  <div className="HealthBooklet-grid-2">
    <ReadOnlyField label="ΑΦΜ" value={selectedPet.ownerAFM} />
    <ReadOnlyField label="Τηλέφωνο" value={selectedPet.ownerPhone} />
  </div>

    <div style={{ marginTop: "20px" }}>
      <FormSection title="Εμβολιασμοί">
        {selectedPet.vaccines && selectedPet.vaccines.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {selectedPet.vaccines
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
      {selectedPet.surgeries?.some(s => s.type === "Στείρωση") ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {[...selectedPet.surgeries]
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
        {selectedPet.surgeries?.some(s => s.type !== "Στείρωση") ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {[...selectedPet.surgeries]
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
        {selectedPet.visitsHistory && selectedPet.visitsHistory.filter(v => v.type === "Γέννηση").length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {[...selectedPet.visitsHistory]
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
      {selectedPet.visitsHistory && selectedPet.visitsHistory.filter(v => v.type !== "Γέννηση").length > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {[...selectedPet.visitsHistory]
            .filter(v => v.type !== "Γέννηση")
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .map((v, idx) => (
              <div 
                key={idx}
                style={{
                  padding: "12px 14px",
                  backgroundColor: "rgba(108, 117, 125, 0.05)",
                  borderLeft: "3px solid #6c757d",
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