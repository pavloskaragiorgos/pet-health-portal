import SurgeryIcon from "../components/SurgeryIcon";
import ExamineIcon from "../components/ExamineIcon";
import React, { useEffect, useMemo, useState } from "react";
import Breadcrumbs from "../components/Breadcrumps";
import { MdArrowBack } from "react-icons/md";
import { useNavigate } from "react-router-dom";
import "./OwnerAppointments.css";
import { TbVaccine } from "react-icons/tb";
import { BsScissors } from "react-icons/bs";
import { FaRegFileAlt } from "react-icons/fa";

const ICON_SIZE = 18;

const SERVICE_LABELS = {
  vaccine: "Εμβόλιο",
  surgery: "Χειρουργείο",
  sterilization: "Στείρωση",
  checkup: "Καταγραφή-Μεταβίβαση-Υιοθεσία",
  exam: "Εξέταση-Διάγνωση",
};

const getServiceIcon = (service) => {
  switch (service) {
    case "vaccine":
      return <TbVaccine size={ICON_SIZE} color="#1ec8bb" />;
    case "surgery":
      return <SurgeryIcon width={ICON_SIZE} height={ICON_SIZE} />;
    case "sterilization":
      return <BsScissors size={ICON_SIZE} color="#1ec8bb" />;
    case "checkup":
      return (
        <FaRegFileAlt
          size={ICON_SIZE}
          style={{ transform: "rotate(180deg)" }}
          color="#1ec8bb"
        />
      );
    case "exam":
      return <ExamineIcon width={ICON_SIZE} height={ICON_SIZE} />;
    default:
      return <FaRegFileAlt size={ICON_SIZE} color="#ccc" />;
  }
};

const STATUS_LABELS = {
  confirmed: "Επιβεβαιωμένο",
  pending: "Εκκρεμεί",
  cancelled: "Ακυρώθηκε",
};

const getStatusColor = (status) => {
  switch (status) {
    case "confirmed":
      return "#1ec8bb";
    case "pending":
      return "#f39146";
    case "cancelled":
      return "#a58586";
    default:
      return "#ccc";
  }
};

function formatDateTime(iso) {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("el-GR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function getLoggedInUser() {
  const keys = ["mypet_user", "user", "currentUser", "loggedInUser", "authUser"];
  for (const k of keys) {
    try {
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      const obj = JSON.parse(raw);
      if (obj && typeof obj === "object") return obj;
    } catch {}
  }
  return null;
}

function mostCommonOwnerAFM(appts) {
  const freq = new Map();
  for (const a of appts) {
    if (!a?.ownerAFM) continue;
    freq.set(a.ownerAFM, (freq.get(a.ownerAFM) || 0) + 1);
  }
  let best = null;
  let bestCount = -1;
  for (const [afm, c] of freq.entries()) {
    if (c > bestCount) {
      bestCount = c;
      best = afm;
    }
  }
  return best;
}

function shortId() {
  return Math.random().toString(36).slice(2, 10);
}



const OwnerAppointments = () => {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [petRecords, setPetRecords] = useState([]);
  const [vets, setVets] = useState([]);
  const [reviews, setReviews] = useState([]);

  const [loadingAppts, setLoadingAppts] = useState(true);
  const [loadingPets, setLoadingPets] = useState(true);
  const [loadingVets, setLoadingVets] = useState(true);
  const [loadingReviews, setLoadingReviews] = useState(true);

  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [petFilter, setPetFilter] = useState("all");
  const [vetFilter, setVetFilter] = useState("all");

  const [openReviewApptId, setOpenReviewApptId] = useState(null);
  const [reviewDraft, setReviewDraft] = useState({ rating: 0, content: "" });
  const [reviewHover, setReviewHover] = useState(0);
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewError, setReviewError] = useState(null);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelSaving, setCancelSaving] = useState(false);


  const APPT_API = "http://localhost:3001/appointments";
  const PETS_API = "http://localhost:3001/petRecords";
  const USERS_API = "http://localhost:3001/users";
  const REVIEWS_API = "http://localhost:3001/reviews";

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        setLoadingAppts(true);
        const res = await fetch(APPT_API);
        const data = await res.json();
        if (!ignore) setAppointments(Array.isArray(data) ? data : []);
      } catch {
        if (!ignore) setAppointments([]);
      } finally {
        if (!ignore) setLoadingAppts(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    async function loadPets() {
      try {
        setLoadingPets(true);
        const res = await fetch(PETS_API);
        const data = await res.json();
        if (!ignore) setPetRecords(Array.isArray(data) ? data : []);
      } catch {
        if (!ignore) setPetRecords([]);
      } finally {
        if (!ignore) setLoadingPets(false);
      }
    }
    loadPets();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    async function loadVets() {
      try {
        setLoadingVets(true);
        const res = await fetch(`${USERS_API}?role=vet`);
        const data = await res.json();
        if (!ignore) setVets(Array.isArray(data) ? data : []);
      } catch {
        if (!ignore) setVets([]);
      } finally {
        if (!ignore) setLoadingVets(false);
      }
    }
    loadVets();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    async function loadReviews() {
      try {
        setLoadingReviews(true);
        const res = await fetch(REVIEWS_API);
        const data = await res.json();
        if (!ignore) setReviews(Array.isArray(data) ? data : []);
      } catch {
        if (!ignore) setReviews([]);
      } finally {
        if (!ignore) setLoadingReviews(false);
      }
    }
    loadReviews();
    return () => {
      ignore = true;
    };
  }, []);



  const loggedUser = useMemo(() => getLoggedInUser(), []);
  const userAFM_fromStorage =
    loggedUser?.taxId || loggedUser?.ownerAFM || loggedUser?.afm || null;

  const userAFM = useMemo(() => {
    return userAFM_fromStorage || mostCommonOwnerAFM(appointments);
  }, [userAFM_fromStorage, appointments]);

  const authorName = useMemo(() => {
    const fn = loggedUser?.firstName || "";
    const ln = loggedUser?.lastName || "";
    const full = `${fn} ${ln}`.trim();
    return full || loggedUser?.name || "Χρήστης";
  }, [loggedUser]);

  const userAllPets = Array.isArray(loggedUser?.allPets) ? loggedUser.allPets : [];

  const microchipToName = useMemo(() => {
    const map = new Map();
    petRecords.forEach((p) => {
      if (p?.microchip && p?.name) map.set(p.microchip, p.name);
    });
    return map;
  }, [petRecords]);

  const vetAFMToVet = useMemo(() => {
    const map = new Map();
    vets.forEach((v) => {
      if (v?.taxId) map.set(String(v.taxId), v);
    });
    return map;
  }, [vets]);

  const userAppointments = useMemo(() => {
    if (!userAFM) return appointments;
    return appointments.filter((a) => String(a.ownerAFM) === String(userAFM));
  }, [appointments, userAFM]);

  const allowedMicrochips = useMemo(() => {
    const set = new Set();
    if (userAllPets.length > 0) {
      userAllPets.forEach((m) => set.add(m));
      return set;
    }
    userAppointments.forEach((a) => {
      if (a.microchip) set.add(a.microchip);
    });
    return set;
  }, [userAllPets, userAppointments]);

  const pets = useMemo(() => {
    const list = Array.from(allowedMicrochips).map((microchip) => ({
      microchip,
      name: microchipToName.get(microchip) || microchip,
    }));
    return list.sort((a, b) => (a.name || "").localeCompare(b.name || "", "el"));
  }, [allowedMicrochips, microchipToName]);

  const vetOptions = useMemo(() => {
    const map = new Map();
    userAppointments.forEach((a) => {
      const v = vetAFMToVet.get(String(a.vetAFM));
      if (!v?.id) return;
      const name = `${v.firstName || ""} ${v.lastName || ""}`.trim() || v.email || v.id;
      map.set(String(v.id), name);
    });
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => (a.name || "").localeCompare(b.name || "", "el"));
  }, [userAppointments, vetAFMToVet]);


const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();

    return userAppointments
      .filter((a) => {
        // 1. Check Status
        if (statusFilter !== "all" && a.status !== statusFilter) return false;
        
        // 2. Check Pet
        if (petFilter !== "all" && a.microchip !== petFilter) return false;

        // 3. Check Vet (The logic here was fine, but it wasn't re-running)
        if (vetFilter !== "all") {
          const v = vetAFMToVet.get(String(a.vetAFM));
          // If we can't find the vet object, or the ID doesn't match, exclude it
          const vid = v?.id ? String(v.id) : "";
          if (vid !== String(vetFilter)) return false;
        }

        if (!query) return true;

        // Search Text Logic
        const serviceLabel = (SERVICE_LABELS[a.service] || a.service || "").toLowerCase();
        const ownerName = (a.ownerName || "").toLowerCase();
        const vetAFM = (a.vetAFM || "").toLowerCase();
        const petName = (microchipToName.get(a.microchip) || "").toLowerCase();
        const microchip = (a.microchip || "").toLowerCase();
        const start = (a.start || "").toLowerCase();
        const vetUser = vetAFMToVet.get(String(a.vetAFM));
        const vetName = vetUser ? `${vetUser.firstName || ""} ${vetUser.lastName || ""}`.trim().toLowerCase() : "";

        return (
          serviceLabel.includes(query) ||
          ownerName.includes(query) ||
          vetAFM.includes(query) ||
          vetName.includes(query) ||
          petName.includes(query) ||
          microchip.includes(query) ||
          start.includes(query)
        );
      })
      .sort((a, b) => new Date(a.start) - new Date(b.start));
  }, [
    userAppointments, 
    q, 
    statusFilter, 
    petFilter, 
    vetFilter,     
    vetAFMToVet,   
    microchipToName
  ]);
  const now = useMemo(() => new Date(), []);
  const upcoming = useMemo(() => filtered.filter((a) => new Date(a.start) >= now), [filtered, now]);

  const past = useMemo(() => {
    return filtered
      .filter((a) => new Date(a.start) < now)
      .filter((a) => a.status !== "cancelled")
      .sort((a, b) => new Date(b.start) - new Date(a.start));
  }, [filtered, now]);

  const reviewByAppointmentId = useMemo(() => {
    const m = new Map();
    reviews.forEach((r) => {
      const apptId = r?.appointmentId;
      const authorId = r?.authorId;
      if (!apptId || !authorId) return;
      m.set(`${String(apptId)}::${String(authorId)}`, r);
    });
    return m;
  }, [reviews]);

  const openReviewForAppointment = (appt) => {
    if (!appt?.id) return;
    const existing = reviewByAppointmentId.get(`${String(appt.id)}::${String(userAFM)}`) || null;

    if (openReviewApptId === appt.id) {
      setOpenReviewApptId(null);
      setReviewDraft({ rating: 0, content: "" });
      setReviewHover(0);
      setReviewError(null);
      return;
    }

    setOpenReviewApptId(appt.id);
    setReviewError(null);
    setReviewHover(0);

    if (existing) {
      setReviewDraft({
        rating: Number(existing.rating) || 0,
        content: existing.content || "",
      });
    } else {
      setReviewDraft({ rating: 0, content: "" });
    }
  };

  const closeReviewBox = () => {
    setOpenReviewApptId(null);
    setReviewDraft({ rating: 0, content: "" });
    setReviewHover(0);
    setReviewError(null);
  };

  const handleSaveReview = async (appt) => {
    if (!appt?.id) return;
    if (!userAFM) {
      setReviewError("Δεν βρέθηκε χρήστης.");
      return;
    }

    const rating = Number(reviewDraft.rating) || 0;
    if (rating < 1 || rating > 5) {
      setReviewError("Δώσε βαθμολογία (1–5).");
      return;
    }

    const vetUser = vetAFMToVet.get(String(appt.vetAFM)) || null;
    if (!vetUser?.id) {
      setReviewError("Δεν βρέθηκε ο κτηνίατρος.");
      return;
    }

    const key = `${String(appt.id)}::${String(userAFM)}`;
    const existing = reviewByAppointmentId.get(key) || null;

    setReviewSaving(true);
    setReviewError(null);

    try {
      if (existing?.id) {
        const patchBody = {
          content: String(reviewDraft.content || ""),
          rating,
        };

        const res = await fetch(`${REVIEWS_API}/${existing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patchBody),
        });

        if (!res.ok) throw new Error("PATCH failed");

        const updated = await res.json();
        setReviews((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      } else {
        const payload = {
          id: shortId(),
          vetId: String(vetUser.id),
          authorId: String(userAFM),
          author: String(authorName),
          appointmentId: String(appt.id),
          content: String(reviewDraft.content || ""),
          rating,
          createdAt: new Date().toISOString(),
        };

        const res = await fetch(REVIEWS_API, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) throw new Error("POST failed");
        const created = await res.json();
        setReviews((prev) => [...prev, created]);

        try {
          await fetch("http://localhost:3001/notifications", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: shortId(),
              userId: String(vetUser.id),
              type: "review",
              title: "Νέα αξιολόγηση",
              message: `Λάβατε νέα αξιολόγηση από τον/την ${authorName}.`,
              appointmentId: String(appt.id),
              createdAt: new Date().toISOString(),
              read: false,
            }),
          });
        } catch (e) {}
      }

      closeReviewBox();
    } catch {
      setReviewError("Κάτι πήγε στραβά. Δοκίμασε ξανά.");
    } finally {
      setReviewSaving(false);
    }
  };

const handleCancel = async (appt) => {
  if (appt.status === "cancelled") return;

  try {
    await fetch(`http://localhost:3001/appointments/${appt.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "cancelled", cancelledByUser: true }),
    });

    setAppointments((prev) =>
      prev.map((a) =>
        a.id === appt.id ? { ...a, status: "cancelled", cancelledByUser: true } : a
      )
    );

    const vetUser = vetAFMToVet.get(String(appt.vetAFM)) || null;
    if (vetUser?.id) {
      const petName = microchipToName.get(appt.microchip) || "κατοικίδιο";
      const whenText = formatDateTime(appt.start);

      try {
        await fetch("http://localhost:3001/notifications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: shortId(),
            userId: String(vetUser.id),
            type: "appointment_cancelled",
            title: "Ακύρωση ραντεβού",
            message: `Ο/Η ${authorName} ακύρωσε ραντεβού για ${petName} στις ${whenText}.`,
            appointmentId: String(appt.id),
            createdAt: new Date().toISOString(),
            isRead: false,
          }),
        });
      } catch {}
    }
  } catch {}
};

  const openCancelConfirm = (appt) => {
    if (!appt || appt.status === "cancelled") return;
    setCancelTarget(appt);
    setCancelOpen(true);
  };

  const closeCancelConfirm = () => {
    setCancelOpen(false);
    setCancelTarget(null);
    setCancelSaving(false);
  };

  const confirmCancel = async () => {
    if (!cancelTarget || cancelTarget.status === "cancelled") return;
    setCancelSaving(true);
    await handleCancel(cancelTarget);
    closeCancelConfirm();
  };

  const loading = loadingAppts || loadingPets || loadingVets || loadingReviews;

  return (
    <div className="myap-page">
      <Breadcrumbs />

      <div className="myap-header" style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <h1 style={{ margin: 0, marginBottom: "10px" }}>Τα Ραντεβού μου</h1>
        </div>

      </div>
          <button
            onClick={() => navigate(-1)}
            style={{ background: 'none', border: 'none', marginBottom: "10px", cursor: 'pointer', color: '#666', display: 'flex', alignItems: 'center' }}
            title="Πίσω"
          >
            <MdArrowBack size={28} />
          </button>

      <div className="myap-grid">
        <div className="myap-main">
          <section className="myap-section">
            <div className="myap-section-head">
              <div>
                <h2>Μελλοντικά Ραντεβού</h2>
                <p>Δείτε ανά πάσα στιγμή σε τι κατάσταση βρίσκονται τα ραντεβού σας ή αν έχουν ακυρωθεί.</p>
              </div>
            </div>

            <div className="myap-table-upcoming">
              <div className="myap-table-head">
                <div>Κατοικίδιο</div>
                <div>Κτηνίατρος</div>
                <div>Υπηρεσία</div>
                <div>Ημερομηνία</div>
                <div>Κατάσταση</div>
                <div className="right">Ενέργεια</div>
              </div>

              {loading ? (
                <div className="myap-empty">Φόρτωση…</div>
              ) : upcoming.length === 0 ? (
                <div className="myap-empty">Δεν βρέθηκαν μελλοντικά ραντεβού.</div>
              ) : (
                upcoming.map((a) => {
                  const color = getStatusColor(a.status);
                  const petName = microchipToName.get(a.microchip) || "Άγνωστο Κατοικίδιο";
                  const vetUser = vetAFMToVet.get(String(a.vetAFM)) || null;
                  const vetName = vetUser ? `${vetUser.firstName || ""} ${vetUser.lastName || ""}`.trim() : "—";
                  return (
                    <div className="myap-row" key={a.id}>
                      <div className={`mono ${petName === "Άγνωστο Κατοικίδιο" ? "muted" : ""}`}>
                        {petName}
                      </div>
                      <div className={`mono ${vetName === "—" ? "muted" : ""}`}>{vetName}</div>

                      <div className="service-cell">
                        <span className="service-icon">{getServiceIcon(a.service)}</span>
                        <span>{SERVICE_LABELS[a.service] || a.service}</span>
                      </div>

                      <div>{formatDateTime(a.start)}</div>

                      <div>
                        <span
                          className="status-pill"
                          style={{
                            backgroundColor: `${color}22`,
                            color,
                            border: `1px solid ${color}55`,
                          }}
                        >
                          {STATUS_LABELS[a.status] || a.status}
                        </span>
                      </div>

                      <div className="right">
                        {a.status === "cancelled" ? (
                          <span className="muted">—</span>
                        ) : (
                          <button className="btn-cancel" onClick={() => openCancelConfirm(a)}>
                            ΑΚΥΡΩΣΗ
                          </button>

                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          <section className="myap-section">
            <div className="myap-section-head">
              <div>
                <h2>Παλιότερες Επισκέψεις</h2>
                <p>Δείτε τα ραντεβού που έχουν πραγματοποιηθεί και μην ξεχάσετε να κάνετε αξιολόγηση.</p>
              </div>
            </div>

            <div className="myap-table-past">
              <div className="myap-table-head">
                <div>Κατοικίδιο</div>
                <div>Κτηνίατρος</div>
                <div>Υπηρεσία</div>
                <div>Ημερομηνία</div>
                <div className="right">Αξιολόγηση</div>
              </div>

              {loading ? (
                <div className="myap-empty">Φόρτωση…</div>
              ) : past.length === 0 ? (
                <div className="myap-empty">Δεν βρέθηκαν παλιότερες επισκέψεις.</div>
              ) : (
                past.flatMap((a) => {
                  const petName = microchipToName.get(a.microchip) || "Άγνωστο Κατοικίδιο";
                  const vetUser = vetAFMToVet.get(String(a.vetAFM)) || null;
                  const vetName = vetUser ? `${vetUser.firstName || ""} ${vetUser.lastName || ""}`.trim() : "";
                  const existing = reviewByAppointmentId.get(`${String(a.id)}::${String(userAFM)}`) || null;
                  const isOpen = openReviewApptId === a.id;

                  const row = (
                    <div className="myap-row" key={a.id}>
                      <div className={`mono ${petName === "Άγνωστο Κατοικίδιο" ? "muted" : ""}`}>
                        {petName}
                      </div>
                      <div className={`mono ${vetName ? "" : "muted"}`}>{vetName || "—"}</div>
                      <div className="service-cell">
                        <span className="service-icon">{getServiceIcon(a.service)}</span>
                        <span>{SERVICE_LABELS[a.service] || a.service}</span>
                      </div>

                      <div>{formatDateTime(a.start)}</div>

                      <div className="right">
                        <button
                          className={`btn-review ${existing ? "secondary" : ""}`}
                          onClick={() => openReviewForAppointment(a)}
                        >
                          {existing ? "Επεξεργασία Αξιολόγησης" : "Προσθήκη Αξιολόγησης"}
                        </button>
                      </div>
                    </div>
                  );

                  if (!isOpen) return [row];

                  const panel = (
                    <div className="myap-review-panel" key={`${a.id}-panel`}>
                      <div className="myap-review-panel-inner">
                        <div className="myap-review-head">
                          <div className="myap-review-title">
                            <div className="myap-review-label">Όνομα Επώνυμο Κτηνιάτρου</div>
                            <div className="myap-review-vet">{vetName || "—"}</div>
                          </div>
                        </div>

                        <div className="myap-review-stars">
                          <div className="myap-review-label">Βαθμολογία</div>
                          <div className="stars-row" onMouseLeave={() => setReviewHover(0)}>
                            {[1, 2, 3, 4, 5].map((n) => {
                              const on = (reviewHover || reviewDraft.rating) >= n;
                              return (
                                <button
                                  key={n}
                                  type="button"
                                  className={`star-btn ${on ? "on" : ""}`}
                                  onMouseEnter={() => setReviewHover(n)}
                                  onClick={() => setReviewDraft((p) => ({ ...p, rating: n }))}
                                  aria-label={`${n} paws`}
                                  style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}
                                >
                                  <img
                                    src={process.env.PUBLIC_URL + "/MyPet_logo.png"}
                                    alt="paw"
                                    style={{
                                      width: 28,
                                      height: 28,
                                      opacity: on ? 1 : 0.3,
                                      filter: on ? "none" : "grayscale(1)",
                                      transition: "opacity 0.2s, filter 0.2s"
                                    }}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>


                        <div className="myap-review-field">
                          <div className="myap-review-label">Δώστε περιγραφή (προαιρετικά)</div>
                          <textarea
                            value={reviewDraft.content}
                            onChange={(e) => setReviewDraft((p) => ({ ...p, content: e.target.value }))}
                            rows={3}
                            placeholder="Περιγράψτε την εμπειρία σας…"
                          />
                        </div>

                        <div className="myap-review-actions" style={{ justifyContent: 'flex-end', marginTop: 10 }}>
                          <button className="myap-review-cancel" onClick={closeReviewBox} disabled={reviewSaving}>
                            Ακύρωση
                          </button>
                          <button
                            className="myap-review-save"
                            onClick={() => handleSaveReview(a)}
                            disabled={reviewSaving || (Number(reviewDraft.rating) || 0) < 1}
                          >
                            {reviewSaving ? "Αποθήκευση…" : "Αποθήκευση"}
                          </button>
                        </div>

                        {reviewError ? <div className="myap-review-error">{reviewError}</div> : null}
                      </div>
                    </div>
                  );

                  return [row, panel];
                })
              )}
            </div>
          </section>
        </div>

        <aside className="myap-side">
          <div className="filters-card">
            <div className="filters-title">Φίλτρα</div>

            <label className="field">
              <span>Αναζήτηση</span>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="κατοικίδιο, υπηρεσία, όνομα…"
              />
            </label>

            <label className="field">
              <span>Ανά Κατοικίδιο</span>
              <select value={petFilter} onChange={(e) => setPetFilter(e.target.value)}>
                <option value="all">Όλα</option>
                {pets.map((p) => (
                  <option key={p.microchip} value={p.microchip}>
                    {p.name} ({p.microchip})
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Ανά Κτηνίατρο</span>
              <select value={vetFilter} onChange={(e) => setVetFilter(e.target.value)}>
                <option value="all">Όλοι</option>
                {vetOptions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </label>
    
            <label className="field">
              <span>Ανά Κατάσταση</span>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">Όλα</option>
                <option value="pending">Εκκρεμεί</option>
                <option value="confirmed">Επιβεβαιωμένο</option>
                <option value="cancelled">Ακυρώθηκε</option>
              </select>
            </label>

            <button
              className="btn-clear"
              onClick={() => {
                setQ("");
                setPetFilter("all");
                setStatusFilter("all");
                setVetFilter("all");
              }}
            >
              Καθαρισμός
            </button>
          </div>
        </aside>
      </div>
      {cancelOpen && cancelTarget ? (
      <div
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.25)",
          zIndex: 2000,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 16,
        }}
        onClick={closeCancelConfirm}
      >
        <div
          style={{
            background: "#fff",
            borderRadius: 14,
            padding: 22,
            width: "100%",
            maxWidth: 420,
            boxShadow: "0 10px 30px rgba(0,0,0,0.18)",
            border: "1px solid rgba(0,0,0,0.08)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <h3 style={{ margin: 0, fontSize: 18, color: "#1f2a33" }}>Επιβεβαίωση Ακύρωσης</h3>

          <p style={{ margin: "10px 0 0", color: "#5b6a76", fontSize: 14, lineHeight: 1.5 }}>
            Θέλετε σίγουρα να ακυρώσετε το ραντεβού στις{" "}
            <b style={{ color: "#1f2a33" }}>{formatDateTime(cancelTarget.start)}</b>;
          </p>

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 18 }}>
            <button
              onClick={closeCancelConfirm}
              disabled={cancelSaving}
              style={{
                border: "1px solid rgba(0,0,0,0.16)",
                background: "#fff",
                borderRadius: 10,
                padding: "9px 12px",
                cursor: "pointer",
                fontWeight: 800,
              }}
            >
              Όχι
            </button>

            <button
              onClick={confirmCancel}
              disabled={cancelSaving}
              style={{
                border: "none",
                background: "#ff4d4f",
                color: "#fff",
                borderRadius: 10,
                padding: "9px 12px",
                cursor: "pointer",
                fontWeight: 900,
              }}
            >
              {cancelSaving ? "Ακύρωση..." : "Ναι, ακύρωση"}
            </button>
          </div>
        </div>
      </div>
    ) : null}

    </div>
  );
};

export default OwnerAppointments;
