import { useState, useEffect, useCallback } from "react";

// ─── Google Font ──────────────────────────────────────────────────────────────
const fontLink = document.createElement("link");
fontLink.rel = "stylesheet";
fontLink.href = "https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Outfit:wght@300;400;500;600;700;800&display=swap";
document.head.appendChild(fontLink);

// ─── Constants ────────────────────────────────────────────────────────────────
const STORAGE_KEY = "taxi-bookings-v3";

const STATUS = {
  pending:   { label: "Pending",    icon: "⏳", color: "#f59e0b", dim: "#92400e" },
  enroute:   { label: "En Route",   icon: "🚗", color: "#60a5fa", dim: "#1e40af" },
  complete:  { label: "Complete",   icon: "✅", color: "#34d399", dim: "#065f46" },
  cancelled: { label: "Cancelled",  icon: "❌", color: "#9ca3af", dim: "#374151" },
  noshow:    { label: "No Show",    icon: "👻", color: "#f87171", dim: "#7f1d1d" },
};

const PAYMENT = ["Cash", "Card", "Bank Transfer", "Account"];

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function fmtDate(d) {
  if (!d) return "";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

function fmtMoney(n) {
  if (n === "" || n === null || n === undefined) return "—";
  return `£${parseFloat(n).toFixed(2)}`;
}

// ─── Storage ──────────────────────────────────────────────────────────────────
function loadBookings() {
  try {
    const r = localStorage.getItem(STORAGE_KEY);
    return r ? JSON.parse(r) : [];
  } catch { return []; }
}

function saveBookings(bookings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch {}
}

// ─── Inline styles ────────────────────────────────────────────────────────────
const css = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html, body, #root { height: 100%; }
  body { font-family: 'Outfit', sans-serif; background: #0a0e1a; color: #e2e8f0; overflow: hidden; }

  .app { display: flex; flex-direction: column; height: 100vh; max-width: 480px; margin: 0 auto; background: #0d1220; }

  .header { padding: 16px 20px 12px; background: #0d1220; border-bottom: 1px solid #1e293b; }
  .header-row { display: flex; align-items: center; justify-content: space-between; }
  .header-title { font-size: 20px; font-weight: 800; letter-spacing: -0.5px; color: #f8fafc; }
  .header-title span { color: #fbbf24; }

  .content { flex: 1; overflow-y: auto; padding: 16px 16px 0; scrollbar-width: none; }
  .content::-webkit-scrollbar { display: none; }

  .nav { display: flex; background: #0a0e1a; border-top: 1px solid #1e293b; padding: 8px 0 env(safe-area-inset-bottom, 8px); }
  .nav-btn { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; background: none; border: none; cursor: pointer; padding: 6px 0; color: #475569; transition: color 0.15s; position: relative; }
  .nav-btn.active { color: #fbbf24; }
  .nav-btn svg { width: 22px; height: 22px; }
  .nav-btn span { font-size: 10px; font-weight: 600; letter-spacing: 0.3px; text-transform: uppercase; }
  .nav-badge { position: absolute; top: 2px; right: calc(50% - 18px); background: #ef4444; color: #fff; font-size: 9px; font-weight: 700; border-radius: 999px; min-width: 16px; height: 16px; display: flex; align-items: center; justify-content: center; padding: 0 4px; }

  .card { background: #131929; border: 1px solid #1e293b; border-radius: 14px; padding: 16px; margin-bottom: 12px; }
  .card-sm { background: #131929; border: 1px solid #1e293b; border-radius: 12px; padding: 12px 14px; margin-bottom: 8px; cursor: pointer; transition: border-color 0.15s, transform 0.1s; }
  .card-sm:active { transform: scale(0.99); }

  .dash-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px; }
  .stat-card { background: #131929; border: 1px solid #1e293b; border-radius: 12px; padding: 14px; }
  .stat-card .val { font-size: 26px; font-weight: 800; line-height: 1; margin-bottom: 2px; }
  .stat-card .lbl { font-size: 11px; color: #64748b; font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px; }

  .progress-bar { height: 8px; border-radius: 999px; background: #1e293b; overflow: hidden; display: flex; margin: 10px 0 6px; }
  .progress-seg { height: 100%; transition: width 0.4s ease; }

  .progress-legend { display: flex; gap: 12px; flex-wrap: wrap; }
  .legend-dot { display: flex; align-items: center; gap: 5px; font-size: 11px; color: #94a3b8; }
  .legend-dot::before { content: ''; width: 8px; height: 8px; border-radius: 2px; background: var(--c); }

  .next-job { background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border: 1px solid #334155; border-radius: 14px; padding: 14px 16px; margin-bottom: 12px; }
  .next-job-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #fbbf24; margin-bottom: 8px; }
  .next-job-name { font-size: 16px; font-weight: 700; margin-bottom: 4px; }
  .next-job-route { font-size: 12px; color: #94a3b8; line-height: 1.5; }
  .next-job-time { font-family: 'DM Mono', monospace; font-size: 20px; font-weight: 500; color: #fbbf24; }

  .money-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px; }
  .money-card { background: #131929; border: 1px solid #1e293b; border-radius: 12px; padding: 14px; }
  .money-card .m-val { font-family: 'DM Mono', monospace; font-size: 22px; font-weight: 500; margin-bottom: 2px; }
  .money-card .m-lbl { font-size: 10px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600; }

  .section-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
  .section-title { font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #64748b; }

  .booking-card { background: #131929; border: 1px solid #1e293b; border-radius: 13px; padding: 13px 14px; margin-bottom: 9px; cursor: pointer; transition: border-color 0.15s; }
  .booking-card:hover { border-color: #334155; }
  .booking-card .bc-top { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 8px; }
  .booking-card .bc-name { font-size: 15px; font-weight: 700; }
  .booking-card .bc-time { font-family: 'DM Mono', monospace; font-size: 13px; color: #94a3b8; }
  .booking-card .bc-route { font-size: 12px; color: #64748b; line-height: 1.6; }
  .booking-card .bc-bottom { display: flex; align-items: center; justify-content: space-between; margin-top: 9px; }
  .status-pill { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 600; border-radius: 999px; padding: 3px 10px; border: 1px solid; }
  .fare-chip { font-family: 'DM Mono', monospace; font-size: 13px; font-weight: 500; color: #94a3b8; }
  .airport-tag { font-size: 10px; background: #1e293b; color: #93c5fd; border-radius: 4px; padding: 2px 6px; font-weight: 600; letter-spacing: 0.3px; }

  .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); z-index: 100; display: flex; flex-direction: column; justify-content: flex-end; }
  .modal-sheet { background: #0d1220; border-radius: 20px 20px 0 0; border-top: 1px solid #1e293b; max-height: 90vh; overflow-y: auto; padding: 20px 20px 36px; scrollbar-width: none; }
  .modal-sheet::-webkit-scrollbar { display: none; }
  .modal-handle { width: 40px; height: 4px; background: #334155; border-radius: 2px; margin: 0 auto 18px; }
  .modal-title { font-size: 18px; font-weight: 800; margin-bottom: 18px; }

  .field { margin-bottom: 14px; }
  .field label { display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; color: #64748b; margin-bottom: 6px; }
  .field input, .field textarea, .field select { width: 100%; background: #131929; border: 1px solid #1e293b; border-radius: 10px; padding: 11px 13px; color: #e2e8f0; font-size: 14px; font-family: 'Outfit', sans-serif; outline: none; transition: border-color 0.15s; }
  .field input:focus, .field textarea:focus, .field select:focus { border-color: #fbbf24; }
  .field textarea { resize: none; height: 72px; }
  .field select option { background: #131929; }

  .field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }

  .pax-btns { display: flex; gap: 8px; }
  .pax-btn { flex: 1; background: #131929; border: 1px solid #1e293b; border-radius: 8px; padding: 10px 0; font-size: 14px; font-weight: 700; color: #94a3b8; cursor: pointer; transition: all 0.15s; text-align: center; }
  .pax-btn.sel { background: #fbbf2420; border-color: #fbbf24; color: #fbbf24; }

  .toggle-row { display: flex; align-items: center; justify-content: space-between; background: #131929; border: 1px solid #1e293b; border-radius: 10px; padding: 12px 14px; margin-bottom: 14px; cursor: pointer; }
  .toggle-row .t-label { font-size: 14px; font-weight: 600; }
  .toggle-switch { width: 44px; height: 26px; background: #1e293b; border-radius: 13px; position: relative; transition: background 0.2s; flex-shrink: 0; }
  .toggle-switch.on { background: #fbbf24; }
  .toggle-switch::after { content: ''; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; background: #fff; border-radius: 50%; transition: transform 0.2s; }
  .toggle-switch.on::after { transform: translateX(18px); }

  .seg-ctrl { display: flex; background: #131929; border: 1px solid #1e293b; border-radius: 10px; padding: 3px; margin-bottom: 14px; }
  .seg-opt { flex: 1; text-align: center; padding: 8px 0; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; color: #64748b; transition: all 0.15s; }
  .seg-opt.sel { background: #1e293b; color: #e2e8f0; }

  .action-btn { width: 100%; padding: 15px; border-radius: 12px; border: none; font-size: 15px; font-weight: 700; font-family: 'Outfit', sans-serif; cursor: pointer; margin-bottom: 10px; transition: opacity 0.15s; }
  .action-btn:active { opacity: 0.8; }
  .action-btn.primary { background: #fbbf24; color: #0a0e1a; }
  .action-btn.blue { background: #3b82f6; color: #fff; }
  .action-btn.green { background: #10b981; color: #fff; }
  .action-btn.grey { background: #1e293b; color: #94a3b8; }
  .action-btn.red { background: #ef444420; color: #f87171; border: 1px solid #7f1d1d; }
  .action-btn.danger { background: #ef4444; color: #fff; }

  .detail-row { display: flex; justify-content: space-between; align-items: flex-start; padding: 9px 0; border-bottom: 1px solid #1e293b; }
  .detail-row:last-child { border-bottom: none; }
  .detail-key { font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; font-weight: 600; }
  .detail-val { font-size: 13px; color: #e2e8f0; text-align: right; max-width: 60%; line-height: 1.4; }

  .rpt-period { display: flex; gap: 8px; margin-bottom: 16px; overflow-x: auto; padding-bottom: 4px; scrollbar-width: none; }
  .rpt-period::-webkit-scrollbar { display: none; }
  .period-btn { flex-shrink: 0; background: #131929; border: 1px solid #1e293b; border-radius: 8px; padding: 7px 14px; font-size: 12px; font-weight: 700; color: #64748b; cursor: pointer; white-space: nowrap; transition: all 0.15s; }
  .period-btn.sel { background: #fbbf2420; border-color: #fbbf24; color: #fbbf24; }

  .rpt-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px; }
  .rpt-stat { background: #131929; border: 1px solid #1e293b; border-radius: 12px; padding: 14px; }
  .rpt-stat .rv { font-size: 24px; font-weight: 800; line-height: 1; margin-bottom: 3px; }
  .rpt-stat .rl { font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; font-weight: 600; }

  .add-fab { position: fixed; bottom: calc(68px + env(safe-area-inset-bottom, 0px)); right: calc(50% - 240px + 16px); width: 52px; height: 52px; border-radius: 50%; background: #fbbf24; border: none; color: #0a0e1a; font-size: 26px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 20px #fbbf2440; z-index: 50; transition: transform 0.15s; }
  .add-fab:active { transform: scale(0.93); }

  @media (max-width: 480px) { .add-fab { right: 16px; } }

  .empty { text-align: center; padding: 48px 20px; color: #475569; }
  .empty .e-icon { font-size: 40px; margin-bottom: 10px; }
  .empty .e-text { font-size: 14px; font-weight: 500; }

  .filter-bar { display: flex; gap: 8px; margin-bottom: 14px; overflow-x: auto; padding-bottom: 2px; scrollbar-width: none; }
  .filter-bar::-webkit-scrollbar { display: none; }
  .filter-btn { flex-shrink: 0; background: #131929; border: 1px solid #1e293b; border-radius: 8px; padding: 6px 13px; font-size: 12px; font-weight: 700; color: #64748b; cursor: pointer; transition: all 0.15s; }
  .filter-btn.sel { border-color: #fbbf24; color: #fbbf24; background: #fbbf2415; }

  .actual-fare-input { width: 100%; background: #1e293b; border: 2px solid #fbbf24; border-radius: 10px; padding: 13px 14px; color: #fbbf24; font-size: 20px; font-family: 'DM Mono', monospace; font-weight: 500; outline: none; text-align: center; margin: 12px 0; }
`;

const styleEl = document.createElement("style");
styleEl.textContent = css;
document.head.appendChild(styleEl);

// ─── Helpers ──────────────────────────────────────────────────────────────────
function NavIcon({ name }) {
  if (name === "dashboard") return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/>
      <rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>
    </svg>
  );
  if (name === "bookings") return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/>
      <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  );
  if (name === "reports") return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
      <line x1="6" y1="20" x2="6" y2="14"/>
    </svg>
  );
  return null;
}

// ─── Empty booking template ───────────────────────────────────────────────────
function emptyBooking() {
  return {
    id: uid(),
    date: today(),
    pickupTime: "",
    passengerName: "",
    phone: "",
    numPassengers: 1,
    pickupAddress: "",
    dropoffAddress: "",
    agreedFare: "",
    paymentType: "Cash",
    isAirport: false,
    airportDirection: "dropoff",
    flightNumber: "",
    notes: "",
    status: "pending",
    actualFare: "",
    completedAt: null,
    createdAt: Date.now(),
  };
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [bookings, setBookings] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const [showAdd, setShowAdd] = useState(false);
  const [editBooking, setEditBooking] = useState(null);
  const [viewBooking, setViewBooking] = useState(null);
  const [completing, setCompleting] = useState(null);

  const [listFilter, setListFilter] = useState("today");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    const b = loadBookings();
    setBookings(b);
    setLoaded(true);
  }, []);

  const persist = useCallback((b) => {
    setBookings(b);
    saveBookings(b);
  }, []);

  const todayStr = today();
  const todayBookings = bookings.filter(b => b.date === todayStr);
  const actionable = todayBookings.filter(b => b.status === "pending" || b.status === "enroute");
  const badge = actionable.length;

  const todayPending   = todayBookings.filter(b => b.status === "pending").length;
  const todayEnRoute   = todayBookings.filter(b => b.status === "enroute").length;
  const todayComplete  = todayBookings.filter(b => b.status === "complete").length;
  const todayCancelled = todayBookings.filter(b => b.status === "cancelled" || b.status === "noshow").length;
  const todayTotal     = todayBookings.length;

  const todayCollected = todayBookings
    .filter(b => b.status === "complete")
    .reduce((s, b) => s + (parseFloat(b.actualFare) || parseFloat(b.agreedFare) || 0), 0);
  const todayExpected = todayBookings
    .filter(b => b.status === "pending" || b.status === "enroute")
    .reduce((s, b) => s + (parseFloat(b.agreedFare) || 0), 0);

  const nextJob = todayBookings
    .filter(b => b.status === "pending")
    .sort((a, b) => (a.pickupTime || "").localeCompare(b.pickupTime || ""))[0];

  function saveBookingEntry(b) {
    const idx = bookings.findIndex(x => x.id === b.id);
    const updated = idx >= 0
      ? bookings.map(x => x.id === b.id ? b : x)
      : [b, ...bookings];
    persist(updated);
  }

  function updateStatus(id, status, extra = {}) {
    persist(bookings.map(b => b.id === id ? { ...b, status, ...extra } : b));
  }

  function deleteBooking(id) {
    persist(bookings.filter(b => b.id !== id));
  }

  function getFilteredBookings() {
    let list = [...bookings];
    if (listFilter === "today") {
      list = list.filter(b => b.date === todayStr);
    } else if (listFilter === "tomorrow") {
      const t = new Date(); t.setDate(t.getDate() + 1);
      list = list.filter(b => b.date === t.toISOString().slice(0,10));
    } else if (listFilter === "week") {
      const from = new Date(); from.setDate(from.getDate() - from.getDay());
      const to = new Date(from); to.setDate(to.getDate() + 6);
      list = list.filter(b => b.date >= from.toISOString().slice(0,10) && b.date <= to.toISOString().slice(0,10));
    } else if (listFilter === "upcoming") {
      list = list.filter(b => b.date >= todayStr && (b.status === "pending" || b.status === "enroute"));
    }
    if (statusFilter !== "all") list = list.filter(b => b.status === statusFilter);
    list.sort((a, b) => (a.date + a.pickupTime).localeCompare(b.date + b.pickupTime));
    return list;
  }

  if (!loaded) return <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",color:"#64748b",fontSize:14}}>Loading…</div>;

  return (
    <div className="app">
      <div className="header">
        <div className="header-row">
          <div className="header-title">🚕 <span>Cab</span>Track</div>
          <div style={{fontSize:12,color:"#94a3b8",fontFamily:"'DM Mono',monospace"}}>{new Date().toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"})}</div>
        </div>
      </div>

      <div className="content">
        {tab === "dashboard" && <Dashboard
          todayBookings={todayBookings}
          todayPending={todayPending}
          todayEnRoute={todayEnRoute}
          todayComplete={todayComplete}
          todayCancelled={todayCancelled}
          todayTotal={todayTotal}
          todayCollected={todayCollected}
          todayExpected={todayExpected}
          nextJob={nextJob}
          onJobTap={b => { setViewBooking(b); }}
        />}
        {tab === "bookings" && <BookingsList
          bookings={getFilteredBookings()}
          listFilter={listFilter} setListFilter={setListFilter}
          statusFilter={statusFilter} setStatusFilter={setStatusFilter}
          onTap={b => setViewBooking(b)}
        />}
        {tab === "reports" && <Reports bookings={bookings} />}
      </div>

      {(tab === "bookings" || tab === "dashboard") && (
        <button className="add-fab" onClick={() => { setEditBooking(emptyBooking()); setShowAdd(true); }}>+</button>
      )}

      <nav className="nav">
        {[["dashboard","Dashboard"],["bookings","Bookings"],["reports","Reports"]].map(([t,l]) => (
          <button key={t} className={`nav-btn ${tab===t?"active":""}`} onClick={() => setTab(t)}>
            <NavIcon name={t} />
            <span>{l}</span>
            {t === "bookings" && badge > 0 && <div className="nav-badge">{badge}</div>}
          </button>
        ))}
      </nav>

      {showAdd && editBooking && (
        <AddBookingModal
          booking={editBooking}
          onSave={b => { saveBookingEntry(b); setShowAdd(false); setEditBooking(null); }}
          onClose={() => { setShowAdd(false); setEditBooking(null); }}
        />
      )}

      {viewBooking && !completing && (
        <BookingDetailModal
          booking={bookings.find(b => b.id === viewBooking.id) || viewBooking}
          onClose={() => setViewBooking(null)}
          onEnRoute={id => { updateStatus(id, "enroute"); setViewBooking(null); }}
          onComplete={id => setCompleting({ id, actualFare: "" })}
          onCancel={id => { updateStatus(id, "cancelled"); setViewBooking(null); }}
          onNoShow={id => { updateStatus(id, "noshow"); setViewBooking(null); }}
          onEdit={b => { setEditBooking({...b}); setShowAdd(true); setViewBooking(null); }}
          onDelete={id => { deleteBooking(id); setViewBooking(null); }}
        />
      )}

      {completing && (
        <CompleteFareModal
          booking={bookings.find(b => b.id === completing.id)}
          actualFare={completing.actualFare}
          onChange={v => setCompleting(c => ({...c, actualFare: v}))}
          onConfirm={() => {
            updateStatus(completing.id, "complete", {
              actualFare: completing.actualFare || bookings.find(b=>b.id===completing.id)?.agreedFare || "",
              completedAt: new Date().toISOString()
            });
            setCompleting(null);
            setViewBooking(null);
          }}
          onClose={() => { setCompleting(null); }}
        />
      )}
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
function Dashboard({ todayBookings, todayPending, todayEnRoute, todayComplete, todayCancelled, todayTotal, todayCollected, todayExpected, nextJob, onJobTap }) {
  const safe = todayTotal || 1;
  const pComplete  = (todayComplete  / safe) * 100;
  const pEnRoute   = (todayEnRoute   / safe) * 100;
  const pPending   = (todayPending   / safe) * 100;

  return (
    <div>
      <div className="dash-grid">
        <div className="stat-card">
          <div className="val" style={{color:"#fbbf24"}}>{todayTotal}</div>
          <div className="lbl">Jobs Today</div>
        </div>
        <div className="stat-card">
          <div className="val" style={{color:"#34d399"}}>{todayComplete}</div>
          <div className="lbl">Completed</div>
        </div>
        <div className="stat-card">
          <div className="val" style={{color:"#60a5fa"}}>{todayEnRoute}</div>
          <div className="lbl">En Route</div>
        </div>
        <div className="stat-card">
          <div className="val" style={{color:"#f59e0b"}}>{todayPending}</div>
          <div className="lbl">Pending</div>
        </div>
      </div>

      {todayTotal > 0 && (
        <div className="card" style={{padding:"14px 16px 12px"}}>
          <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.6px",color:"#64748b",marginBottom:6}}>Today's Progress</div>
          <div className="progress-bar">
            <div className="progress-seg" style={{width:`${pComplete}%`,background:"#34d399"}} />
            <div className="progress-seg" style={{width:`${pEnRoute}%`,background:"#60a5fa"}} />
            <div className="progress-seg" style={{width:`${pPending}%`,background:"#f59e0b"}} />
          </div>
          <div className="progress-legend">
            <div className="legend-dot" style={{"--c":"#34d399"}}>Done ({todayComplete})</div>
            <div className="legend-dot" style={{"--c":"#60a5fa"}}>En Route ({todayEnRoute})</div>
            <div className="legend-dot" style={{"--c":"#f59e0b"}}>Pending ({todayPending})</div>
            {todayCancelled > 0 && <div className="legend-dot" style={{"--c":"#6b7280"}}>Cancelled ({todayCancelled})</div>}
          </div>
        </div>
      )}

      <div className="money-row">
        <div className="money-card">
          <div className="m-val" style={{color:"#34d399"}}>{fmtMoney(todayCollected)}</div>
          <div className="m-lbl">Collected</div>
        </div>
        <div className="money-card">
          <div className="m-val" style={{color:"#f59e0b"}}>{fmtMoney(todayExpected)}</div>
          <div className="m-lbl">Expected Remaining</div>
        </div>
      </div>

      {nextJob ? (
        <div className="next-job" style={{cursor:"pointer"}} onClick={() => onJobTap(nextJob)}>
          <div className="next-job-label">⚡ Next Job</div>
          <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:12}}>
            <div style={{flex:1}}>
              <div className="next-job-name">{nextJob.passengerName || "Unknown"}</div>
              <div className="next-job-route">
                {nextJob.pickupAddress && <div>📍 {nextJob.pickupAddress}</div>}
                {nextJob.dropoffAddress && <div>🏁 {nextJob.dropoffAddress}</div>}
              </div>
              {nextJob.isAirport && <div className="airport-tag" style={{marginTop:6,display:"inline-block"}}>✈️ Airport {nextJob.airportDirection === "pickup" ? "Pick Up" : "Drop Off"}</div>}
            </div>
            <div style={{textAlign:"right",flexShrink:0}}>
              <div className="next-job-time">{nextJob.pickupTime || "—"}</div>
              {nextJob.agreedFare && <div style={{fontFamily:"'DM Mono',monospace",fontSize:13,color:"#94a3b8",marginTop:4}}>{fmtMoney(nextJob.agreedFare)}</div>}
            </div>
          </div>
        </div>
      ) : todayTotal === 0 ? (
        <div className="card" style={{textAlign:"center",padding:"28px 20px",color:"#475569"}}>
          <div style={{fontSize:32,marginBottom:8}}>📋</div>
          <div style={{fontSize:14,fontWeight:600}}>No jobs booked today</div>
          <div style={{fontSize:12,marginTop:4}}>Tap + to add a booking</div>
        </div>
      ) : (
        <div className="card" style={{textAlign:"center",padding:"22px",color:"#64748b"}}>
          <div style={{fontSize:24,marginBottom:6}}>🎉</div>
          <div style={{fontSize:14,fontWeight:600}}>All jobs done for today!</div>
        </div>
      )}

      {todayBookings.length > 0 && (
        <>
          <div className="section-head" style={{marginTop:4}}>
            <div className="section-title">Today's Jobs</div>
          </div>
          {[...todayBookings]
            .sort((a,b)=>(a.pickupTime||"").localeCompare(b.pickupTime||""))
            .map(b => <BookingRow key={b.id} booking={b} onTap={()=>onJobTap(b)} />)
          }
        </>
      )}
      <div style={{height:80}} />
    </div>
  );
}

// ─── BookingsList ─────────────────────────────────────────────────────────────
function BookingsList({ bookings, listFilter, setListFilter, statusFilter, setStatusFilter, onTap }) {
  return (
    <div>
      <div className="filter-bar">
        {[["today","Today"],["tomorrow","Tomorrow"],["week","This Week"],["upcoming","Upcoming"],["all","All"]].map(([v,l]) => (
          <button key={v} className={`filter-btn ${listFilter===v?"sel":""}`} onClick={()=>setListFilter(v)}>{l}</button>
        ))}
      </div>
      <div className="filter-bar">
        {[["all","All"],["pending","⏳ Pending"],["enroute","🚗 En Route"],["complete","✅ Done"],["cancelled","❌ Cancelled"],["noshow","👻 No Show"]].map(([v,l]) => (
          <button key={v} className={`filter-btn ${statusFilter===v?"sel":""}`} onClick={()=>setStatusFilter(v)}>{l}</button>
        ))}
      </div>
      {bookings.length === 0 ? (
        <div className="empty">
          <div className="e-icon">📭</div>
          <div className="e-text">No bookings here</div>
        </div>
      ) : bookings.map(b => <BookingRow key={b.id} booking={b} onTap={()=>onTap(b)} showDate />)}
      <div style={{height:80}} />
    </div>
  );
}

// ─── BookingRow ───────────────────────────────────────────────────────────────
function BookingRow({ booking: b, onTap, showDate }) {
  const s = STATUS[b.status];
  return (
    <div className="booking-card" onClick={onTap}>
      <div className="bc-top">
        <div>
          <div className="bc-name">{b.passengerName || "Unnamed Passenger"}</div>
          {showDate && b.date !== today() && (
            <div style={{fontSize:11,color:"#64748b",marginTop:1,fontFamily:"'DM Mono',monospace"}}>{fmtDate(b.date)}</div>
          )}
        </div>
        <div style={{textAlign:"right"}}>
          <div className="bc-time">{b.pickupTime || "—"}</div>
          <div style={{fontSize:11,color:"#64748b",marginTop:2}}>{b.numPassengers} pax</div>
        </div>
      </div>
      <div className="bc-route">
        {b.pickupAddress && <div>📍 {b.pickupAddress}</div>}
        {b.dropoffAddress && <div>🏁 {b.dropoffAddress}</div>}
      </div>
      <div className="bc-bottom">
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <div className="status-pill" style={{color:s.color,borderColor:s.color+"50",background:s.color+"18"}}>
            {s.icon} {s.label}
          </div>
          {b.isAirport && <div className="airport-tag">✈️</div>}
        </div>
        <div className="fare-chip">
          {b.status === "complete" && b.actualFare
            ? fmtMoney(b.actualFare)
            : b.agreedFare ? fmtMoney(b.agreedFare) : "—"
          }
        </div>
      </div>
    </div>
  );
}

// ─── BookingDetailModal ───────────────────────────────────────────────────────
function BookingDetailModal({ booking: b, onClose, onEnRoute, onComplete, onCancel, onNoShow, onEdit, onDelete }) {
  const s = STATUS[b.status];
  const [showConfirmDel, setShowConfirmDel] = useState(false);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" onClick={e=>e.stopPropagation()}>
        <div className="modal-handle" />
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
          <div>
            <div style={{fontSize:18,fontWeight:800}}>{b.passengerName || "Unnamed"}</div>
            <div style={{fontSize:11,color:"#64748b",fontFamily:"'DM Mono',monospace",marginTop:2}}>{fmtDate(b.date)} · {b.pickupTime||"No time set"}</div>
          </div>
          <div className="status-pill" style={{color:s.color,borderColor:s.color+"50",background:s.color+"18",fontSize:12}}>
            {s.icon} {s.label}
          </div>
        </div>

        <div className="card" style={{marginBottom:16}}>
          {b.pickupAddress && <div className="detail-row"><div className="detail-key">Pick Up</div><div className="detail-val">{b.pickupAddress}</div></div>}
          {b.dropoffAddress && <div className="detail-row"><div className="detail-key">Drop Off</div><div className="detail-val">{b.dropoffAddress}</div></div>}
          {b.isAirport && <div className="detail-row"><div className="detail-key">Airport</div><div className="detail-val">✈️ {b.airportDirection === "pickup" ? "Pick Up" : "Drop Off"}{b.flightNumber ? ` · ${b.flightNumber}` : ""}</div></div>}
          <div className="detail-row"><div className="detail-key">Phone</div><div className="detail-val">{b.phone||"—"}</div></div>
          <div className="detail-row"><div className="detail-key">Passengers</div><div className="detail-val">{b.numPassengers}</div></div>
          <div className="detail-row"><div className="detail-key">Agreed Fare</div><div className="detail-val" style={{color:"#fbbf24",fontFamily:"'DM Mono',monospace"}}>{b.agreedFare ? fmtMoney(b.agreedFare) : "—"}</div></div>
          {b.status === "complete" && b.actualFare && <div className="detail-row"><div className="detail-key">Collected</div><div className="detail-val" style={{color:"#34d399",fontFamily:"'DM Mono',monospace"}}>{fmtMoney(b.actualFare)}</div></div>}
          <div className="detail-row"><div className="detail-key">Payment</div><div className="detail-val">{b.paymentType}</div></div>
          {b.notes && <div className="detail-row"><div className="detail-key">Notes</div><div className="detail-val">{b.notes}</div></div>}
          {b.completedAt && <div className="detail-row"><div className="detail-key">Completed</div><div className="detail-val">{new Date(b.completedAt).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})}</div></div>}
        </div>

        {b.status === "pending" && <>
          <button className="action-btn blue" onClick={()=>onEnRoute(b.id)}>🚗 Mark En Route</button>
          <button className="action-btn green" onClick={()=>onComplete(b.id)}>✅ Complete Job</button>
          <button className="action-btn grey" onClick={()=>onCancel(b.id)}>❌ Cancel Booking</button>
          <button className="action-btn red" onClick={()=>onNoShow(b.id)}>👻 No Show</button>
        </>}
        {b.status === "enroute" && <>
          <button className="action-btn green" onClick={()=>onComplete(b.id)}>✅ Complete Job</button>
          <button className="action-btn grey" onClick={()=>onCancel(b.id)}>❌ Cancel</button>
        </>}

        <button className="action-btn grey" style={{marginTop:4}} onClick={()=>onEdit(b)}>✏️ Edit Booking</button>
        {!showConfirmDel
          ? <button className="action-btn red" onClick={()=>setShowConfirmDel(true)}>🗑 Delete</button>
          : <button className="action-btn danger" onClick={()=>onDelete(b.id)}>Confirm Delete</button>
        }
        <button className="action-btn grey" style={{marginTop:4}} onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

// ─── CompleteFareModal ────────────────────────────────────────────────────────
function CompleteFareModal({ booking: b, actualFare, onChange, onConfirm, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" onClick={e=>e.stopPropagation()}>
        <div className="modal-handle" />
        <div className="modal-title">💰 Fare Collected</div>
        <div style={{fontSize:13,color:"#64748b",marginBottom:8}}>Agreed fare: <span style={{color:"#fbbf24",fontFamily:"'DM Mono',monospace"}}>{b?.agreedFare ? fmtMoney(b.agreedFare) : "Not set"}</span></div>
        <div style={{fontSize:13,color:"#94a3b8",marginBottom:4}}>Enter actual amount collected (leave blank to use agreed fare)</div>
        <input
          className="actual-fare-input"
          type="number"
          placeholder={b?.agreedFare || "0.00"}
          value={actualFare}
          onChange={e=>onChange(e.target.value)}
          inputMode="decimal"
          autoFocus
        />
        <button className="action-btn green" onClick={onConfirm}>✅ Confirm Complete</button>
        <button className="action-btn grey" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

// ─── AddBookingModal ──────────────────────────────────────────────────────────
function AddBookingModal({ booking: initial, onSave, onClose }) {
  const [b, setB] = useState(initial);
  const set = (k, v) => setB(p => ({...p, [k]: v}));

  const isEdit = !!initial.passengerName || initial.status !== "pending";

  function submit() {
    if (!b.passengerName.trim()) {
      alert("Please enter a passenger name.");
      return;
    }
    onSave(b);
  }

  return (
    <div className="modal-overlay">
      <div className="modal-sheet">
        <div className="modal-handle" />
        <div className="modal-title">{isEdit ? "✏️ Edit Booking" : "➕ New Booking"}</div>

        <div className="field-row">
          <div className="field">
            <label>Date</label>
            <input type="date" value={b.date} onChange={e=>set("date",e.target.value)} />
          </div>
          <div className="field">
            <label>Pickup Time</label>
            <input type="time" value={b.pickupTime} onChange={e=>set("pickupTime",e.target.value)} />
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label>Passenger Name</label>
            <input type="text" placeholder="Full name" value={b.passengerName} onChange={e=>set("passengerName",e.target.value)} />
          </div>
          <div className="field">
            <label>Phone</label>
            <input type="tel" placeholder="07..." value={b.phone} onChange={e=>set("phone",e.target.value)} />
          </div>
        </div>

        <div className="field">
          <label>Passengers</label>
          <div className="pax-btns">
            {[1,2,3,4,5,6].map(n => (
              <button key={n} className={`pax-btn ${b.numPassengers===n?"sel":""}`} onClick={()=>set("numPassengers",n)}>{n}</button>
            ))}
          </div>
        </div>

        <div className="field">
          <label>Pickup Address</label>
          <input type="text" placeholder="Street, Town" value={b.pickupAddress} onChange={e=>set("pickupAddress",e.target.value)} />
        </div>
        <div className="field">
          <label>Drop-off Address</label>
          <input type="text" placeholder="Street, Town" value={b.dropoffAddress} onChange={e=>set("dropoffAddress",e.target.value)} />
        </div>

        <div className="toggle-row" onClick={()=>set("isAirport",!b.isAirport)}>
          <div>
            <div className="t-label">✈️ Airport Job</div>
            <div style={{fontSize:11,color:"#64748b",marginTop:2}}>Enable for airport pick up or drop off</div>
          </div>
          <div className={`toggle-switch ${b.isAirport?"on":""}`} />
        </div>

        {b.isAirport && <>
          <div className="field">
            <label>Direction</label>
            <div className="seg-ctrl">
              <div className={`seg-opt ${b.airportDirection==="dropoff"?"sel":""}`} onClick={()=>set("airportDirection","dropoff")}>Drop Off</div>
              <div className={`seg-opt ${b.airportDirection==="pickup"?"sel":""}`} onClick={()=>set("airportDirection","pickup")}>Pick Up</div>
            </div>
          </div>
          <div className="field">
            <label>Flight Number</label>
            <input type="text" placeholder="BA123 / EZY456" value={b.flightNumber} onChange={e=>set("flightNumber",e.target.value)} />
          </div>
        </>}

        <div className="field-row">
          <div className="field">
            <label>Agreed Fare (£)</label>
            <input type="number" placeholder="0.00" value={b.agreedFare} onChange={e=>set("agreedFare",e.target.value)} inputMode="decimal" />
          </div>
          <div className="field">
            <label>Payment Type</label>
            <select value={b.paymentType} onChange={e=>set("paymentType",e.target.value)}>
              {PAYMENT.map(p => <option key={p}>{p}</option>)}
            </select>
          </div>
        </div>

        <div className="field">
          <label>Notes / Special Instructions</label>
          <textarea placeholder="Child seat, wheelchair, gate code…" value={b.notes} onChange={e=>set("notes",e.target.value)} />
        </div>

        <button className="action-btn primary" onClick={submit}>
          {isEdit ? "Save Changes" : "Add Booking"}
        </button>
        <button className="action-btn grey" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

// ─── Reports ──────────────────────────────────────────────────────────────────
function Reports({ bookings }) {
  const [period, setPeriod] = useState("today");

  function getRange() {
    const now = new Date();
    const td = today();
    if (period === "today") return [td, td];
    if (period === "yesterday") {
      const y = new Date(); y.setDate(y.getDate()-1);
      const ys = y.toISOString().slice(0,10);
      return [ys, ys];
    }
    if (period === "week") {
      const from = new Date(); from.setDate(from.getDate() - from.getDay());
      const to = new Date(from); to.setDate(to.getDate()+6);
      return [from.toISOString().slice(0,10), to.toISOString().slice(0,10)];
    }
    if (period === "month") {
      const from = new Date(now.getFullYear(), now.getMonth(), 1);
      const to = new Date(now.getFullYear(), now.getMonth()+1, 0);
      return [from.toISOString().slice(0,10), to.toISOString().slice(0,10)];
    }
    if (period === "lastmonth") {
      const from = new Date(now.getFullYear(), now.getMonth()-1, 1);
      const to = new Date(now.getFullYear(), now.getMonth(), 0);
      return [from.toISOString().slice(0,10), to.toISOString().slice(0,10)];
    }
    return ["2000-01-01", "2099-12-31"];
  }

  const [from, to] = getRange();
  const filtered = bookings.filter(b => b.date >= from && b.date <= to);

  const total     = filtered.length;
  const completed = filtered.filter(b=>b.status==="complete").length;
  const cancelled = filtered.filter(b=>b.status==="cancelled").length;
  const noshow    = filtered.filter(b=>b.status==="noshow").length;
  const pending   = filtered.filter(b=>b.status==="pending").length;
  const enroute   = filtered.filter(b=>b.status==="enroute").length;

  const earnings  = filtered
    .filter(b=>b.status==="complete")
    .reduce((s,b)=>s+(parseFloat(b.actualFare)||parseFloat(b.agreedFare)||0),0);

  const expectedFromPending = filtered
    .filter(b=>b.status==="pending"||b.status==="enroute")
    .reduce((s,b)=>s+(parseFloat(b.agreedFare)||0),0);

  const compRate  = total > 0 ? ((completed/total)*100).toFixed(0) : 0;
  const avgFare   = completed > 0 ? (earnings/completed).toFixed(2) : 0;

  const airportJobs = filtered.filter(b=>b.isAirport);

  return (
    <div>
      <div className="rpt-period">
        {[["today","Today"],["yesterday","Yesterday"],["week","This Week"],["month","This Month"],["lastmonth","Last Month"],["all","All Time"]].map(([v,l])=>(
          <button key={v} className={`period-btn ${period===v?"sel":""}`} onClick={()=>setPeriod(v)}>{l}</button>
        ))}
      </div>

      <div className="rpt-grid">
        <div className="rpt-stat">
          <div className="rv" style={{color:"#fbbf24"}}>{total}</div>
          <div className="rl">Bookings</div>
        </div>
        <div className="rpt-stat">
          <div className="rv" style={{color:"#34d399"}}>{completed}</div>
          <div className="rl">Completed</div>
        </div>
        <div className="rpt-stat">
          <div className="rv" style={{color:"#34d399",fontFamily:"'DM Mono',monospace",fontSize:20}}>{fmtMoney(earnings)}</div>
          <div className="rl">Collected</div>
        </div>
        <div className="rpt-stat">
          <div className="rv" style={{color:"#f59e0b",fontFamily:"'DM Mono',monospace",fontSize:20}}>{fmtMoney(expectedFromPending)}</div>
          <div className="rl">Pending £</div>
        </div>
        <div className="rpt-stat">
          <div className="rv" style={{color:"#a78bfa"}}>{compRate}%</div>
          <div className="rl">Completion Rate</div>
        </div>
        <div className="rpt-stat">
          <div className="rv" style={{color:"#94a3b8",fontFamily:"'DM Mono',monospace",fontSize:20}}>{avgFare > 0 ? `£${avgFare}` : "—"}</div>
          <div className="rl">Avg Fare</div>
        </div>
        <div className="rpt-stat">
          <div className="rv" style={{color:"#9ca3af"}}>{cancelled}</div>
          <div className="rl">Cancelled</div>
        </div>
        <div className="rpt-stat">
          <div className="rv" style={{color:"#f87171"}}>{noshow}</div>
          <div className="rl">No Shows</div>
        </div>
      </div>

      {airportJobs.length > 0 && (
        <div className="card" style={{marginBottom:12}}>
          <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.6px",color:"#93c5fd",marginBottom:10}}>✈️ Airport Jobs</div>
          <div className="detail-row"><div className="detail-key">Total</div><div className="detail-val">{airportJobs.length}</div></div>
          <div className="detail-row"><div className="detail-key">Completed</div><div className="detail-val">{airportJobs.filter(b=>b.status==="complete").length}</div></div>
          <div className="detail-row"><div className="detail-key">Drop Offs</div><div className="detail-val">{airportJobs.filter(b=>b.airportDirection==="dropoff").length}</div></div>
          <div className="detail-row"><div className="detail-key">Pick Ups</div><div className="detail-val">{airportJobs.filter(b=>b.airportDirection==="pickup").length}</div></div>
          <div className="detail-row"><div className="detail-key">Airport Earnings</div><div className="detail-val" style={{color:"#34d399",fontFamily:"'DM Mono',monospace"}}>
            {fmtMoney(airportJobs.filter(b=>b.status==="complete").reduce((s,b)=>s+(parseFloat(b.actualFare)||parseFloat(b.agreedFare)||0),0))}
          </div></div>
        </div>
      )}

      {(pending > 0 || enroute > 0) && (
        <div className="card">
          <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.6px",color:"#64748b",marginBottom:10}}>Outstanding This Period</div>
          {pending > 0 && <div className="detail-row"><div className="detail-key">⏳ Pending</div><div className="detail-val">{pending} job{pending!==1?"s":""}</div></div>}
          {enroute > 0 && <div className="detail-row"><div className="detail-key">🚗 En Route</div><div className="detail-val">{enroute} job{enroute!==1?"s":""}</div></div>}
        </div>
      )}

      <div style={{height:80}} />
    </div>
  );
}
