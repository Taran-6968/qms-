import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Clock3, CheckCircle2, Activity, CalendarCheck, MapPin, Plus, FileText, PhoneCall } from "lucide-react";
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

const getGoogleCalendarUrl = (a) => {
  const title = `Appointment: ${a.service?.name || 'General'} at ${a.branch?.name || 'Hospital'}`;
  const location = `${a.branch?.name || ''} ${a.branch?.address || a.branch?.city || ''}`;
  const details = `Advance Appointment via QMS.\nService: ${a.service?.name || 'General'}`;
  
  const start = new Date(a.preferredSlotStartTime || a.requestedAt);
  const end = new Date(start.getTime() + 30 * 60000); // add 30 mins
  
  const fmtDate = (d) => d.toISOString().replace(/-|:|\.\d\d\d/g, "");
  
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${fmtDate(start)}/${fmtDate(end)}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(location)}`;
};

const UserBookings = () => {
  const [appointments, setAppointments] = useState([]);
  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [aRes, tRes] = await Promise.all([
          api.get("/appointments").catch(() => ({ data: [] })),
          api.get("/tokens").catch(() => ({ data: [] })),
        ]);
        const apptData = aRes?.data?.data || aRes?.data?.appointments || aRes?.data || [];
        const tokenData = tRes?.data?.data || tRes?.data?.tokens || tRes?.data || [];
        
        setAppointments(Array.isArray(apptData) ? apptData : []);
        setTokens(Array.isArray(tokenData) ? tokenData : []);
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
          Manage your upcoming appointments and track your live tokens.
        </p>
      </header>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <div className="space-y-8">
            {loading ? (
              <EmptyState text="Loading bookings..." />
            ) : (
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
                        <div key={t._id} className={`nm-card p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-6 ${
                          t.priority === 'emergency' ? 'border-l-4 border-red-400 bg-red-50/30' :
                          t.priority === 'vip'       ? 'border-l-4 border-yellow-400' :
                          t.priority === 'senior'    ? 'border-l-4 border-blue-400' : ''
                        }`}>
                          <div className="flex justify-between md:flex-col md:justify-center items-start gap-2 w-full md:w-auto">
                            <div>
                              <p className="text-4xl font-black text-[var(--nm-text)] leading-none">{t.tokenNo}</p>
                              <p className="text-[10px] font-black uppercase tracking-widest text-[var(--nm-text-muted)] mt-1.5">Token Number</p>
                            </div>
                            <div className="flex flex-col gap-1.5 items-end md:items-start">
                              <span className={statusBadge(t.status)}>{t.status}</span>
                              {t.priority === 'emergency' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-red-100 text-red-600 animate-pulse">🚨 Emergency</span>
                              )}
                              {t.priority === 'vip' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-yellow-100 text-yellow-700">⭐ VIP</span>
                              )}
                              {t.priority === 'senior' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-blue-100 text-blue-600">👴 Senior</span>
                              )}
                            </div>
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
                            {t.status === 'waiting' && t.estimatedWaitMins > 0 && (
                              <div className="flex justify-between items-center text-sm border-t border-[rgba(163,177,198,0.2)] pt-3">
                                <span className="font-bold text-[var(--nm-text-muted)] flex items-center gap-1.5"><Clock3 className="h-4 w-4" /> Est. Wait</span>
                                <span className="font-bold text-[var(--nm-accent)]">~{t.estimatedWaitMins} mins</span>
                              </div>
                            )}
                            {t.status === 'called' && (
                              <div className="mt-2 p-2 bg-[var(--nm-accent)]/10 rounded-lg text-center">
                                <p className="text-xs font-black text-[var(--nm-accent)] animate-pulse">🔔 Your turn! Please proceed to the counter.</p>
                              </div>
                            )}
                            {t.status === 'serving' && (
                              <div className="mt-2 p-2 bg-green-100 rounded-lg text-center">
                                <p className="text-xs font-black text-green-600">✅ You are currently being served.</p>
                              </div>
                            )}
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
                  {appointments.filter(a => (a.status === 'pending' || a.status === 'confirmed') && !a.isWalkIn).length === 0 ? (
                     <EmptyState text="No upcoming appointments found." />
                  ) : (
                    <div className="grid gap-4 grid-cols-1">
                      {appointments.filter(a => (a.status === 'pending' || a.status === 'confirmed') && !a.isWalkIn).map(a => (
                        <div key={a._id} className="nm-card p-6 rounded-2xl flex flex-col gap-6">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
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
                                <p className="text-sm font-bold text-[var(--nm-text)]">{fmt(a.preferredSlotStartTime)}</p>
                              </div>
                            </div>
                          </div>
                          
                          {/* Action Buttons */}
                          <div className="flex flex-col md:flex-row gap-3 pt-4 border-t border-[rgba(163,177,198,0.2)]">
                            <a 
                              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent((a.branch?.name || '') + ' ' + (a.branch?.address || a.branch?.city || ''))}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 nm-btn-secondary py-3 rounded-xl flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest text-[var(--nm-accent)] hover:text-[var(--nm-text)] transition-colors"
                            >
                              <MapPin className="h-4 w-4" /> Get Directions
                            </a>
                            <a 
                              href={getGoogleCalendarUrl(a)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 nm-btn-primary py-3 rounded-xl flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest transition-colors"
                            >
                              <CalendarCheck className="h-4 w-4" /> Add to Calendar
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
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
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--nm-danger)] bg-[var(--nm-surface)] shadow-md">
                <PhoneCall className="h-4 w-4" />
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
