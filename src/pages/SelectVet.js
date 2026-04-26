import React, { useMemo, useState, useEffect } from "react";
import dayjs from "dayjs";
import { useNavigate, useLocation } from "react-router-dom";
import Breadcrumbs from "../components/Breadcrumps";
import "./SelectVet.css";

const API = "http://localhost:3001";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const toMin = (t) => {
  const [h, m] = String(t).split(":").map(Number);
  return h * 60 + (m || 0);
};
const pad2 = (n) => String(n).padStart(2, "0");

function formatGreekDate(d) {
  const monthMap = {
    Jan: "Ιαν",
    Feb: "Φεβ",
    Mar: "Μαρ",
    Apr: "Απρ",
    May: "Μαϊ",
    Jun: "Ιουν",
    Jul: "Ιουλ",
    Aug: "Αυγ",
    Sep: "Σεπ",
    Oct: "Οκτ",
    Nov: "Νοε",
    Dec: "Δεκ",
  };
  const m = d.format("MMM");
  return `${d.date()} ${monthMap[m] || m}`;
}

const SelectVet = () => {
  const [vets, setVets] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [vetSchedules, setVetSchedules] = useState([]);
  const [reviews, setReviews] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const location = useLocation();
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("top");
  const [availability, setAvailability] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minRating, setMinRating] = useState("");
  const [service, setService] = useState("");

  // Restore filters from navigation state if present
  useEffect(() => {
    if (location.state && location.state.__selectVetFilters) {
      const f = location.state.__selectVetFilters;
      if (typeof f.query === "string") setQuery(f.query);
      if (typeof f.sortBy === "string") setSortBy(f.sortBy);
      if (typeof f.availability === "string") setAvailability(f.availability);
      if (typeof f.maxPrice === "string") setMaxPrice(f.maxPrice);
      if (typeof f.minRating === "string") setMinRating(f.minRating);
      if (typeof f.service === "string") setService(f.service);
    }
    // eslint-disable-next-line
  }, []);

  const [loggedInUser, setLoggedInUser] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    try {
      const u = JSON.parse(localStorage.getItem("mypet_user"));
      setLoggedInUser(u || null);
    } catch {
      setLoggedInUser(null);
    }
  }, []);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [vetsRes, reviewsRes, apptsRes, schedRes] = await Promise.all([
          fetch(`${API}/users?role=vet`),
          fetch(`${API}/reviews`),
          fetch(`${API}/appointments`),
          fetch(`${API}/vetSchedule`),
        ]);

        if (!vetsRes.ok) throw new Error("Failed to fetch vets");
        if (!reviewsRes.ok) throw new Error("Failed to fetch reviews");
        if (!apptsRes.ok) throw new Error("Failed to fetch appointments");
        if (!schedRes.ok) throw new Error("Failed to fetch vet schedules");

        const vetsData = await vetsRes.json();
        const reviewsData = await reviewsRes.json();
        const apptsData = await apptsRes.json();
        const schedData = await schedRes.json();

        setReviews(Array.isArray(reviewsData) ? reviewsData : []);
        setAppointments(Array.isArray(apptsData) ? apptsData : []);
        setVetSchedules(Array.isArray(schedData) ? schedData : []);

        const mappedVets = (Array.isArray(vetsData) ? vetsData : []).map((vet) => {
          const vetReviews = (Array.isArray(reviewsData) ? reviewsData : []).filter(
            (r) => String(r.vetId) === String(vet.id)
          );
          const reviewsCount = vetReviews.length;
          const avgRating =
            reviewsCount > 0
              ? vetReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviewsCount
              : 0;

          return {
            id: String(vet.id),
            vetAFM: String(vet.taxId || ""),
            name: `${vet.firstName ?? ""} ${vet.lastName ?? ""}`.trim(),
            rating: avgRating,
            reviewsCount,
            about: vet.about || "Σχετικά με την/τον κτηνίατρο",
            price: Number(vet.price || 40),
            address: vet.address || "",
            postalCode: vet.postalCode || "",
          };
        });

        setVets(mappedVets);
      } catch (err) {
        setError(err?.message || "Unknown error");
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, []);

  const scheduleByAFM = useMemo(() => {
    const m = new Map();
    for (const s of vetSchedules) {
      if (!s?.vetAFM) continue;
      m.set(String(s.vetAFM), s);
    }
    return m;
  }, [vetSchedules]);

  const takenByAFM = useMemo(() => {
    const m = new Map();
    for (const a of appointments) {
      if (!a?.vetAFM || !a?.start) continue;

      const status = String(a.status || "").toLowerCase();
      const cancelled =
        status === "cancelled" ||
        a.cancelledByUser === true ||
        a.cancelledByVet === true ||
        a.isCancelled === true;

      if (cancelled) continue;

      const ts = dayjs(a.start).valueOf();
      if (!Number.isFinite(ts)) continue;

      const key = String(a.vetAFM);
      if (!m.has(key)) m.set(key, new Set());
      m.get(key).add(ts);
    }
    return m;
  }, [appointments]);

  const isServiceAllowedInBlock = (block, serviceKey) => {
    if (!serviceKey) return true;
    if (!block) return false;
    const allowed = block.allowedServices;
    if (!allowed) return true;
    return allowed[serviceKey] !== false;
  };

  const mergeIntervals = (intervals) => {
    const arr = intervals
      .filter((i) => Number.isFinite(i.start) && Number.isFinite(i.end) && i.end > i.start)
      .sort((a, b) => a.start - b.start);

    const out = [];
    for (const cur of arr) {
      if (!out.length || cur.start > out[out.length - 1].end) out.push({ ...cur });
      else out[out.length - 1].end = Math.max(out[out.length - 1].end, cur.end);
    }
    return out;
  };

  const subtractOne = (intervals, cut) => {
    const out = [];
    for (const i of intervals) {
      if (cut.end <= i.start || cut.start >= i.end) {
        out.push(i);
        continue;
      }
      if (cut.start > i.start) out.push({ start: i.start, end: Math.max(i.start, cut.start) });
      if (cut.end < i.end) out.push({ start: Math.min(i.end, cut.end), end: i.end });
    }
    return out.filter((x) => x.end > x.start);
  };

  function getIntervalsForDate(scheduleRecord, dateObj, serviceKey) {
    const dateISO = dateObj.format("YYYY-MM-DD");
    const weekday = WEEKDAYS[dateObj.day()];

    const intervals = [];

    const daySchedule = scheduleRecord?.schedule?.[weekday];
    if (daySchedule && isServiceAllowedInBlock(daySchedule, serviceKey)) {
      intervals.push({ start: toMin(daySchedule.start), end: toMin(daySchedule.end) });
    }

    const extras = Array.isArray(scheduleRecord?.extraAvailability) ? scheduleRecord.extraAvailability : [];
    for (const ex of extras) {
      if (ex?.date !== dateISO) continue;
      if (!isServiceAllowedInBlock(ex, serviceKey)) continue;
      intervals.push({ start: toMin(ex.start), end: toMin(ex.end) });
    }

    let merged = mergeIntervals(intervals);

    const cancelled = Array.isArray(scheduleRecord?.cancelledAvailability) ? scheduleRecord.cancelledAvailability : [];
    for (const c of cancelled) {
      if (c?.date !== dateISO) continue;
      const cut = { start: toMin(c.start), end: toMin(c.end) };
      merged = subtractOne(merged, cut);
    }

    return merged;
  }

  function buildSlotsForVet(vetAFM, days = 14, serviceKey = "") {
    const now = dayjs();
    const scheduleRecord = scheduleByAFM.get(String(vetAFM));
    if (!scheduleRecord?.schedule) return [];
    if (!serviceKey) return [];

    const taken = takenByAFM.get(String(vetAFM)) || new Set();
    const out = [];

    for (let d = 0; d < days; d++) {
      const dateObj = now.add(d, "day");
      const intervals = getIntervalsForDate(scheduleRecord, dateObj, serviceKey);
      if (!intervals.length) continue;

      for (const { start, end } of intervals) {
        const startHour = Math.ceil(start / 60);
        const endHour = Math.floor(end / 60);

        for (let hour = startHour; hour <= endHour; hour++) {
          const slotStartMin = hour * 60;
          if (slotStartMin < start) continue;
          if (slotStartMin + 60 > end) continue;

          const slot = dateObj.hour(hour).minute(0).second(0).millisecond(0);
          if (!slot.isValid()) continue;
          if (!slot.isAfter(now)) continue;
          if (taken.has(slot.valueOf())) continue;

          out.push({
            date: formatGreekDate(slot),
            time: `${pad2(hour)}:00`,
            startISO: slot.toISOString(),
            fullDate: slot,
          });
        }
      }
    }

    out.sort((a, b) => a.fullDate.valueOf() - b.fullDate.valueOf());
    return out;
  }

  function getNextValidSlotsForVet(vetAFM, count = 6, window = "", serviceKey = "") {
    const now = dayjs();
    let all = buildSlotsForVet(vetAFM, 14, serviceKey);

    if (window === "today") {
      all = all.filter((s) => s.fullDate.isSame(now, "day"));
    } else if (window === "3days") {
      all = all.filter((s) => s.fullDate.isBefore(now.add(3, "day"), "minute"));
    }

    return all.slice(0, count).map(({ fullDate, ...rest }) => rest);
  }

  const filtered = useMemo(() => {
    let list = [...vets];

    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (v) =>
          v.name.toLowerCase().includes(q) ||
          (v.address && v.address.toLowerCase().includes(q)) ||
          (v.postalCode && v.postalCode.toLowerCase().includes(q))
      );
    }

    if (maxPrice) list = list.filter((v) => v.price <= Number(maxPrice));
    if (minRating) list = list.filter((v) => v.rating >= Number(minRating));

    if ((availability === "today" || availability === "3days") && service) {
      list = list.filter((v) => getNextValidSlotsForVet(v.vetAFM, 1, availability, service).length > 0);
    }

    if (sortBy === "top") list.sort((a, b) => b.rating - a.rating);
    if (sortBy === "priceAsc") list.sort((a, b) => a.price - b.price);
    if (sortBy === "priceDesc") list.sort((a, b) => b.price - a.price);
    if (sortBy === "reviews") list.sort((a, b) => b.reviewsCount - a.reviewsCount);

    return list;
  }, [vets, query, sortBy, availability, maxPrice, minRating, service, scheduleByAFM, takenByAFM]);

  if (loading) return <div>Loading vets...</div>;
  if (error) return <div>Error loading vets: {error}</div>;

  return (
    <div className="sv-page">
      <div className="sv-container">
        <Breadcrumbs />

        <header className="sv-header">
          <div className="sv-header-content">
            <div className="sv-header-text">
              <h1>Ραντεβού με Κτηνίατρο</h1>
            </div>
          </div>

          {loggedInUser?.role === "owner" && (
            <button className="sv-myBtn" type="button" onClick={() => navigate("/owner-appointments")}>
              Τα Ραντεβού μου
            </button>
          )}
        </header>

        <section className="sv-searchRow">
          <div className="sv-searchBox">
            <span className="sv-searchIcon" aria-label="search">
              <svg width="14" height="14" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="9" cy="9" r="7" stroke="#888" strokeWidth="2" />
                <line
                  x1="14.4142"
                  y1="14"
                  x2="18"
                  y2="17.5858"
                  stroke="#888"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <input
              className="sv-searchInput"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Όνομα, περιοχή, πόλη"
            />
          </div>
          <button className="sv-searchBtn" type="button">
            Αναζήτηση
          </button>
        </section>

        <section className="sv-resultsTop">
          <div className="sv-resultsCount">Βρέθηκαν {filtered.length} αποτελέσματα</div>

          <div className="sv-sortWrap">
            <span className="sv-sortLabel">Ταξινόμηση ανά:</span>
            <select className="sv-sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="top">Κορυφαίες Επιλογές</option>
              <option value="priceAsc">Τιμή (αύξουσα)</option>
              <option value="priceDesc">Τιμή (φθίνουσα)</option>
              <option value="reviews">Αριθμός Σχολίων</option>
            </select>
          </div>
        </section>

        <div className="sv-grid">
          <aside className="sv-filters">
            <div className="sv-filterTitle">Φίλτρα</div>

            <div className="sv-filterGroup">
              <div className="sv-filterHeading">Υπηρεσία</div>
              <select className="sv-sort" value={service} onChange={(e) => setService(e.target.value)}>
                <option value="">Επίλεξε υπηρεσία</option>
                <option value="exam">Εξέταση-Διάγνωση</option>
                <option value="vaccine">Εμβόλιο</option>
                <option value="sterilization">Στείρωση</option>
                <option value="surgery">Χειρουργείο</option>
                <option value="checkup">Καταγραφή-Μεταβίβαση-Υιοθεσία-Ανάδοση-Απώλεια-Εύρεση</option>
              </select>
            </div>

            <div className="sv-filterGroup">
              <div className="sv-filterHeading">Διαθεσιμότητα</div>
              <label className="sv-radio">
                <input
                  type="radio"
                  name="availability"
                  checked={availability === "today"}
                  onChange={() => setAvailability("today")}
                />
                <span>Σήμερα</span>
              </label>
              <label className="sv-radio">
                <input
                  type="radio"
                  name="availability"
                  checked={availability === "3days"}
                  onChange={() => setAvailability("3days")}
                />
                <span>Επόμενες 3 μέρες</span>
              </label>
              <label className="sv-radio">
                <input type="radio" name="availability" checked={availability === ""} onChange={() => setAvailability("")} />
                <span>Όλα</span>
              </label>
            </div>

            <div className="sv-filterGroup">
              <div className="sv-filterHeading">Κόστος επίσκεψης</div>
              <label className="sv-radio">
                <input type="radio" name="price" checked={maxPrice === "35"} onChange={() => setMaxPrice("35")} />
                <span>Έως 35€</span>
              </label>
              <label className="sv-radio">
                <input type="radio" name="price" checked={maxPrice === "40"} onChange={() => setMaxPrice("40")} />
                <span>Έως 40€</span>
              </label>
              <label className="sv-radio">
                <input type="radio" name="price" checked={maxPrice === "50"} onChange={() => setMaxPrice("50")} />
                <span>Έως 50€</span>
              </label>
              <label className="sv-radio">
                <input type="radio" name="price" checked={maxPrice === ""} onChange={() => setMaxPrice("")} />
                <span>Όλα</span>
              </label>
            </div>

            <div className="sv-filterGroup">
              <div className="sv-filterHeading">Αξιολογήσεις</div>
              <label className="sv-radio">
                <input type="radio" name="rating" checked={minRating === "4.5"} onChange={() => setMinRating("4.5")} />
                <span>Εξαιρετικές (4.5+)</span>
              </label>
              <label className="sv-radio">
                <input type="radio" name="rating" checked={minRating === "3.5"} onChange={() => setMinRating("3.5")} />
                <span>Πολύ καλές (3.5+)</span>
              </label>
              <label className="sv-radio">
                <input type="radio" name="rating" checked={minRating === "3"} onChange={() => setMinRating("3")} />
                <span>Καλές (3+)</span>
              </label>
              <label className="sv-radio">
                <input type="radio" name="rating" checked={minRating === ""} onChange={() => setMinRating("")} />
                <span>Όλες</span>
              </label>
            </div>

            <button
              className="sv-clear"
              type="button"
              onClick={() => {
                setAvailability("");
                setMaxPrice("");
                setMinRating("");
                setService("");
              }}
            >
              Καθαρισμός φίλτρων
            </button>
          </aside>

          <div className="sv-results">
            {filtered.map((v) => {
              const slots = service ? getNextValidSlotsForVet(v.vetAFM, 6, availability, service) : [];

              return (
                <article key={v.id} className="sv-card">
                  <div className="sv-cardLeft">
                    <div className="sv-meta">
                      <div className="sv-name">{v.name}</div>

                      <div className="sv-ratingRow">
                        <span className="sv-ratingUnit">
                          <img
                            src="/MyPet_logo.png"
                            alt="paw"
                            style={{ width: 16, height: 16, verticalAlign: "middle", marginRight: 0, paddingRight: 0 }}
                          />
                          <span className="sv-rating">{Number(v.rating).toFixed(1)}</span>
                        </span>

                        <span
                          className="sv-reviews sv-reviews-link"
                          style={{ marginLeft: 14 }}
                          onClick={() => navigate(`/reviews/${v.id}`)}
                        >
                          {v.reviewsCount} Αξιολογήσεις
                        </span>
                      </div>

                      <div className="sv-pill">{v.about}</div>
                      <div className="sv-pill">
                        <span className="sv-euro">€</span>
                        Κόστος απλής επίσκεψης: <b>{v.price}€</b>
                      </div>
                    </div>
                  </div>

                  <div className="sv-cardRight">
                    <div className="sv-address">
                      {v.address || v.postalCode ? (
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                            (v.address ? v.address : "") + (v.postalCode ? ", " + v.postalCode : "")
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {v.address ? <span>{v.address}</span> : ""}
                          {v.address && v.postalCode ? ", " : ""}
                          {v.postalCode ? <span className="sv-postal">{v.postalCode}</span> : ""}
                        </a>
                      ) : (
                        ""
                      )}
                    </div>

                    <div className="sv-nextTitle">Επόμενη διαθεσιμότητα</div>

                    <div className="sv-slots">
                      {!service ? (
                        <div className="sv-noSlots">
                          <span className="sv-noSlotsIcon">ℹ</span>
                          <span>Επίλεξε υπηρεσία για να εμφανιστούν διαθέσιμες ώρες.</span>
                        </div>
                      ) : slots.length === 0 ? (
                        <div className="sv-noSlots">
                          <span className="sv-noSlotsIcon">ℹ</span>
                          <span>Δεν υπάρχει διαθέσιμο ραντεβού στο επιλεγμένο διάστημα.</span>
                        </div>
                      ) : (
                        slots.map((s) => (
                          <button
                            key={s.startISO}
                            className="sv-slot"
                            type="button"
                            onClick={() =>
                                navigate(`/book-appointment/${v.id}`, {
                                  state: {
                                    start: s.startISO,
                                    service,
                                    __selectVetFilters: {
                                      query,
                                      sortBy,
                                      availability,
                                      maxPrice,
                                      minRating,
                                      service,
                                    },
                                  },
                                })
                              }
                          >
                            <div className="sv-slotDate">{s.date}</div>
                            <div className="sv-slotTime">{s.time}</div>
                          </button>
                        ))
                      )}
                    </div>

                    <button className="sv-showAll" type="button" onClick={() => navigate(`/book-appointment/${v.id}`, { state: { service, __selectVetFilters: { query, sortBy, availability, maxPrice, minRating, service } } })}>
                      Εμφάνιση όλων
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SelectVet;
