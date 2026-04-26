import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Breadcrumbs from "../components/Breadcrumps";
import "./EditProfile.css";

// Updated Component: Border width is now dynamic (fit-content) instead of 100%
const ReadOnlyField = ({ label, value, fullWidth = false }) => (
  <div 
    className="PetRecordForm-field" 
    style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'flex-start', 
      marginBottom: '20px', 
      gridColumn: fullWidth ? "span 2" : "span 1",
      width: "100%"
    }}
  >
    <label 
      className="PetRecordForm-label" 
      style={{ 
        // fontWeight: 'bold', 
        color: '#000000', 
        fontSize: '15px',
        marginBottom: '8px',
        textAlign: 'left',
      }}
    >
      {label}
    </label>
    <div style={{ 
      color: "#757575",
      fontSize: "16px", 
      fontWeight: '400',
      // CHANGED: width is now fit-content with a minimum, so the line isn't too long
      width: "fit-content", 
      minWidth: "200px", 
      borderTop: "1px solid #ddd", 
      paddingTop: "4px",
      paddingBottom: "8px",
      minHeight: "30px"
    }}>
      {value || "-"}
    </div>
  </div>
);

const MyProfile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("mypet_user"));
    if (!storedUser) {
      navigate("/");
      return;
    }
    setUser(storedUser);
  }, [navigate]);

  const handleEditClick = () => {
    if (user.role === "vet") {
      navigate("/edit-vet-profile");
    } else {
      navigate("/edit-profile");
    }
  };

  if (!user) {
    return null; 
  }

  return (
    <div className="EditProfile-page">
      <Breadcrumbs />
      
      {/* Header */}
      <div className="EditProfile-header">
        <div className="EditProfile-header-content">
          <div className="EditProfile-header-icon">
            <span>{user.firstName?.charAt(0)}</span>
          </div>
          <div className="EditProfile-header-text">
            <h1>Το προφίλ μου</h1>
            <p style={{ margin: 0, opacity: 0.9 }}>
              {user.role === "vet" ? "Κτηνίατρος" : "Ιδιοκτήτης Κατοικιδίου"}
            </p>
          </div>
        </div>
      </div>

      {/* Display Card */}
      <div className="EditProfile-form">
        
        {/* Section 1: Personal Details */}
        <div className="EditProfile-form-section">
          <h3>Προσωπικά Στοιχεία:</h3>
          
          <div style={{ 
            display: "grid", 
            gridTemplateColumns: "1fr 1fr", 
            columnGap: "60px", 
            rowGap: "10px",
            width: "100%" 
          }}>
            <ReadOnlyField 
              label="Όνομα" 
              value={user.firstName} 
            />
            <ReadOnlyField 
              label="Επώνυμο" 
              value={user.lastName} 
            />
            <ReadOnlyField 
              label="Email" 
              value={user.email} 
            />
            <ReadOnlyField 
              label="ΑΦΜ" 
              value={user.taxId} 
            />
            <ReadOnlyField 
              label="Φύλο" 
              value={user.gender === "male" ? "Άντρας" : user.gender === "female" ? "Γυναίκα" : "-"} 
            />
            <ReadOnlyField 
              label="Κινητό" 
              value={user.phone} 
            />
          </div>
        </div>

        {/* Section 2: Address Details */}
        <div className="EditProfile-form-section">
          <h3>Στοιχεία Διεύθυνσης:</h3>
          
          <div style={{ 
            display: "grid", 
            gridTemplateColumns: "1fr 1fr", 
            columnGap: "60px",
            rowGap: "10px",
            width: "100%" 
          }}>
            <ReadOnlyField 
              label="Διεύθυνση" 
              value={user.address} 
              fullWidth={true} 
            />
            <ReadOnlyField 
              label="Τ.Κ." 
              value={user.postalCode} 
            />
          </div>
        </div>

        {/* Action Button */}
        <div className="EditProfile-form-actions">
          <button 
            onClick={handleEditClick} 
            className="EditProfile-btn-submit"
            style={{ 
              maxWidth: '250px', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              gap: '10px' 
            }}
          >
            <i className="fa-solid fa-user-pen"></i>
            ΕΠΕΞΕΡΓΑΣΙΑ ΠΡΟΦΙΛ
          </button>
        </div>
      </div>
    </div>
  );
};

export default MyProfile;