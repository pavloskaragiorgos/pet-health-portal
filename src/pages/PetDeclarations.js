import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Breadcrumbs from "../components/Breadcrumps";
import DatePicker from "../components/DatePicker";
import { isoToday, isoNDaysAgo } from "../utils";
import { MdArrowBack } from "react-icons/md";

import "./PetDeclarations.css";

const PetDeclarations = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [pets, setPets] = useState([]);
  const [selectedPetId, setSelectedPetId] = useState(null);
  const [declarations, setDeclarations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 6;
  
  // Location autocomplete
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchingLocation, setSearchingLocation] = useState(false);
  const locationRef = useRef(null);
  const debounceRef = useRef(null);
  
  // View states
  const [currentView, setCurrentView] = useState("main"); // main, form, history
  const [declarationType, setDeclarationType] = useState(null); // "loss" or "found"
  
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
  const [editingDeclaration, setEditingDeclaration] = useState(null);

  // Helper function to check if pet has an active loss declaration
  const petHasLossDeclaration = (petId) => {
    return declarations.some(decl => 
      decl.petId === petId && decl.declarationType === "loss" && decl.status === "active"
    );
  };

  // Helper function to get the loss date from active loss declaration
  const getActiveLossDate = (petId) => {
    const lossDecl = declarations.find(decl => 
      decl.petId === petId && decl.declarationType === "loss" && decl.status === "active"
    );
    return lossDecl ? lossDecl.declarationDate : null;
  };

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("mypet_user"));
    if (!storedUser || storedUser.role !== "owner") {
      navigate("/");
      return;
    }
    setUser(storedUser);
    setFormData(prev => ({
      ...prev
    }));
    
    fetchPets(storedUser.taxId);
    fetchDeclarations(storedUser.taxId);

    // Listen for user login event
    const handleUserLoggedIn = (event) => {
      setUser(event.detail);
    };

    window.addEventListener("userLoggedIn", handleUserLoggedIn);
    return () => window.removeEventListener("userLoggedIn", handleUserLoggedIn);
  }, [navigate]);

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

  const fetchPets = async (taxId) => {
    try {
      const response = await fetch("http://localhost:3001/petRecords");
      const data = await response.json();
      const userPets = data.filter(pet => pet.ownerAFM === taxId);
      setPets(userPets);
      if (userPets.length > 0) {
        setSelectedPetId(userPets[0].id);
      }
      setLoading(false);
    } catch (error) {
      console.error("Error fetching pets:", error);
      setLoading(false);
    }
  };

  const fetchDeclarations = async (taxId) => {
    try {
      const response = await fetch(`http://localhost:3001/petDeclarations?_t=${Date.now()}`);
      if (response.ok) {
        const data = await response.json();
        const userDeclarations = data.filter(decl => decl.ownerId === taxId);
        userDeclarations.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setDeclarations(userDeclarations);
      }
    } catch (error) {
      console.error("Error fetching declarations:", error);
    }
  };

  const selectedPet = pets.find(pet => pet.id === selectedPetId);

  const handleDeclareClick = (type) => {
    setDeclarationType(type);
    setFormData({
      area: "",
      postalCode: "",
      lossDate: "",
      foundDate: "",
      extraInfo: "",
      recentPhoto: null,
      recentPhotoPreview: null
    });
    setCurrentView("form");
    setErrors({});
  };

  const handleBackToMain = () => {
    setCurrentView("main");
    setDeclarationType(null);
    setFormData({
      area: "",
      postalCode: "",
      lossDate: "",
      foundDate: "",
      extraInfo: "",
      recentPhoto: null,
      recentPhotoPreview: null
    });
    setLocationSuggestions([]);
    setShowSuggestions(false);
    setErrors({});
    setEditingDeclaration(null);
    setSubmitted(false);
    setSubmittedMessage("");
    setCurrentPage(1);
  };

  const handleEditDeclaration = (declaration) => {
    // Set the pet
    setSelectedPetId(declaration.petId);
    
    // Set the form data based on declaration type
    const formDataObj = {
      area: declaration.area,
      postalCode: declaration.postalCode,
      extraInfo: declaration.description,
      recentPhoto: null,
      recentPhotoPreview: declaration.photo || null
    };
    
    if (declaration.declarationType === "loss") {
      formDataObj.lossDate = declaration.declarationDate;
      formDataObj.foundDate = "";
    } else {
      formDataObj.foundDate = declaration.declarationDate;
      formDataObj.lossDate = "";
    }
    
    setFormData(formDataObj);
    
    // Set the declaration type and editing state
    setDeclarationType(declaration.declarationType);
    setEditingDeclaration(declaration);
    setCurrentView("form");
    setErrors({});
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

  const handleHistoryClick = () => {
    // ADDED: Re-fetch data immediately when clicking the history button
    if (user) {
      fetchDeclarations(user.taxId);
    }
    setCurrentView("history");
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

  const handleFoundDateChange = (date) => {
    setFormData(prev => ({ ...prev, foundDate: date }));
    const lossDate = getActiveLossDate(selectedPetId);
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
      case "foundDate":
        if (!value) {
          const minDate = isoNDaysAgo(14);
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

  const handleFoundDateBlur = () => {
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
    if (declarationType === "loss") {
      if (!formData.lossDate) {
        newErrors.lossDate = `Η ημερομηνία απώλειας είναι υποχρεωτική. Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}`;
      } else {
        const d = new Date(formData.lossDate);
        if (isNaN(d.getTime()) || d < new Date(minDate) || d > new Date(maxDate)) {
          newErrors.lossDate = `Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}`;
        }
      }
    } else if (declarationType === "found") {
      if (!formData.foundDate) {
        newErrors.foundDate = `Η ημερομηνία εύρεσης είναι υποχρεωτική. Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}`;
      } else {
        const d = new Date(formData.foundDate);
        if (isNaN(d.getTime()) || d < new Date(minDate) || d > new Date(maxDate)) {
          newErrors.foundDate = `Η ημερομηνία πρέπει να είναι μεταξύ ${minDate} και ${maxDate}`;
        }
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
    if (declarationType === "loss") {
      if (!formData.lossDate) {
        missingFields.push("Ημερομηνία Απώλειας");
      } else {
        const d = new Date(formData.lossDate);
        if (isNaN(d.getTime()) || d < new Date(minDate) || d > new Date(maxDate)) {
          missingFields.push("Έγκυρη Ημερομηνία Απώλειας");
        }
      }
    } else if (declarationType === "found") {
      if (!formData.foundDate) {
        missingFields.push("Ημερομηνία Εύρεσης");
      } else {
        const d = new Date(formData.foundDate);
        if (isNaN(d.getTime()) || d < new Date(minDate) || d > new Date(maxDate)) {
          missingFields.push("Έγκυρη Ημερομηνία Εύρεσης");
        }
      }
    }
    
    if (missingFields.length === 0) {
      return "";
    }
    return `Συμπληρώστε τα υποχρεωτικά πεδία *`;
  };

  const isFormValid = () => {
    const minDate = isoNDaysAgo(14);
    const maxDate = isoToday();
    
    if (!formData.area.trim() || !formData.postalCode.trim()) {
      return false;
    }
    
    if (declarationType === "loss") {
      if (!formData.lossDate) return false;
      const d = new Date(formData.lossDate);
      if (isNaN(d.getTime()) || d < new Date(minDate) || d > new Date(maxDate)) return false;
    } else if (declarationType === "found") {
      if (!formData.foundDate) return false;
      const d = new Date(formData.foundDate);
      if (isNaN(d.getTime()) || d < new Date(minDate) || d > new Date(maxDate)) return false;
    }
    
    return true;
  };


const handleSubmitForm = async (e, saveType = "final") => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      let photoData = selectedPet.photo;
      if (formData.recentPhotoPreview) {
        photoData = formData.recentPhotoPreview;
      }

      // ============================================================
      // 1. HANDLE "LOST" DECLARATION (Create Entry in lostPets FIRST)
      // ============================================================
      console.log("=== OWNER LOSS DECLARATION START ===");
      console.log("saveType:", saveType, "declarationType:", declarationType);
      
      if (saveType === "final" && declarationType === "loss") {
        console.log("✓ Conditions met for creating lostPets entry");
        console.log("Selected pet:", selectedPet);
        
        if (!selectedPet) {
          console.error("❌ selectedPet is undefined!");
          throw new Error("Pet not selected");
        }

        // First, delete any existing lostPets entries for this pet to avoid duplicates
        try {
          const existingLostPetsResponse = await fetch("http://localhost:3001/lostPets");
          const existingLostPets = await existingLostPetsResponse.json();
          
          // Find and delete old entries for this pet
          for (const pet of existingLostPets) {
            if (String(pet.petId) === String(selectedPet.id) || (pet.microchip && pet.microchip === selectedPet.microchip)) {
              console.log("🗑️  Deleting old lostPets entry:", pet.id);
              await fetch(`http://localhost:3001/lostPets/${pet.id}`, { method: "DELETE" });
            }
          }
        } catch (err) {
          console.error("Error cleaning up old lostPets entries:", err);
          // Don't throw - continue with creating the new one
        }
        
        const lostPet = {
          id: `lost-${Date.now()}`, // Generate unique ID for each lost report
          petId: selectedPet.id, // Store the original pet ID as reference
          name: selectedPet.name,
          type: selectedPet.species,
          gender: selectedPet.gender,
          microchip: selectedPet.microchip,
          area: formData.area,
          date: formData.lossDate,
          image: photoData,
          details: formData.extraInfo || "",
          postalCode: formData.postalCode,
          ownerAFM: user.taxId,
          status: "lost",
          createdAt: new Date().toISOString()
        };

        console.log(" LostPet object to create:", JSON.stringify(lostPet, null, 2));
        console.log(" Posting to: http://localhost:3001/lostPets");
        
        const lostPetsResponse = await fetch("http://localhost:3001/lostPets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(lostPet)
        });

        console.log("📡 LostPets response status:", lostPetsResponse.status);
        
        if (!lostPetsResponse.ok) {
          const errorText = await lostPetsResponse.text();
          console.error("❌ Failed to add pet to lost pets. Status:", lostPetsResponse.status, "Error:", errorText);
          alert(`Failed to add pet to lost pets page. Error: ${errorText}`);
          throw new Error("Failed to add pet to lost pets");
        }
        
        const createdLostPet = await lostPetsResponse.json();
        console.log("✅ Successfully created lostPets entry:", createdLostPet);
        console.log("=== OWNER LOSS DECLARATION - LOSTPETS CREATED ===");
      } else {
        console.log("⏭️  Skipping lostPets creation (not a final loss declaration)");
      }

      // ============================================================
      // 2. CREATE THE DECLARATION RECORD (AFTER lostPets if applicable)
      // ============================================================
      const dateFieldName = declarationType === "loss" ? formData.lossDate : formData.foundDate;
      
      let newStatus = "active";
      if (saveType === "temp") {
          newStatus = "draft";
      } else if (declarationType === "found") {
          newStatus = "resolved"; // Found reports are resolved immediately
      }

      const declaration = {
        id: editingDeclaration?.id || `decl-${Date.now()}`,
        ownerId: user.taxId,
        ownerName: `${user.firstName} ${user.lastName}`,
        petId: selectedPet.id,
        petName: selectedPet.name,
        petType: selectedPet.species,
        microchip: selectedPet.microchip || "",
        declarationType: declarationType,
        area: formData.area,
        postalCode: formData.postalCode,
        declarationDate: dateFieldName,
        description: formData.extraInfo,
        photo: photoData,
        status: newStatus,
        submittedBy: "owner", // Mark as submitted by owner
        createdAt: editingDeclaration?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const method = editingDeclaration ? "PUT" : "POST";
      const url = editingDeclaration 
        ? `http://localhost:3001/petDeclarations/${editingDeclaration.id}`
        : "http://localhost:3001/petDeclarations";

      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(declaration)
      });

      if (!response.ok) throw new Error("Failed to submit declaration");
      console.log("Successfully created declaration");

      // ============================================================
      // 3. HANDLE "FOUND" DECLARATION (Cleanup lostPets)
      // ============================================================
      if (saveType === "final" && declarationType === "found") {
        try {
          // A. Remove ALL matching entries from lostPets (match by petId OR microchip)
          const lostPetsResponse = await fetch("http://localhost:3001/lostPets");
          const lostPets = await lostPetsResponse.json();
          const matches = lostPets.filter(pet => (pet.petId && String(pet.petId) === String(selectedPet.id)) || (pet.microchip && String(pet.microchip) === String(selectedPet.microchip)));
          for (const lp of matches) {
            try {
              await fetch(`http://localhost:3001/lostPets/${lp.id}`, { method: "DELETE" });
            } catch (e) {
              console.warn("Failed to delete lostPets entry", lp.id, e);
            }
          }

          // B. Find and Close the existing 'active' LOSS declarations
          // Fetch active declarations and treat 'loss' and 'lost' equivalently
          const declRes = await fetch(`http://localhost:3001/petDeclarations?status=active`);
          const decls = await declRes.json();
          const lossDecls = decls.filter(d => {
            const t = String(d.declarationType || "").toLowerCase();
            return t === "loss" || t === "lost" || t.startsWith("loss");
          });

          const toClose = lossDecls.filter(d => {
            const byPetId = selectedPet.id && d.petId && String(d.petId) === String(selectedPet.id);
            const byMicro = selectedPet.microchip && d.microchip && String(d.microchip) === String(selectedPet.microchip);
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
        } catch (error) {
          console.error("Error closing existing declarations:", error);
        }
      }

      // ============================================================
      // 4. UPDATE THE MAIN PET RECORD
      // ============================================================
      if (saveType === "final") {
        try {
          const petStatus = declarationType === "loss" ? "lost" : "found";

          await fetch(`http://localhost:3001/petRecords/${selectedPet.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              lastDeclarationType: petStatus,
              lastDeclarationDate: new Date().toISOString()
            })
          });

          // Update local state so the UI reflects the change immediately
          setPets(prevPets => prevPets.map(p => 
            p.id === selectedPet.id 
              ? { ...p, lastDeclarationType: petStatus } 
              : p
          ));

        } catch (err) {
          console.error("Error updating pet record status:", err);
        }
      }

      // ============================================================
      // 5. FINISH
      // ============================================================
      await fetchDeclarations(user.taxId); // Refresh history list
      
      setSubmittedMessage(saveType === "temp" ? "Η δήλωση αποθηκεύθηκε προσωρινά!" : "Η δήλωση υποβλήθηκε επιτυχώς!");
      setSubmitted(true);
      
      setTimeout(() => {
        setSubmitted(false);
        handleBackToMain();
      }, 3000);

    } catch (error) {
      console.error("Error submitting declaration:", error);
      setErrors({ submit: "Αποτυχία υποβολής. Προσπαθήστε ξανά." });
    }
  };
  const getDeclarationTypeLabel = (type) => {
    return type === "loss" ? "Απώλεια" : "Εύρεση";
  };

  const getDeclarationTypeIcon = (type) => {
    return type === "loss" ? "fa-magnifying-glass" : "fa-heart";
  };

  const getStatusLabel = (status) => {
    switch(status) {
      case "draft":
        return "Προσωρινή";
      case "active":
        return "Ενεργή";
      case "resolved":
        return "Επιλύθηκε";
      case "closed":
        return "Κλειστή";
      default:
        return status;
    }
  };

  const getStatusClass = (status) => {
    return `status-${status}`;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('el-GR');
  };

  // Pagination helpers
  const getPaginatedDeclarations = () => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return declarations.slice(startIndex, endIndex);
  };

  const getTotalPages = () => {
    return Math.ceil(declarations.length / ITEMS_PER_PAGE);
  };

  const handlePageChange = (pageNum) => {
    setCurrentPage(pageNum);
  };

  if (loading || !user) {
    return <div>Φόρτωση...</div>;
  }

  if (pets.length === 0) {
    return (
      <div className="PetDeclarations-container">
        <Breadcrumbs />
        <h1>Δήλωση Απώλειας/Εύρεσης Κατοικιδίου</h1>
        <div className="PetDeclarations-empty-message">
          <p>Δεν έχετε καταχωρισμένα κατοικίδια.</p>
        </div>
      
      </div>
    );
  }

  return (
    <div className="PetDeclarations-container">
      <Breadcrumbs />
      <h1>Δήλωση Απώλειας/Εύρεσης Κατοικιδίου</h1>
      {currentView === "form" && (
       <button 
                            onClick={() => setCurrentView("main")} 
                            style={{ background: 'none', paddingBottom: '10px', border: 'none', cursor: 'pointer', color: '#666', display: 'flex', alignItems: 'center' }}
                            title="Πίσω"
                        >
                            <MdArrowBack size={28} />
                        </button> )}

      {currentView === "main" && (
        <>
          {/* Pet Selector */}
          <div className="PetDeclarations-selector" >
            <label style={{color:"black"}}>Επιλέξτε Κατοικίδιο:</label>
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
            <button
              className="PetDeclarations-btn-history"
              onClick={handleHistoryClick}
            >
              <i className="fa-solid fa-history"></i>
              Προηγούμενες Δηλώσεις
            </button>
          </div>

          {/* Pet Information Card */}
          {selectedPet && (
            <div className="PetDeclarations-pet-card">
              <div className="PetDeclarations-pet-image">
                <img src={selectedPet.photo} alt={selectedPet.name} />
              </div>
              <div className="PetDeclarations-pet-info">
                <h2>{selectedPet.name}</h2>
                <div className="PetDeclarations-pet-details">
                  <div className="PetDeclarations-detail">
                    <span className="PetDeclarations-detail-label">Τύπος:</span>
                    <span>{selectedPet.species}</span>
                  </div>
                  <div className="PetDeclarations-detail">
                    <span className="PetDeclarations-detail-label">Φύλο:</span>
                    <span>{selectedPet.gender}</span>
                  </div>
                  <div className="PetDeclarations-detail">
                    <span className="PetDeclarations-detail-label">Ράτσα:</span>
                    <span>{selectedPet.breed}</span>
                  </div>
                  <div className="PetDeclarations-detail">
                    <span className="PetDeclarations-detail-label">Ηλικία:</span>
                    <span>{selectedPet.age} {selectedPet.ageUnit}</span>
                  </div>
                  <div className="PetDeclarations-detail">
                    <span className="PetDeclarations-detail-label">Microchip:</span>
                    <span className="PetDeclarations-microchip">{selectedPet.microchip || "Δεν διατίθεται"}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Declaration Buttons */}
          <div className="PetDeclarations-actions">
            <div
              className="PetDeclarations-btn-wrapper"
              title={
                petHasLossDeclaration(selectedPetId)
                  ? "Δεν μπορείτε να δηλώσετε νέα απώλεια ενώ υπάρχει ήδη ενεργή δήλωση απώλειας."
                  : undefined
              }
            >
              <button
                className="PetDeclarations-btn PetDeclarations-btn-loss"
                onClick={() => handleDeclareClick("loss")}
                disabled={petHasLossDeclaration(selectedPetId)}
              >
                Δήλωση Απώλειας
              </button>
            </div>
            <div
              className="PetDeclarations-btn-wrapper"
              title={
                !petHasLossDeclaration(selectedPetId)
                  ? "Πρέπει να υπάρχει ενεργή δήλωση απώλειας για να δηλώσετε εύρεση."
                  : undefined
              }
            >
              <button
                className="PetDeclarations-btn PetDeclarations-btn-found"
                onClick={() => handleDeclareClick("found")}
                disabled={!petHasLossDeclaration(selectedPetId)}
              >
                Δήλωση Εύρεσης
              </button>
            </div>
          </div>
        </>
      )}

      {currentView === "form" && selectedPet && (
        
        <div className="PetDeclarations-form-container">
          
          {submitted ? (
            <div className="PetDeclarations-success">
              <i className="fa-solid fa-circle-check"></i>
              <h2>{submittedMessage}</h2>
              <p>Ανακατεύθυνση στην πλατφόρμα...</p>
            </div>
          ) : (
            <>
              <div className="PetDeclarations-form-header">
                <h2>
                  <i className={`fa-solid ${getDeclarationTypeIcon(declarationType)}`}></i>
                  Δήλωση {getDeclarationTypeLabel(declarationType)}ς- {selectedPet.name}
                </h2>
               
              </div>

              <form onSubmit={(e) => handleSubmitForm(e, "final")} className="PetDeclarations-form">
            {/* Location/Area Field with Autocomplete */}
            <div className="PetDeclarations-form-group" ref={locationRef}>
              <label htmlFor="area">Τοποθεσία {declarationType === "loss" ? "Απώλειας" : "Εύρεσης"} *</label>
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

            {/* Loss/Found Date Field with DatePicker */}
            {declarationType === "loss" ? (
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
            ) : (
              <div className="PetDeclarations-form-group">
                <label htmlFor="foundDate">Ημερομηνία Εύρεσης*</label>
                <div onBlur={handleFoundDateBlur} tabIndex="0">
                  <DatePicker
                    value={formData.foundDate}
                    onChange={handleFoundDateChange}
                    placeholder="ΗΗ/ΜΜ/ΕΕΕΕ"
                    error={errors.foundDate}
                    minDate={getActiveLossDate(selectedPetId) || isoNDaysAgo(14)}
                    maxDate={isoToday()}
                  />
                </div>
                {errors.foundDate && <span className="PetDeclarations-error">{errors.foundDate} <i className="fa-solid fa-circle-exclamation"></i></span>}
              </div>
            )}

            {/* Extra Information Field (Optional) */}
            <div className="PetDeclarations-form-group">
              <label htmlFor="extraInfo">Επιπλέον Πληροφορίες</label>
              <textarea
                id="extraInfo"
                name="extraInfo"
                value={formData.extraInfo}
                onChange={handleInputChange}
                placeholder={declarationType === "loss" ? "Προσθέστε λεπτομέρειες για την απώλεια (π.χ. περιγραφή κολάρου, συμπεριφορά, τελευταία αναφορά)..." : "Προσθέστε λεπτομέρειες για την εύρεση (π.χ. πού ήταν το ζώο, κατάσταση, άλλα χαρακτηριστικά)..."}
                rows="4"
                className="PetDeclarations-textarea"
              />
            </div>

            {/* Recent Photo Upload */}
            {declarationType === 'loss' && (
              <div className="PetDeclarations-form-group">
                <label htmlFor="recentPhoto">Πρόσφατη Φωτογραφία</label>
                <div className="PetDeclarations-upload-area">
                  {!formData.recentPhoto && (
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
                  {formData.recentPhoto && formData.recentPhotoPreview && (
                    <div className="PetDeclarations-file-preview">
                      <div className="PetDeclarations-image-preview">
                        <img src={formData.recentPhotoPreview} alt="Preview" />
                      </div>
                      <div className="PetDeclarations-file-info">
                        <div className="PetDeclarations-file-name">
                          <i className="fa-solid fa-file-image"></i> 
                          <span>{formData.recentPhoto.name}</span>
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
            )}

            {errors.submit && (
              <div className="PetDeclarations-error-message">
                {errors.submit}
              </div>
            )}

            <div className="PetDeclarations-form-actions">
              <button
                type="button"
                className="PetDeclarations-btn-cancel"
                onClick={handleBackToMain}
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
                <button type="submit" className="PetDeclarations-btn-submit"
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
      )}

      {currentView === "history" && (
        <div className="PetDeclarations-history-container">
          <div className="PetDeclarations-history-header">
            <h2>Προηγούμενες Δηλώσεις</h2>
            <button
              className="PetDeclarations-btn-back"
              onClick={handleBackToMain}
            >
              <i className="fa-solid fa-arrow-left"></i>
              Πίσω
            </button>
          </div>

          {declarations.length === 0 ? (
            <div className="PetDeclarations-empty-history">
              <p>Δεν έχετε προηγούμενες δηλώσεις.</p>
            </div>
          ) : (
            <>
              <div className="PetDeclarations-history-list">
                {getPaginatedDeclarations().map(declaration => (
                  <div 
                    key={declaration.id} 
                    className={`PetDeclarations-history-item ${getStatusClass(declaration.status)}`}
                  >
                    <div className="PetDeclarations-history-item-header">
                      <div className="PetDeclarations-history-item-title">
                        <i className={`fa-solid ${getDeclarationTypeIcon(declaration.declarationType)}`}></i>
                        <span>{declaration.petName}</span>
                        <span className="PetDeclarations-item-type">({declaration.petType})</span>
                      </div>
                      <span lang="el" className={`PetDeclarations-history-status ${getStatusClass(declaration.status)}`}>
                        {getStatusLabel(declaration.status)}
                      </span>
                    </div>

                    <div className="PetDeclarations-history-item-content">
                      <div className="PetDeclarations-history-info-row">
                        <span className="PetDeclarations-history-label">Τύπος:</span>
                        <span>{getDeclarationTypeLabel(declaration.declarationType)}</span>
                      </div>
                      <div className="PetDeclarations-history-info-row">
                        <span className="PetDeclarations-history-label">Περιοχή:</span>
                        <span>{declaration.area}, {declaration.postalCode}</span>
                      </div>
                      <div className="PetDeclarations-history-info-row">
                        <span className="PetDeclarations-history-label">Ημερομηνία Δήλωσης:</span>
                        <span>{formatDate(declaration.declarationDate)}</span>
                      </div>
                      <div className="PetDeclarations-history-info-row">
                        <span className="PetDeclarations-history-label">Microchip:</span>
                        <span className="PetDeclarations-microchip">{declaration.microchip || "Δεν διατίθεται"}</span>
                      </div>
                      <div className="PetDeclarations-history-info-row">
                        <span className="PetDeclarations-history-label">Η δήλωση υποβλήθηκε από:</span>
                        <span>
                          {declaration.submittedBy === "vet" 
                            ? `${declaration.vetGender === "male" ? "Τον" : "Την"} κτηνίατρο: ${declaration.vetName}`
                            : "Εσάς"
                          }
                        </span>
                      </div>
                      {declaration.description && (


                      <div className="PetDeclarations-history-description">
                        <strong>Περιγραφή:</strong>
                        <p>{declaration.description}</p>
                      </div>

                      )}

                      {declaration.status === "draft" && (
                        <div className="PetDeclarations-history-actions">
                          <button
                            className="PetDeclarations-btn-edit"
                            onClick={() => handleEditDeclaration(declaration)}
                          >
                            <i className="fa-solid fa-pencil"></i>
                            Επεξεργασία
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {getTotalPages() > 1 && (
                <div className="PetDeclarations-pagination">
                  <button
                    className="PetDeclarations-pagination-btn"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    <i className="fa-solid fa-chevron-left"></i>
                    Προηγούμενη
                  </button>

                  <div className="PetDeclarations-pagination-numbers">
                    {Array.from({ length: getTotalPages() }, (_, i) => i + 1).map(pageNum => (
                      <button
                        key={pageNum}
                        className={`PetDeclarations-pagination-number ${currentPage === pageNum ? 'active' : ''}`}
                        onClick={() => handlePageChange(pageNum)}
                      >
                        {pageNum}
                      </button>
                    ))}
                  </div>

                  <button
                    className="PetDeclarations-pagination-btn"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === getTotalPages()}
                  >
                    Επόμενη
                    <i className="fa-solid fa-chevron-right"></i>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default PetDeclarations;
