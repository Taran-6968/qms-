import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Clock3, CheckCircle2, XCircle, Activity, CalendarCheck, MapPin, Plus, FileText, PhoneCall, Phone } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";
import EmptyState from "../components/EmptyState";

const fmt = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const statusBadge = (s) => {
  const base = "px-2 py-0.5 rounded-full font-black uppercase tracking-widest text-[10px]";
  if (s === "serving" || s === "visited" || s === "served") return `${base} nm-badge-success text-[var(--nm-success)]`;
  if (s === "cancelled") return `${base} nm-badge-danger text-[var(--nm-danger)]`;
  if (s === "called") return `${base} nm-badge-accent text-[var(--nm-accent-dark)]`;
  return `${base} nm-badge-warning text-[var(--nm-warning)]`;
};

const UserBookings = () => {
  const [appointments, setAppointments] = useState([]);
  const [tokens, setTokens] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("upcoming");

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [aRes, tRes, hRes] = await Promise.all([
          api.get("/appointments").catch(() => ({ data: [] })),
          api.get("/tokens").catch(() => ({ data: [] })),
          api.get("/visit-history").catch(() => ({ data: [] })),
        ]);
        const apptData = aRes?.data?.data || aRes?.data?.appointments || aRes?.data || [];
        const tokenData = tRes?.data?.data || tRes?.data?.tokens || tRes?.data || [];
        const histData = hRes?.data?.data || hRes?.data?.history || hRes?.data || [];
        
        setAppointments(Array.isArray(apptData) ? apptData : []);
        setTokens(Array.isArray(tokenData) ? tokenData : []);
        setHistory(Array.isArray(histData) ? histData : []);
      } catch (err) {
        toast.error("Failed to load your bookings");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <section className="mx-auto max-w-6xl animate-fade-in">
      <header className="mb-8">
        <h1 className="text-3xl font-black tracking-tight text-[var(--nm-text)]">
          My Bookings
        </h1>
        <p className="mt-1 text-sm font-semibold tracking-wide text-[var(--nm-text-muted)]">
          Manage your appointments and track your visits.
        </p>
      </header>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Tabs */}
          <div className="flex p-1 nm-inset rounded-2xl w-max">
            <button
              onClick={() => setActiveTab('upcoming')}
              className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                activeTab === 'upcoming' 
                ? 'nm-card text-[var(--nm-text)]' 
                : 'text-[var(--nm-text-muted)] hover:text-[var(--nm-text)]'
              }`}
            >
              Upcoming & Live
            </button>
            <button
              onClick={() => setActiveTab('past')}
              className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                activeTab === 'past' 
                ? 'nm-card text-[var(--nm-text)]' 
                : 'text-[var(--nm-text-muted)] hover:text-[var(--nm-text)]'
              }`}
            >
              Past Visits
            </button>
          </div>

          <div className="space-y-8">
        {loading ? (
          <EmptyState text="Loading bookings..." />
        ) : activeTab === 'upcoming' ? (
          <>
            {/* Live Tokens */}
            {tokens.filter(t => ['waiting', 'called', 'serving'].includes(t.status)).length > 0 && (
              <div>
                <h2 className="text-sm font-black uppercase tracking-widest text-[var(--nm-text)] mb-5 flex items-center gap-2">
                  <div className="w-8 h-8 nm-inset rounded-full flex items-center justify-center text-[var(--nm-accent-dark)]">
                    <Activity className="h-4 w-4" />
                  </div>
                  Live Queue Tokens
                </h2>
                <div className="grid gap-4 grid-cols-1">
                  {tokens.filter(t => ['waiting', 'called', 'serving'].includes(t.status)).map(t => (
                    <div key={t._id} className="nm-card p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="flex justify-between md:flex-col md:justify-center items-start gap-2 w-full md:w-auto">
                        <div>
                          <p className="text-4xl font-black text-[var(--nm-text)] leading-none">{t.tokenNo}</p>
                          <p className="text-[10px] font-black uppercase tracking-widest text-[var(--nm-text-muted)] mt-1.5">Token Number</p>
                        </div>
                        <span className={statusBadge(t.status)}>{t.status}</span>
                      </div>
                      <div className="w-full md:flex-1 space-y-3 nm-inset p-4 rounded-xl bg-[rgba(255,255,255,0.4)]">
                        <div className="flex justify-between items-center text-sm">
                          <span className="font-bold text-[var(--nm-text-muted)] flex items-center gap-1.5"><MapPin className="h-4 w-4" /> Branch</span>
                          <span className="font-bold text-[var(--nm-text)]">{t.branch?.name || "—"}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm border-t border-[rgba(163,177,198,0.2)] pt-3">
                          <span className="font-bold text-[var(--nm-text-muted)] flex items-center gap-1.5"><CalendarCheck className="h-4 w-4" /> Service</span>
                          <span className="font-bold text-[var(--nm-text)]">{t.service?.name || "—"}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Upcoming Appointments */}
            <div className="pt-2">
              <h2 className="text-sm font-black uppercase tracking-widest text-[var(--nm-text)] mb-5 flex items-center gap-2">
                <div className="w-8 h-8 nm-inset rounded-full flex items-center justify-center text-[var(--nm-accent-dark)]">
                  <Clock3 className="h-4 w-4" />
                </div>
                Advance Appointments
              </h2>
              {appointments.filter(a => a.status === 'pending' || a.status === 'confirmed').length === 0 ? (
                 <EmptyState text="No upcoming appointments found." />
              ) : (
                <div className="grid gap-4 grid-cols-1">
                  {appointments.filter(a => a.status === 'pending' || a.status === 'confirmed').map(a => (
                    <div key={a._id} className="nm-card p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="flex justify-between md:flex-col md:justify-center items-start gap-2 w-full md:w-auto">
                        <div>
                          <p className="font-black text-[var(--nm-text)] text-xl">{a.service?.name || "Consultation"}</p>
                          <p className="text-xs font-bold text-[var(--nm-text-muted)] mt-1">{a.branch?.name}</p>
                        </div>
                        <span className={statusBadge(a.status)}>{a.status}</span>
                      </div>
                      <div className="flex justify-center items-center nm-inset p-4 rounded-xl bg-[rgba(255,255,255,0.4)] md:min-w-[180px]">
                        <div className="text-center">
                          <p className="text-[10px] font-black uppercase tracking-widest text-[var(--nm-text-muted)] mb-1.5">Date & Time</p>
                          <p className="text-sm font-bold text-[var(--nm-text)]">{fmt(a.requestedAt)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="space-y-4">
             {history.length === 0 ? (
               <EmptyState text="No past visits found." />
             ) : (
               history.map(v => (
                <div key={v._id} className="nm-card p-5 rounded-2xl flex items-center justify-between gap-4">
                   <div>
                     <p className="font-black text-[var(--nm-text)]">{v.service?.name || "Checkup"}</p>
                     <p className="text-xs font-bold text-[var(--nm-text-muted)] mt-1 flex items-center gap-2">
                       <span>{v.branch?.name}</span>
                       <span className="w-1 h-1 rounded-full bg-[var(--nm-text-muted)] opacity-50"></span>
                       <span>{fmt(v.createdAt)}</span>
                     </p>
                   </div>
                   {v.feedback ? (
                     <span className="px-3 py-1 bg-[var(--nm-success)] text-white text-[10px] font-black uppercase tracking-widest rounded-full">Reviewed</span>
                   ) : (
                     <span className="px-3 py-1 bg-[rgba(163,177,198,0.2)] text-[var(--nm-text-muted)] text-[10px] font-black uppercase tracking-widest rounded-full">Completed</span>
                   )}
                </div>
               ))
             )}
          </div>
        )}
          </div>
        </div>

        {/* Sidebar Widgets */}
        <div className="space-y-6">
          <div className="nm-card p-6 rounded-[2rem] text-center space-y-4 shadow-[4px_4px_10px_rgba(163,177,198,0.3),-4px_-4px_10px_rgba(255,255,255,0.7)]">
            <div className="w-12 h-12 mx-auto nm-inset rounded-full flex items-center justify-center text-[var(--nm-accent-dark)]">
              <Plus className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-black text-[var(--nm-text)]">New Appointment</h3>
              <p className="text-xs font-bold text-[var(--nm-text-muted)] mt-1">Book a new consultation instantly.</p>
            </div>
            <Link to="/dashboard" className="nm-btn-primary w-full h-10 block leading-[40px] text-xs font-bold rounded-xl mt-4">
              Book Now
            </Link>
          </div>

          <div className="nm-card p-6 rounded-[2rem] space-y-4 shadow-[4px_4px_10px_rgba(163,177,198,0.3),-4px_-4px_10px_rgba(255,255,255,0.7)]">
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--nm-text)] border-b-2 border-[rgba(163,177,198,0.2)] pb-3 flex items-center gap-2">
              <FileText className="h-4 w-4 text-[var(--nm-accent)]" /> Quick Info
            </h3>
            <ul className="space-y-3 text-xs font-bold text-[var(--nm-text-muted)]">
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 mt-1 rounded-full bg-[var(--nm-accent)] shrink-0"></div>
                Please arrive 15 minutes before your scheduled appointment time.
              </li>
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 mt-1 rounded-full bg-[var(--nm-accent)] shrink-0"></div>
                Live queue tokens are valid only for today.
              </li>
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 mt-1 rounded-full bg-[var(--nm-accent)] shrink-0"></div>
                Contact the hospital directly for any cancellations.
              </li>
            </ul>
          </div>

          {/* Emergency / Help Desk Widget */}
          <div className="nm-card p-6 rounded-[2rem] bg-gradient-to-br from-[rgba(var(--nm-danger-rgb),0.05)] to-transparent border border-[rgba(var(--nm-danger-rgb),0.1)] space-y-4">
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--nm-danger)] flex items-center gap-2">
              <PhoneCall className="h-4 w-4" /> Emergency Help
            </h3>
            <p className="text-xs font-bold text-[var(--nm-text-muted)] leading-relaxed">
              Need immediate assistance? Our support desk is available 24/7.
            </p>
            <div className="flex items-center gap-3 nm-inset p-3 rounded-2xl bg-[rgba(255,255,255,0.5)]">
              <div className="w-10 h-10 nm-card rounded-full flex items-center justify-center overflow-hidden border-2 border-white">
                <img src="/support_icon.png?v=2" alt="Emergency" className="w-full h-full object-cover" />
              </div>
              <div>
                <p className="text-[9px] font-black uppercase tracking-widest text-[var(--nm-text-muted)]">Toll Free</p>
                <p className="text-sm font-black text-[var(--nm-text)]">1-800-HOSPITAL</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default UserBookings;
