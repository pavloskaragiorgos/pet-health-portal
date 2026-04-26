import { Link, useLocation } from "react-router-dom";
import "./Breadcrumps.css";

const Breadcrumbs = () => {
  const location = useLocation();
  const pathnames = location.pathname.split("/").filter((x) => x);

  const breadcrumbMap = {
    "pet-record": "Καταγραφή Κατοικιδίου",
    vets: "Κτηνίατροι",
    owners: "Ιδιοκτήτες",
    contact: "Επικοινωνία",
    "lost-pets": "Πλατφόρμα Χαμένων Κατοικιδίων",
    "edit-profile": "Επεξεργασία Προφίλ",
    "my-profile": "Το Προφίλ Μου",
    "edit-vet-profile": "Επεξεργασία Προφίλ",
    "health-booklet": "Βιβλιάριο Υγείας Κατοικιδίου",
    "health-booklet-vet": "Βιβλιάριο Υγείας Κατοικιδίου",
    "pet-declarations": "Δήλωση Απώλειας-Εύρεσης Κατοικιδίου",
    "lost-pet-declaration": "Δήλωση Απώλειας Κατοικιδίου",
    "found-pet-declaration": "Δήλωση Εύρεσης Κατοικιδίου",
    register: "Εγγραφή",
    login: "Σύνδεση",
    "vet-register": "Εγγραφή Κτηνιάτρου",
    "vet-appointments": "Ραντεβού Κτηνιάτρου",
    notifications: "Ειδοποιήσεις",
    reviews: "Αξιολογήσεις",
    "select-vet": "Ραντεβού με Κτηνίατρο",
    "book-appointment": "Ραντεβού με Κτηνίατρο",
    "owner-appointments": "Τα Ραντεβού Μου",
    "vets-appointments-gathered": "Όλα Τα Ραντεβού"
  };

  // Define which pages belong to each parent menu
  const ownerPages = [
    "health-booklet",
    "pet-declarations",
    "lost-pet-declaration",
    "found-pet-declaration",
    "edit-profile",
    "select-vet",
    "book-appointment",
    "owner-appointments"
  ];

  const vetPages = [
    "pet-record",
    "health-booklet-vet",
    "vet-appointments",
    "edit-vet-profile",
    "reviews", 
  ];

  // Customize breadcrumb path with parent menu items
  let displayPathnames = [...pathnames];

  // Special case: owner-appointments is a subpage of select-vet (Ραντεβού με Κτηνίατρο)
  if (pathnames[0] === "owner-appointments") {
    displayPathnames = ["owners", "select-vet", "owner-appointments"];
  } else if (ownerPages.includes(pathnames[0])) {
    displayPathnames = ["owners", ...pathnames];
  }

  // Add parent menu for vet pages
  if (vetPages.includes(pathnames[0])) {
    displayPathnames = ["vets", ...pathnames];
  }
  
  // Handle parameterized routes like lost-pets/:petId
  // For parameterized routes, don't show the parameter ID as a breadcrumb
  if (displayPathnames.length > 1) {
    // Check if last item looks like an ID (UUID or number)
    const lastItem = displayPathnames[displayPathnames.length - 1];
    if (/^[0-9a-f-]+$/i.test(lastItem) || /^\d+$/.test(lastItem)) {
      displayPathnames = displayPathnames.slice(0, -1);
    }
  }

  return (
    <nav className="Breadcrumbs">
      <Link to="/">Αρχική</Link>
      {displayPathnames.map((pathname, index) => {
        const routeTo = `/${pathname}`;
        const isLast = index === displayPathnames.length - 1;
        const label = breadcrumbMap[pathname] || pathname;

        return (
          <span key={index}>
            <span className="Breadcrumbs-separator">/</span>
            {isLast ? (
              <span className="Breadcrumbs-current">{label}</span>
            ) : (
              <Link to={routeTo}>{label}</Link>
            )}
          </span>
        );
      })}
    </nav>
  );
};

export default Breadcrumbs;