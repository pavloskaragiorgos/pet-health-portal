import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import Breadcrumbs from "../components/Breadcrumps";
import "./LostPets.css";

const LostPets = () => {
  const navigate = useNavigate();
  const [lostPets, setLostPets] = useState([]);
  const [filteredPets, setFilteredPets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  
  // Filter states
  const [filters, setFilters] = useState({
    name: "",
    gender: "",
    microchip: "",
    area: ""
  });
  
  // Sort state
  const [sortBy, setSortBy] = useState("newest"); // newest, oldest, name

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const petsPerPage = 4;

  useEffect(() => {
    fetchLostPets();
  }, []);

  useEffect(() => {
    // Apply filters whenever filters or lostPets change
    let result = [...lostPets];

    if (filters.name) {
      result = result.filter(pet => 
        pet.name.toLowerCase().includes(filters.name.toLowerCase())
      );
    }

    if (filters.gender) {
      result = result.filter(pet => pet.gender === filters.gender);
    }

    if (filters.microchip) {
      result = result.filter(pet => 
        pet.microchip.includes(filters.microchip)
      );
    }

    if (filters.area) {
      result = result.filter(pet => 
        pet.area.toLowerCase().includes(filters.area.toLowerCase())
      );
    }

    // Apply sorting
    if (sortBy === "newest") {
      result = result.sort((a, b) => new Date(b.date) - new Date(a.date));
    } else if (sortBy === "oldest") {
      result = result.sort((a, b) => new Date(a.date) - new Date(b.date));
    } else if (sortBy === "name") {
      result = result.sort((a, b) => a.name.localeCompare(b.name, 'el'));
    }

    setFilteredPets(result);
    setCurrentPage(1);
  }, [filters, lostPets, sortBy]);

  const fetchLostPets = async () => {
    try {
      const response = await fetch(`http://localhost:3001/lostPets?_t=${Date.now()}`);
      const data = await response.json();
      
      // Get active loss declarations to determine which pets should be shown
      const petDeclarationsResponse = await fetch(`http://localhost:3001/petDeclarations?_t=${Date.now()}`);
      const declarations = await petDeclarationsResponse.json();
      
      // Get identifiers (petId and microchip) of pets with ACTIVE loss declarations
      const activeLossDeclarations = declarations.filter(d => {
        const t = String(d.declarationType || "").toLowerCase();
        const s = String(d.status || "").toLowerCase();
        return (t === "loss" || t === "lost" || t.startsWith("loss")) && s === "active";
      });
      const activeLossPetIds = activeLossDeclarations.map(d => String(d.petId)).filter(id => id && id !== 'undefined' && id !== 'null');
      const activeLossMicrochips = activeLossDeclarations.map(d => String(d.microchip)).filter(Boolean);

      console.log("Active loss declaration petIds:", activeLossPetIds);
      console.log("Active loss declaration microchips:", activeLossMicrochips);
      console.log("Total lostPets entries:", data.length);

      // Show only pets that have an active loss declaration (match by petId OR microchip)
      const activeLostPets = data.filter(pet => {
        const petId = pet.petId ? String(pet.petId) : "";
        const micro = pet.microchip ? String(pet.microchip) : "";
        const hasActiveDeclaration = (petId && activeLossPetIds.includes(petId)) || (micro && activeLossMicrochips.includes(micro));
        return hasActiveDeclaration;
      });
      
      console.log("Filtered active lost pets:", activeLostPets.length);
      
      setLostPets(activeLostPets);
      setFilteredPets(activeLostPets);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching lost pets:", error);
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFoundClick = (petId) => {
    // Navigate to search/details page
    navigate(`/lost-pets/${petId}`);
  };

  // Pagination logic
  const totalPages = Math.ceil(filteredPets.length / petsPerPage);
  const indexOfLastPet = currentPage * petsPerPage;
  const indexOfFirstPet = indexOfLastPet - petsPerPage;
  const currentPets = filteredPets.slice(indexOfFirstPet, indexOfLastPet);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  const getPageNumbers = () => {
    const pages = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1, 2, 3);
      if (currentPage > 4) {
        pages.push("...");
      }
      if (totalPages > 5) {
        pages.push(totalPages - 1, totalPages);
      }
    }
    return pages;
  };

  if (loading) {
    return <div className="LostPets-loading">Φόρτωση...</div>;
  }

  return (
    <div className="LostPets-page">
      <Breadcrumbs />

      {/* Header */}
      <header className="LostPets-header">
        <div className="LostPets-header-content">
          <div className="LostPets-header-text">
            <h1>Πλατφόρμα Χαμένων Κατοικιδίων</h1>
          </div>
        </div>
        
        <button 
          className="LostPets-filter-toggle"
          onClick={() => setShowFilters(!showFilters)}
        >
          Φίλτρα
          <i className={`fa-solid fa-chevron-${showFilters ? 'up' : 'down'}`}></i>
        </button>
      </header>

      {/* Filters */}
      {showFilters && (
        <div className="LostPets-filters">
          <div className="LostPets-filter-group">
            <input
              type="text"
              name="name"
              placeholder="Όνομα"
              value={filters.name}
              onChange={handleFilterChange}
              className="LostPets-filter-input"
            />
            
            <select
              name="gender"
              value={filters.gender}
              onChange={handleFilterChange}
              className="LostPets-filter-select"
            >
              <option value="">Φύλο</option>
              <option value="Αρσενικό">Αρσενικό</option>
              <option value="Θηλυκό">Θηλυκό</option>
            </select>
            
            <input
              type="text"
              name="microchip"
              placeholder="Κωδικός Microchip"
              value={filters.microchip}
              onChange={handleFilterChange}
              className="LostPets-filter-input"
            />
            
            <input
              type="text"
              name="area"
              placeholder="Περιοχή"
              value={filters.area}
              onChange={handleFilterChange}
              className="LostPets-filter-input"
            />
            
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="LostPets-filter-select"
            >
              <option value="newest">Πιο πρόσφατα</option>
              <option value="oldest">Πιο παλιά</option>
              <option value="name">Όνομα (Α-Ω)</option>
            </select>
            
            <button className="LostPets-search-btn" type="button">
              <i className="fa-solid fa-magnifying-glass"></i>
            </button>
          </div>
        </div>
      )}

      {/* Pet Cards Grid */}
      <div className="LostPets-grid">
        {currentPets.length > 0 ? (
          currentPets.map(pet => (
            <div key={pet.id} className="LostPets-card">
              <div className="LostPets-card-header">
                <h3>{pet.name}</h3>
                <span className="LostPets-card-type">{pet.type}</span>
              </div>
              
              <div className="LostPets-card-image">
                {pet.image ? (
                  <img src={pet.image} alt={pet.name} />
                ) : (
                  <div className="LostPets-card-placeholder">ΦΩΤΟΓΡΑΦΙΑ</div>
                )}
              </div>
              
              <div className="LostPets-card-info">
                <p className="LostPets-card-area">
                  <strong>Περιοχή Που Χάθηκε</strong>
                  <span>{pet.area}</span>
                </p>
                <p className="LostPets-card-date">
                  <strong>Ημερομηνία Απώλειας</strong>
                  <span>{pet.date}</span>
                </p>
                
                <ul className="LostPets-card-details">
                  <li>• {pet.microchip}</li>
                  {pet.details && pet.details.trim() !== "" && (
                    <li>• {pet.details}</li>
                  )}
                </ul>
              </div>
              
              <button 
                className="LostPets-card-btn"
                onClick={() => handleFoundClick(pet.id)}
              >
                Το βρήκα
              </button>
            </div>
          ))
        ) : (
          <div className="LostPets-no-results">
            Δεν βρέθηκαν αποτελέσματα
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="LostPets-pagination">
          <button 
            className="LostPets-page-btn"
            onClick={() => paginate(currentPage - 1)}
            disabled={currentPage === 1}
          >
            ← Previous
          </button>
          
          {getPageNumbers().map((page, index) => (
            <button
              key={index}
              className={`LostPets-page-btn ${currentPage === page ? 'active' : ''} ${page === '...' ? 'dots' : ''}`}
              onClick={() => page !== '...' && paginate(page)}
              disabled={page === '...'}
            >
              {page}
            </button>
          ))}
          
          <button 
            className="LostPets-page-btn"
            onClick={() => paginate(currentPage + 1)}
            disabled={currentPage === totalPages}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
};

export default LostPets;
