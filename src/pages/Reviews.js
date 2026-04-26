import React, { useState, useEffect } from "react";
import { useParams, useNavigate, useNavigationType } from "react-router-dom";
import Breadcrumbs from "../components/Breadcrumps";
import "./Reviews.css";

const Reviews = () => {
  const [reviews, setReviews] = useState([]);
  const [sortBy, setSortBy] = useState("recent");
  const [currentPage, setCurrentPage] = useState(1);
  const reviewsPerPage = 6;
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("mypet_user"));
    } catch {
      return null;
    }
  });
  const { vetId } = useParams();
  const navigate = useNavigate();
  const navigationType = useNavigationType();

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const response = await fetch("http://localhost:3001/reviews");
        const data = await response.json();
        if (vetId) {
          setReviews(data.filter(r => r.vetId === vetId));
        } else if (user && user.role === "vet") {
          setReviews(data.filter(r => r.vetId === user.id));
        } else {
          setReviews(data);
        }
      } catch (error) {
        console.error("Error fetching reviews:", error);
      }
    };
    fetchReviews();
  }, [user, vetId]);

  // --- Calculate Total Average Rating ---
  const totalRating = reviews.length > 0 
    ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
    : 0;

  const sortedReviews = [...reviews].sort((a, b) => {
    switch (sortBy) {
      case "highRating":
        return b.rating - a.rating;
      case "lowRating":
        return a.rating - b.rating;
      case "recent":
        return new Date(b.createdAt) - new Date(a.createdAt);
      case "old":
        return new Date(a.createdAt) - new Date(b.createdAt);
      default:
        return 0;
    }
  });

  // Pagination logic
  const totalPages = Math.ceil(sortedReviews.length / reviewsPerPage);
  const startIndex = (currentPage - 1) * reviewsPerPage;
  const currentReviews = sortedReviews.slice(startIndex, startIndex + reviewsPerPage);

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  return (
    <div className="reviews-page">
      <Breadcrumbs />
      <header className="reviews-header">
        <div className="reviews-header-content">
          <div className="reviews-header-text">
            <h1 style={{ textAlign: "left", marginBottom: "8px" }}>Αξιολογήσεις</h1>
            
            {/* --- Total Rating Display --- */}
            {reviews.length > 0 && (
              <div className="total-rating-summary" style={{ textAlign: "left", display: "flex", alignItems: "center", gap: "10px", color: "#555" }}>
                <span style={{ fontSize: "1.2rem", fontWeight: "500" }}>Μέση βαθμολογία:</span>
                <span style={{ fontSize: "1.5rem", fontWeight: "bold", color: "#1ec8bb" }}>
                  {totalRating} / 5
                </span>
                <span style={{ fontSize: "1rem" }}>
                  ({reviews.length} {reviews.length === 1 ? 'Αξιολόγηση' : 'Αξιολογήσεις'})
                </span>
              </div>
            )}

          </div>
        </div>
      </header>
      
      {vetId && (
        <div className="back-btn-row">
          <button className="back-btn" onClick={() => navigate(-1)}>
            <span className="back-btn-arrow">&larr;</span>
            Πίσω
          </button>
        </div>
      )}
      
      <div className="reviews-filter">
        <label htmlFor="sort-select">Ταξινόμηση:</label>
        <select id="sort-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="recent">Πιο πρόσφατα</option>
          <option value="old">Πιο παλιά</option>
          <option value="highRating">Υψηλότερες βαθμολογίες πρώτα</option>
          <option value="lowRating">Χαμηλότερες βαθμολογίες πρώτα</option>
        </select>
      </div>
      
      <div className="reviews-list">
        {currentReviews.map((review) => (
          <div key={review.id} className="review-card" style={{ position: 'relative' }}>
            <span className="review-date-corner">
              {new Date(review.createdAt).toLocaleDateString('el-GR')}
            </span>
            <h3>{review.author}</h3>
            <div className="review-content">
              <p>{review.content}</p>
            </div>
            <div className="review-rating">
              {[1, 2, 3, 4, 5].map((i) => (
                <img
                  key={i}
                  src="/MyPet_logo.png"
                  alt="paw"
                  className={`paw-icon ${
                    i <= review.rating ? "paw-filled" : "paw-empty"
                  }`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button 
            onClick={() => handlePageChange(currentPage - 1)} 
            disabled={currentPage === 1}
            className="pagination-btn"
          >
            Προηγούμενη
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              onClick={() => handlePageChange(page)}
              className={`pagination-btn ${page === currentPage ? 'active' : ''}`}
            >
              {page}
            </button>
          ))}
          <button 
            onClick={() => handlePageChange(currentPage + 1)} 
            disabled={currentPage === totalPages}
            className="pagination-btn"
          >
            Επόμενη
          </button>
        </div>
      )}
    </div>
  );
};

export default Reviews;