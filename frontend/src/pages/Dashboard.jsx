import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { toast } from 'react-hot-toast';
import html2canvas from 'html2canvas';
import {
  ListTodo, Clock3, Activity, CheckCircle2, Zap, Bell, Building2, 
  ChevronRight, User, Phone, Edit, UserX, Star, HelpCircle, Settings, 
  LogOut, Users, Calendar, ArrowRight, UserCheck, FastForward, Download, Share2, Search, MapPin
} from 'lucide-react';

import StatCard from '../components/StatCard';

const AdminDashboard = () => {
  const { role, user } = useAuth();
  const [queueData, setQueueData] = useState(null);
  const [staffData, setStaffData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      const [qRes, sumRes, staffRes] = await Promise.all([
        api.get('/tokens/queue-status'),
        api.get('/dashboard/summary'),
        api.get('/dashboard/staff-performance').catch(() => ({ data: { counterStats: [] } }))
      ]);
      setQueueData({
        ...qRes.data.data,
        summary: sumRes.data.summary || sumRes.data || {}
      });
      setStaffData(staffRes.data?.counterStats || []);
    } catch (err) {
      console.error('Failed to load admin dashboard.', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(() => fetchDashboardData(true), 15000);
    return () => clearInterval(interval);
  }, []);

  const handleCallNext = async (tokenId) => {
    try {
      await api.patch(`/tokens/${tokenId}/status`, { status: 'called' });
      toast.success('Patient called — please proceed to counter!');
      fetchDashboardData(true);
    } catch (err) {
      toast.error('Failed to call patient.');
    }
  };

  const handleComplete = async (tokenId) => {
    try {
      await api.patch(`/tokens/${tokenId}/status`, { status: 'served' });
      toast.success('Patient marked as served ✓');
      fetchDashboardData(true);
    } catch (err) {
      toast.error('Failed to mark complete.');
    }
  };

  const handleStartServing = async (tokenId) => {
    try {
      await api.patch(`/tokens/${tokenId}/status`, { status: 'serving' });
      toast.success('Service started!');
      fetchDashboardData(true);
    } catch (err) {
      toast.error('Failed to start serving.');
    }
  };

  const handleSkip = async (tokenId) => {
    try {
      await api.patch(`/tokens/${tokenId}/status`, { status: 'no_show' });
      toast.success('Patient skipped.');
      fetchDashboardData(true);
    } catch (err) {
      toast.error('Failed to skip patient.');
    }
  };

  const handleToggleBreak = async (counterId, currentlyOnBreak) => {
    try {
      await api.patch(`/counters/${counterId}/status`, { status: currentlyOnBreak ? 'resume' : 'break' });
      toast.success(currentlyOnBreak ? 'Resumed from break.' : 'Queue paused for break.');
      fetchDashboardData(true);
    } catch (err) {
      toast.error('Failed to toggle break status.');
    }
  };

  if (loading && !queueData) {
    return <div className="min-h-[60vh] flex items-center justify-center nm-pulse text-lg font-bold text-[var(--nm-text-muted)]">Loading admin workspace...</div>;
  }

  const totalTokens = queueData?.summary?.tokensToday?.total ?? 0;
  const waitingTokens = queueData?.waiting ?? 0;
  const servingTokens = queueData?.tokens?.filter(t => t.status === 'serving').length ?? 0;
  const completedTokens = queueData?.servedToday ?? 0;
  const avgWait = queueData?.summary?.avgWaitMinutes != null ? `${queueData.summary.avgWaitMinutes}m` : '15m';

  return (
    <section className="space-y-6">
      <div className="nm-card">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">
              Control Center
            </p>
            <h1 className="mt-2 text-[32px] font-medium leading-none text-[var(--nm-text)]">
              {role === 'staff' ? 'Staff Dashboard' : 'Admin Dashboard'}
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-[var(--nm-text-muted)]">
              Overview of today's queue, live tracking, and staff performance.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard title="Total Patients" value={totalTokens} subtitle="Today's queue" icon={Users} />
          <StatCard title="Waiting" value={waitingTokens} subtitle="In lobby" icon={Clock3} />
          <StatCard title="Serving" value={servingTokens} subtitle="Currently with doc" icon={Activity} />
          <StatCard title="Completed" value={completedTokens} subtitle="Served today" icon={CheckCircle2} />
          <StatCard title="Avg Wait" value={avgWait} subtitle="Estimated time" icon={Activity} />
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        
        {/* Main Live Queue Table */}
        <div className="lg:col-span-2 nm-card flex flex-col">
          <div className="mb-6">
            <h2 className="text-xl font-medium text-[var(--nm-text)] flex items-center gap-2">
              <FastForward className="h-5 w-5 text-[var(--nm-accent)]" /> Live Queue
            </h2>
          </div>
          <div className="nm-table-wrap">
            <div className="overflow-x-auto">
              <table className="w-full text-left nm-table">
                <thead>
                  <tr>
                    <th>Token</th>
                    <th>Patient Name</th>
                    <th>Priority</th>
                    <th>Doctor / Service</th>
                    {role === 'staff' && <th className="text-right">Action</th>}
                  </tr>
                </thead>
                <tbody>
                {(queueData?.tokens || []).map(t => (
                  <tr key={t._id} className={`hover:bg-[rgba(163,177,198,0.05)] transition-colors ${
                    t.priority === 'emergency' ? 'bg-red-50/40 border-l-4 border-red-400' :
                    t.priority === 'vip'       ? 'bg-yellow-50/30 border-l-4 border-yellow-400' : ''
                  }`}>
                    <td className="px-4 py-4">
                      <p className="font-black text-[var(--nm-text)] text-lg leading-none mb-1.5">{t.tokenNo}</p>
                      <span className={`inline-block px-2 py-0.5 rounded-full font-black uppercase text-[9px] tracking-widest ${
                        t.status === 'serving' ? 'nm-badge-success text-[var(--nm-success)]' : 'nm-badge-accent text-[var(--nm-accent)]'
                      }`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-bold text-[var(--nm-text-muted)]">{t.user?.name || "Walk-in Patient"}</td>
                    <td className="px-4 py-4">
                      {t.priority === 'emergency' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-red-100 text-red-600 animate-pulse">🚨 Emergency</span>
                      )}
                      {t.priority === 'vip' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-yellow-100 text-yellow-700">⭐ VIP</span>
                      )}
                      {t.priority === 'senior' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-blue-100 text-blue-600">👴 Senior</span>
                      )}
                      {(!t.priority || t.priority === 'normal') && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-gray-100 text-gray-500">Normal</span>
                      )}
                    </td>
                    <td className="px-4 py-4 font-bold text-[var(--nm-text-muted)]">{t.counter?.name || t.service?.name || "—"}</td>
                    {role === 'staff' && (
                      <td className="px-4 py-4 flex justify-end gap-2">
                        {/* waiting → Call Next + Skip */}
                        {t.status === 'waiting' && (
                          <>
                            <button onClick={() => handleCallNext(t._id)} className="nm-btn-primary !h-8 !px-4 !py-0 !rounded-full text-xs font-bold">Call Next</button>
                            <button onClick={() => handleSkip(t._id)} className="nm-btn-danger !h-8 !px-3 !py-0 !rounded-full text-xs font-bold">Skip</button>
                          </>
                        )}
                        {/* called → Start Serving + Mark as Done */}
                        {t.status === 'called' && (
                          <>
                            <button onClick={() => handleStartServing(t._id)} className="nm-btn-accent !h-8 !px-4 !py-0 !rounded-full text-xs font-bold">▶ Start Serving</button>
                            <button onClick={() => handleComplete(t._id)} className="nm-btn-success !h-8 !px-4 !py-0 !rounded-full text-xs font-bold">Mark as Done</button>
                          </>
                        )}
                        {/* serving → Mark as Done only */}
                        {t.status === 'serving' && (
                          <button onClick={() => handleComplete(t._id)} className="nm-btn-success !h-8 !px-4 !py-0 !rounded-full text-xs font-bold">Mark as Done</button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
                {!(queueData?.tokens?.length) && (
                  <tr>
                    <td colSpan="5" className="text-center py-12 text-[var(--nm-text-muted)] font-bold">No active patients in the queue.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

        {/* Right Sidebar - Analytics & Doctors */}
        <div className="space-y-6">
          {/* Doctor Availability */}
          <div className="nm-card flex flex-col">
            <div className="mb-6">
              <h2 className="text-xl font-medium text-[var(--nm-text)] flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-[var(--nm-accent)]" /> Doctor Availability
              </h2>
            </div>
            <div className="space-y-4">
              {staffData.length > 0 ? staffData.map((staff, idx) => (
                <div key={idx} className="nm-inset p-4 rounded-xl flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-[var(--nm-text)] text-sm">{staff.counterName || "Doctor"}</h4>
                    <span className={`text-[10px] font-black uppercase tracking-wider ${staff.isOnBreak ? 'text-[var(--nm-accent)]' : staff.isOpen ? 'text-[var(--nm-success)]' : 'text-[var(--nm-danger)]'}`}>
                      {staff.isOnBreak ? 'On Break ☕' : staff.isOpen ? 'Available' : 'Busy'}
                    </span>
                  </div>
                  <div className="text-right flex items-center gap-4">
                    {user?.email === staff.staffEmail && staff.isOpen && (
                      <button 
                        onClick={() => handleToggleBreak(staff.counterId, staff.isOnBreak)}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest ${staff.isOnBreak ? 'bg-[var(--nm-success)] text-white' : 'bg-[var(--nm-accent)] text-white'} shadow-md hover:scale-105 transition-transform`}
                      >
                        {staff.isOnBreak ? 'Resume' : 'Take Break'}
                      </button>
                    )}
                    <div>
                      <span className="block text-xl font-black text-[var(--nm-accent-dark)]">{staff.totalServed || 0}</span>
                      <span className="text-[10px] font-bold uppercase text-[var(--nm-text-muted)]">Patients</span>
                    </div>
                  </div>
                </div>
              )) : (
                // Dummy Data to match user mockup if no actual staff configured
                <>
                  <div className="nm-inset p-4 rounded-xl flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-[var(--nm-text)] text-sm">Dr Sharma</h4>
                      <span className="text-[10px] font-black uppercase tracking-wider text-[var(--nm-success)]">Available</span>
                    </div>
                    <div className="text-right">
                      <span className="block text-xl font-black text-[var(--nm-accent-dark)]">15</span>
                      <span className="text-[10px] font-bold uppercase text-[var(--nm-text-muted)]">Patients</span>
                    </div>
                  </div>
                  <div className="nm-inset p-4 rounded-xl flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-[var(--nm-text)] text-sm">Dr Singh</h4>
                      <span className="text-[10px] font-black uppercase tracking-wider text-[var(--nm-danger)]">Busy</span>
                    </div>
                    <div className="text-right">
                      <span className="block text-xl font-black text-[var(--nm-accent-dark)]">8</span>
                      <span className="text-[10px] font-bold uppercase text-[var(--nm-text-muted)]">Patients</span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Today's Analytics */}
          <div className="nm-card flex flex-col">
            <div className="mb-6">
              <h2 className="text-xl font-medium text-[var(--nm-text)] flex items-center gap-2">
                <Activity className="h-5 w-5 text-[var(--nm-accent)]" /> Today's Analytics
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="nm-inset p-4 rounded-xl text-center flex flex-col justify-center">
                <p className="text-[10px] font-black uppercase tracking-wider text-[var(--nm-text-muted)] mb-1">Average Wait</p>
                <p className="text-lg font-black text-[var(--nm-text)]">{avgWait}</p>
              </div>
              <div className="nm-inset p-4 rounded-xl text-center flex flex-col justify-center">
                <p className="text-[10px] font-black uppercase tracking-wider text-[var(--nm-text-muted)] mb-1">Peak Hour</p>
                <p className="text-sm font-black text-[var(--nm-text)] mt-1">11 AM - 1 PM</p>
              </div>
              <div className="nm-inset p-4 rounded-xl text-center flex flex-col justify-center">
                <p className="text-[10px] font-black uppercase tracking-wider text-[var(--nm-text-muted)] mb-1">Total Completed</p>
                <p className="text-lg font-black text-[var(--nm-success)]">{completedTokens}</p>
              </div>
              <div className="nm-inset p-4 rounded-xl text-center flex flex-col justify-center">
                <p className="text-[10px] font-black uppercase tracking-wider text-[var(--nm-text-muted)] mb-1">No Shows</p>
                <p className="text-lg font-black text-[var(--nm-danger)]">{queueData?.summary?.tokensToday?.cancelled || 0}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};


// --- USER DASHBOARD ---
const UserDashboard = () => {
  const { user } = useAuth();
  const [myToken, setMyToken] = useState(null);
  const [myNextAppt, setMyNextAppt] = useState(null);
  const [unreadNotifications, setUnreadNotifications] = useState([]);
  const [visitHistory, setVisitHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Booking state
  const [activeTab, setActiveTab] = useState('book');
  const [branches, setBranches] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const filteredBranches = branches.filter(b => b.name.toLowerCase().includes(searchQuery.toLowerCase()) || (b.address && b.address.toLowerCase().includes(searchQuery.toLowerCase())));

  const handleSearchSelect = (branchId) => {
    setBookingForm(prev => ({ ...prev, branch: branchId }));
    setSearchQuery("");
    if (myToken) {
      setShowBookingForm(true);
      setTimeout(() => {
        const formEl = document.getElementById('booking-form-area');
        if (formEl) formEl.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  };
  const [services, setServices] = useState([]);
  const [bookingForm, setBookingForm] = useState({ branch: '', service: '' });
  const [showAllServices, setShowAllServices] = useState(false);
  const lastToastedNotifId = useRef(null);
  
  // Real-time queue info state (from token endpoint)
  const [queueStatusData, setQueueStatusData] = useState(null);

  const downloadTicket = async () => {
    const element = document.getElementById('digital-token-card');
    if (!element) return;
    try {
      const canvas = await html2canvas(element, { scale: 2, backgroundColor: null });
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `QueueFlow-Token-${myToken.tokenNo}.png`;
      link.href = dataUrl;
      link.click();
      toast.success('Ticket downloaded successfully!');
    } catch (err) {
      toast.error('Failed to download ticket.');
    }
  };

  const shareTicket = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My QueueFlow Token',
          text: `My token number is ${myToken.tokenNo}. I am currently waiting in the live queue.`,
          url: window.location.origin + '/dashboard',
        });
        toast.success('Ticket shared successfully!');
      } catch (err) {
        if (err.name !== 'AbortError') {
          toast.error('Failed to share ticket.');
        }
      }
    } else {
      toast.error('Web Share API not supported on this browser.');
    }
  };
  
  const location = useLocation();
  const [showBookingForm, setShowBookingForm] = useState(location.state?.showBooking || false);
  const [isBooking, setIsBooking] = useState(false);

  const load = async () => {
    try {
      const [tokenRes, apptRes, notifRes, branchRes, serviceRes] = await Promise.all([
        api.get("/tokens").catch(() => ({ data: [] })),
        api.get("/appointments").catch(() => ({ data: [] })),
        api.get("/notifications?isRead=false&limit=3").catch(() => ({ data: [] })),
        api.get("/branches?status=active").catch(() => ({ data: [] })),
        api.get("/services?status=active").catch(() => ({ data: [] }))
      ]);

      const tokens = tokenRes?.data?.tokens ?? tokenRes?.data ?? [];
      const activeToken = Array.isArray(tokens)
        ? tokens.find((t) => ["waiting", "called", "serving"].includes(t.status))
        : null;
      setMyToken(activeToken || null);

      if (activeToken) {
        try {
          const bId = activeToken.branch?._id || activeToken.branch;
          const sId = activeToken.service?._id || activeToken.service;
          if (bId && sId) {
            const qsRes = await api.get(`/tokens/queue-status?branch=${bId}&service=${sId}`);
            setQueueStatusData(qsRes.data.data);
          }
        } catch (e) {
          console.error("Failed to load queue status", e);
        }
      }

      const appts = apptRes?.data?.appointments ?? apptRes?.data ?? [];
      const upcoming = Array.isArray(appts)
        ? appts
            .filter((a) => a.status === "pending" || a.status === "confirmed")
            .sort((a, b) => new Date(a.preferredSlotStartTime) - new Date(b.preferredSlotStartTime))[0]
        : null;
      setMyNextAppt(upcoming || null);

      const notifs = notifRes?.data?.notifications ?? notifRes?.data ?? [];
      const unread = Array.isArray(notifs) ? notifs : [];
      setUnreadNotifications(unread);
      
      if (unread.length > 0 && unread[0]._id !== lastToastedNotifId.current) {
        toast.custom((t) => (
          <div className={`${t.visible ? 'animate-enter' : 'animate-leave'} max-w-md w-full bg-white shadow-lg rounded-2xl pointer-events-auto flex ring-1 ring-black ring-opacity-5`}>
            <div className="flex-1 w-0 p-4">
              <div className="flex items-start">
                <div className="flex-shrink-0 pt-0.5">
                  <Bell className="h-10 w-10 text-[var(--nm-accent)] animate-bounce" />
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-black text-gray-900">{unread[0].title}</p>
                  <p className="mt-1 text-sm text-gray-500">{unread[0].message}</p>
                </div>
              </div>
            </div>
            <div className="flex border-l border-gray-200">
              <button onClick={() => toast.dismiss(t.id)} className="w-full border border-transparent rounded-none rounded-r-2xl p-4 flex items-center justify-center text-sm font-black text-[var(--nm-accent)] hover:text-[var(--nm-accent-dark)] focus:outline-none">
                Close
              </button>
            </div>
          </div>
        ), { duration: 5000, position: 'top-right', id: 'new-notif-toast' });
        lastToastedNotifId.current = unread[0]._id;
      }
      
      const bData = branchRes?.data?.branches || branchRes?.data || [];
      const sData = serviceRes?.data?.services || serviceRes?.data || [];
      setBranches(Array.isArray(bData) ? bData : []);
      setServices(Array.isArray(sData) ? sData : []);
      
      try {
        const histRes = await api.get("/visit-history");
        const hist = histRes?.data?.visitHistory || histRes?.data || [];
        setVisitHistory(Array.isArray(hist) ? hist : []);
      } catch (e) {
        console.error("Failed to load visit history", e);
      }
    } catch (err) {
      console.error("Failed to load user dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const interval = setInterval(() => {
      load();
    }, 15000);
    return () => clearInterval(interval);
  }, [user?.id, myToken?._id]);

  const handleBooking = async (e, isWalkIn) => {
    e.preventDefault();
    if (!bookingForm.branch || !bookingForm.service) {
      return toast.error("Please select a hospital and department.");
    }
    if (!isWalkIn && !bookingForm.date) {
      return toast.error("Please select a date for the appointment.");
    }
    
    setIsBooking(true);
    try {
      let start, end;
      if (isWalkIn) {
        const now = new Date();
        start = now.toISOString();
        end = new Date(now.getTime() + 30 * 60000).toISOString();
      } else {
        start = new Date(bookingForm.date).toISOString();
        end = new Date(new Date(bookingForm.date).getTime() + 30 * 60000).toISOString();
      }

      const payload = {
        branch: bookingForm.branch,
        service: bookingForm.service,
        requestedAt: new Date().toISOString(),
        preferredSlotStartTime: start,
        preferredSlotEndTime: end,
        isWalkIn,
      };
      await api.post("/appointments", payload);
      toast.success(isWalkIn ? "Joined queue instantly!" : "Appointment booked!");
      setBookingForm({ branch: "", service: "", date: "" });
      setShowBookingForm(false);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to book");
    } finally {
      setIsBooking(false);
    }
  };

  if (loading && !myToken) {
    return (
      <div className="min-h-[60vh] flex flex-col justify-center items-center gap-4 nm-pulse text-lg font-bold text-[var(--nm-text-muted)]">
        <Activity className="h-10 w-10 text-[var(--nm-accent)] animate-spin" />
        Preparing Smart Queue...
      </div>
    );
  }

  // --- NOT JOINED STATE ---
  if (!myToken || showBookingForm) {
    return (
      <section className="nm-fade-in max-w-6xl mx-auto flex flex-col">
        {/* Top Bar for Not Joined State */}
        <div className="flex justify-end items-center mb-6 shrink-0 gap-4 w-full">
          
          {/* Global Search Bar */}
          <div className="flex-1 relative z-40">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-[var(--nm-text-muted)]" />
            </div>
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search nearby hospitals or clinics..." 
              className="w-full nm-inset pl-12 pr-4 py-3.5 rounded-full text-sm font-semibold text-[var(--nm-text)] placeholder-[var(--nm-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--nm-accent)]"
            />
            <button className="absolute inset-y-2 right-2 bg-[var(--nm-accent)] text-white px-4 rounded-full text-xs font-black uppercase tracking-widest hover:bg-[var(--nm-accent-dark)] transition-colors shadow-md">
              Find
            </button>
            
            {searchQuery && (
              <div className="absolute top-full mt-2 w-full nm-card p-2 max-h-60 overflow-y-auto z-50 rounded-2xl shadow-2xl border border-[rgba(255,255,255,0.2)]">
                {filteredBranches.length > 0 ? filteredBranches.map(b => (
                  <div key={b._id} onClick={() => handleSearchSelect(b._id)} className="p-3 hover:bg-[rgba(163,177,198,0.1)] rounded-xl cursor-pointer transition-colors border-b border-[rgba(163,177,198,0.1)] last:border-0">
                    <p className="font-bold text-sm text-[var(--nm-text)]">{b.name}</p>
                    {b.address && <p className="text-xs text-[var(--nm-text-muted)] truncate">{b.address}</p>}
                  </div>
                )) : (
                  <p className="p-4 text-center text-sm font-semibold text-[var(--nm-text-muted)]">No hospitals found</p>
                )}
              </div>
            )}
          </div>


        </div>
        
        <div className="grid lg:grid-cols-3 gap-8">
          
          {/* LEFT COLUMN: Main Action Area */}
          <div className="lg:col-span-2 space-y-8">
            <div className="mb-8 pl-2 flex justify-between items-start">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--nm-accent-dark)] mb-2 flex items-center gap-2">
                  <Activity className="h-4 w-4" /> Smart Queue Portal
                </p>
                <h1 className="text-4xl lg:text-[42px] font-black leading-none text-[var(--nm-text)] tracking-tight drop-shadow-sm">
                  {myToken ? "Book Another Visit" : `👋 Welcome, ${user?.name?.split(" ")[0] || "Patient"}`}
                </h1>
                <p className="text-sm font-semibold text-[var(--nm-text-muted)] mt-4 max-w-md leading-relaxed">
                  Skip the waiting room. Book your appointment or join the live queue instantly from anywhere.
                </p>
              </div>
              {myToken && (
                <button 
                  onClick={() => setShowBookingForm(false)}
                  className="px-4 py-2 text-xs font-black uppercase tracking-widest text-[var(--nm-text-muted)] hover:text-[var(--nm-text)] nm-inset rounded-xl"
                >
                  Back to Token
                </button>
              )}
            </div>

            <div className="nm-card overflow-hidden p-0 rounded-3xl shadow-[8px_8px_16px_rgba(163,177,198,0.4),-8px_-8px_16px_rgba(255,255,255,0.8)] border border-[rgba(255,255,255,0.5)]">
              <div className="flex border-b border-[rgba(163,177,198,0.2)]">
                <button 
                  className={`flex-1 py-5 text-sm font-black uppercase tracking-widest transition-all ${activeTab === 'book' ? 'text-[var(--nm-accent-dark)] bg-[rgba(163,177,198,0.1)] border-b-2 border-[var(--nm-accent)]' : 'text-[var(--nm-text-muted)] hover:bg-[rgba(163,177,198,0.05)]'}`}
                  onClick={() => setActiveTab('book')}
                >
                  Book Appointment
                </button>
                <button 
                  className={`flex-1 py-5 text-sm font-black uppercase tracking-widest transition-all ${activeTab === 'instant' ? 'text-[var(--nm-accent-dark)] bg-[rgba(163,177,198,0.1)] border-b-2 border-[var(--nm-accent)]' : 'text-[var(--nm-text-muted)] hover:bg-[rgba(163,177,198,0.05)]'}`}
                  onClick={() => setActiveTab('instant')}
                >
                  Join Instant Queue
                </button>
              </div>

              <form id="booking-form-area" className="p-8 md:p-10 space-y-6 bg-[rgba(255,255,255,0.2)]">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--nm-text-muted)] mb-2 pl-1 flex items-center gap-1.5"><Building2 className="h-3 w-3" /> Select Branch</label>
                    <select
                      className="nm-input w-full h-14 px-5 rounded-2xl font-bold text-sm text-[var(--nm-text)] bg-[var(--nm-bg)]"
                      value={bookingForm.branch}
                      onChange={(e) => setBookingForm({ ...bookingForm, branch: e.target.value })}
                    >
                      <option value="">{searchQuery ? (filteredBranches.length > 0 ? "Select from results..." : "No matches found") : "Choose Branch..."}</option>
                      {filteredBranches.map(b => <option key={b._id} value={b._id}>{b.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--nm-text-muted)] mb-2 pl-1 flex items-center gap-1.5"><Activity className="h-3 w-3" /> Select Service</label>
                    <select
                      className="nm-input w-full h-14 px-5 rounded-2xl font-bold text-sm text-[var(--nm-text)] bg-[var(--nm-bg)]"
                      value={bookingForm.service}
                      onChange={(e) => setBookingForm({ ...bookingForm, service: e.target.value })}
                    >
                      <option value="">Choose Service...</option>
                      {services.map(s => <option key={s._id} value={s._id}>{s.name} ({s.estimatedDurationMins}m)</option>)}
                    </select>
                  </div>
                </div>

                {activeTab === 'book' && (
                  <div className="nm-fade-in pt-2">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--nm-text-muted)] mb-2 pl-1 flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Select Date & Time</label>
                    <input
                      type="datetime-local"
                      className="nm-input w-full h-14 px-5 rounded-2xl font-bold text-sm text-[var(--nm-text)] bg-[var(--nm-bg)]"
                      value={bookingForm.date}
                      onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
                    />
                  </div>
                )}

                <div className="pt-6">
                  <button 
                    onClick={(e) => handleBooking(e, activeTab === 'instant')}
                    disabled={isBooking}
                    className="nm-btn-primary w-full h-16 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 text-base md:text-lg transition-transform hover:scale-[1.02] active:scale-95 shadow-lg"
                  >
                    {isBooking ? "Processing..." : activeTab === 'book' ? "Book Appointment" : <><Zap className="h-6 w-6" /> Get Instant Token</>}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* RIGHT COLUMN: Info Widgets */}
          <div className="lg:col-span-1 space-y-6 pt-1 lg:pt-0">
            
            {/* Upcoming Appointment Widget */}
            <div className="nm-card rounded-[2rem] p-6 space-y-4 shadow-[4px_4px_10px_rgba(163,177,198,0.3),-4px_-4px_10px_rgba(255,255,255,0.7)]">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--nm-accent-dark)] border-b-2 border-[rgba(163,177,198,0.2)] pb-3 flex items-center gap-2">
                <Calendar className="h-4 w-4" /> Upcoming Appointment
              </h3>
              {myNextAppt ? (
                <div className="nm-inset p-5 rounded-2xl flex flex-col gap-2 bg-[rgba(255,255,255,0.3)]">
                  <p className="font-black text-lg text-[var(--nm-text)] leading-tight truncate" title={myNextAppt.service?.name}>{myNextAppt.service?.name}</p>
                  <p className="text-xs font-bold text-[var(--nm-text-muted)] truncate" title={myNextAppt.branch?.name}>{myNextAppt.branch?.name}</p>
                  <div className="mt-3 pt-3 border-t border-[rgba(163,177,198,0.3)] flex justify-between items-center">
                    <div>
                      <p className="text-[9px] font-black uppercase tracking-widest text-[var(--nm-text-muted)]">Date & Time</p>
                      <p className="text-sm font-black text-[var(--nm-text)] mt-0.5">
                        {new Date(myNextAppt.preferredSlotStartTime).toLocaleDateString("en-IN", { month: 'short', day: 'numeric' })},{' '}
                        {new Date(myNextAppt.preferredSlotStartTime).toLocaleTimeString("en-IN", { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-6 text-center text-[var(--nm-text-muted)] flex flex-col items-center justify-center bg-[rgba(163,177,198,0.05)] rounded-2xl">
                  <Calendar className="h-8 w-8 mb-3 opacity-40 text-[var(--nm-accent)]" />
                  <p className="text-xs font-bold uppercase tracking-widest">No upcoming appointments</p>
                </div>
              )}
            </div>
            {/* Available Services (Fast Track) */}
            <div className="nm-card rounded-[2rem] p-6 space-y-4 shadow-[4px_4px_10px_rgba(163,177,198,0.3),-4px_-4px_10px_rgba(255,255,255,0.7)]">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--nm-text)] border-b-2 border-[rgba(163,177,198,0.2)] pb-3 flex items-center gap-2">
                <Zap className="h-4 w-4 text-[var(--nm-accent)]" /> Quick Services
              </h3>
              <div className="space-y-3">
                {(showAllServices ? services : services.slice(0, 3)).map((s, idx) => (
                  <div key={idx} className="flex items-center justify-between nm-inset px-4 py-3.5 rounded-2xl hover:bg-[rgba(163,177,198,0.1)] hover:shadow-[inset_2px_2px_4px_rgba(163,177,198,0.4),inset_-2px_-2px_4px_rgba(255,255,255,0.8)] transition-all cursor-pointer group" onClick={() => setBookingForm(prev => ({...prev, service: s._id}))}>
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-[var(--nm-bg)] flex items-center justify-center text-[var(--nm-accent)] shadow-[2px_2px_4px_rgba(163,177,198,0.4),-2px_-2px_4px_rgba(255,255,255,0.8)] group-hover:scale-110 transition-transform">
                        <Activity className="h-3.5 w-3.5" />
                      </div>
                      <p className="font-bold text-[13px] text-[var(--nm-text)] truncate max-w-[120px]">{s.name}</p>
                    </div>
                    <span className="text-[9px] font-black uppercase tracking-widest text-[var(--nm-text-muted)] bg-[rgba(255,255,255,0.4)] px-2 py-1 rounded-full">{s.estimatedDurationMins}m</span>
                  </div>
                ))}
                {services.length > 3 && (
                  <p 
                    className="text-center text-[10px] font-black uppercase tracking-widest text-[var(--nm-text-muted)] pt-3 cursor-pointer hover:text-[var(--nm-accent)] transition-colors"
                    onClick={() => setShowAllServices(!showAllServices)}
                  >
                    {showAllServices ? "Show Less ↑" : "View All Services →"}
                  </p>
                )}
              </div>
            </div>

          </div>
        </div>
      </section>
    );
  }

  // --- JOINED STATE ---
  const aiMetrics = queueStatusData?.aiMetrics || {};
  const currentServingToken = queueStatusData?.nowServing?.tokenNo || queueStatusData?.tokens?.find(t => t.status === 'serving' || t.status === 'called')?.tokenNo || "—";
  const patientsAhead = aiMetrics.patientsAhead ?? (myToken.queuePosition ? myToken.queuePosition - 1 : 0);
  const estimatedWait = Math.max(0, myToken.estimatedWaitMins || aiMetrics.estimatedWait || (patientsAhead * 15) || 0);
  
  // Progress bar logic (0 to 100%)
  const maxWait = 10;
  const progressPercent = Math.max(10, Math.min(100, 100 - (patientsAhead / maxWait) * 100));

  return (
    <section className="nm-fade-in max-w-6xl mx-auto flex flex-col">
      {/* Top Bar for Joined State */}
      <div className="flex justify-end items-center mb-6 shrink-0 gap-4 w-full">
        
        {/* Global Search Bar */}
        <div className="flex-1 relative z-40">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-[var(--nm-text-muted)]" />
          </div>
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search nearby hospitals or clinics..." 
            className="w-full nm-inset pl-12 pr-4 py-3.5 rounded-full text-sm font-semibold text-[var(--nm-text)] placeholder-[var(--nm-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--nm-accent)]"
          />
          <button className="absolute inset-y-2 right-2 bg-[var(--nm-accent)] text-white px-4 rounded-full text-xs font-black uppercase tracking-widest hover:bg-[var(--nm-accent-dark)] transition-colors shadow-md">
            Find
          </button>
          
          {searchQuery && (
            <div className="absolute top-full mt-2 w-full nm-card p-2 max-h-60 overflow-y-auto z-50 rounded-2xl shadow-2xl border border-[rgba(255,255,255,0.2)]">
              {filteredBranches.length > 0 ? filteredBranches.map(b => (
                <div key={b._id} onClick={() => handleSearchSelect(b._id)} className="p-3 hover:bg-[rgba(163,177,198,0.1)] rounded-xl cursor-pointer transition-colors border-b border-[rgba(163,177,198,0.1)] last:border-0">
                  <p className="font-bold text-sm text-[var(--nm-text)]">{b.name}</p>
                  {b.address && <p className="text-xs text-[var(--nm-text-muted)] truncate">{b.address}</p>}
                </div>
              )) : (
                <p className="p-4 text-center text-sm font-semibold text-[var(--nm-text-muted)]">No hospitals found</p>
              )}
            </div>
          )}
        </div>


      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN: TOKEN CARD & ACTIONS */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div id="digital-token-card" className="flex flex-col nm-card relative overflow-hidden border-4 border-[var(--nm-accent)] shadow-[0_0_40px_rgba(var(--nm-accent-rgb),0.3)] rounded-[2.5rem] p-8 md:p-12 bg-gradient-to-br from-[var(--nm-bg)] to-[rgba(163,177,198,0.1)]">
            <div className="absolute top-0 left-0 w-full h-4 bg-[var(--nm-accent)] opacity-80" />
          
          <div className="text-center mb-8 pt-2 flex-grow flex flex-col justify-center">
            <p className="text-sm font-black uppercase tracking-[0.3em] text-[var(--nm-text-muted)] mb-2">🎫 YOUR TOKEN</p>
            <h2 className="text-7xl md:text-[110px] font-black text-[var(--nm-text)] tracking-tighter drop-shadow-lg leading-none py-2">{myToken.tokenNo}</h2>
            <div>
              <div className="mt-4 inline-block px-6 py-2 rounded-full font-black uppercase text-xs tracking-widest nm-inset text-[var(--nm-accent-dark)] shadow-sm">
                Status: <span className={myToken.status === 'serving' ? 'text-[var(--nm-success)]' : ''}>{myToken.status}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 mb-8">
            <div className="nm-inset p-6 rounded-3xl text-center flex flex-col justify-center bg-[rgba(255,255,255,0.4)]">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--nm-text-muted)] mb-1">Current Serving</p>
              <p className="text-4xl font-black text-[var(--nm-text)]">{currentServingToken}</p>
            </div>
            <div className="nm-inset p-6 rounded-3xl text-center flex flex-col justify-center bg-[rgba(255,255,255,0.4)]">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--nm-text-muted)] mb-1">Patients Ahead</p>
              <p className="text-4xl font-black text-[var(--nm-text)]">{patientsAhead}</p>
            </div>
          </div>

          <div className="mt-auto">
            <div className="flex justify-between items-end mb-3 px-2">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--nm-text-muted)]">Queue Progress</p>
              <p className="text-base font-black text-[var(--nm-accent-dark)]">Est. Wait: {estimatedWait} min (AI)</p>
            </div>
            <div className="w-full h-5 nm-inset rounded-full overflow-hidden p-1 bg-[rgba(163,177,198,0.2)]">
              <div 
                className="h-full rounded-full bg-[var(--nm-accent)] transition-all duration-1000 ease-in-out shadow-[inset_0_2px_4px_rgba(255,255,255,0.3)]"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
          </div>
          
          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-4 print:hidden shrink-0 mt-2">
            <button onClick={downloadTicket} className="nm-btn-primary py-4 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-transform">
              <Download className="h-4 w-4" /> Download Ticket
            </button>
            <button onClick={shareTicket} className="nm-btn-secondary py-4 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-transform">
              <Share2 className="h-4 w-4 text-[var(--nm-accent)]" /> Share Status
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: DETAILS & AI */}
        <div className="flex flex-col gap-6">
          
          {/* APPOINTMENT DETAILS */}
          <div className="nm-card space-y-4 rounded-[2.5rem] p-6 flex-1 flex flex-col justify-center">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-[var(--nm-text)] border-b-2 border-[rgba(163,177,198,0.2)] pb-3 mb-4 flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[var(--nm-accent)]" /> Appointment Details
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex flex-col nm-inset p-3 rounded-2xl">
                <span className="text-[9px] font-black uppercase tracking-widest text-[var(--nm-text-muted)] mb-1">Branch</span>
                <span className="font-black text-[var(--nm-text)] truncate" title={myToken.branch?.name}>{myToken.branch?.name || "Main Branch"}</span>
              </div>
              <div className="flex flex-col nm-inset p-3 rounded-2xl">
                <span className="text-[9px] font-black uppercase tracking-widest text-[var(--nm-text-muted)] mb-1">Service</span>
                <span className="font-black text-[var(--nm-text)] truncate" title={myToken.service?.name}>{myToken.service?.name || "General"}</span>
              </div>
              <div className="flex flex-col nm-inset p-3 rounded-2xl">
                <span className="text-[9px] font-black uppercase tracking-widest text-[var(--nm-text-muted)] mb-1">Date & Time</span>
                <span className="font-black text-[var(--nm-text)] whitespace-nowrap overflow-hidden text-ellipsis">
                  {new Date(myToken.createdAt || Date.now()).toLocaleDateString("en-IN", { month: 'short', day: 'numeric' })} at {new Date(myToken.createdAt || Date.now()).toLocaleTimeString("en-IN", { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <a 
                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent((myToken.branch?.name || '') + ' ' + (myToken.branch?.address || myToken.branch?.city || ''))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full nm-btn-secondary p-3 rounded-2xl flex items-center justify-center gap-2 text-[10px] sm:text-xs font-black uppercase tracking-widest text-[var(--nm-accent)] hover:text-[var(--nm-text)] transition-colors h-full"
              >
                <MapPin className="h-4 w-4 shrink-0" /> <span className="truncate">Directions</span>
              </a>
            </div>
          </div>

          {/* AI INSIGHTS */}
          <div className="nm-card space-y-4 rounded-[2.5rem] p-6 flex-1 flex flex-col justify-center">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-[var(--nm-text)] border-b-2 border-[rgba(163,177,198,0.2)] pb-3 mb-4 flex items-center gap-2">
              <Activity className="h-4 w-4 text-[var(--nm-accent)]" /> AI Insights
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-full">
              <div className="nm-inset p-4 rounded-2xl flex flex-col justify-center items-center text-center">
                <span className="text-[9px] font-black uppercase tracking-widest text-[var(--nm-text-muted)] block mb-2">Recommended Arrival</span>
                <span className="text-lg font-black text-[var(--nm-text)] leading-tight">Arrive in<br/><span className="text-2xl text-[var(--nm-accent-dark)]">{Math.max(0, estimatedWait - 10)}</span> mins</span>
              </div>
              <div className="nm-inset p-4 rounded-2xl flex flex-col justify-center items-center text-center">
                <span className="text-[9px] font-black uppercase tracking-widest text-[var(--nm-text-muted)] block mb-2">Queue Speed</span>
                <span className="text-lg font-black text-[var(--nm-text)] leading-tight">{aiMetrics.trend === 'faster' ? 'Faster ⚡' : aiMetrics.trend === 'slower' ? 'Slower 🐢' : 'Normal 👍'}</span>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <button 
              onClick={() => setShowBookingForm(true)}
              className="w-full nm-btn-primary h-14 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2"
            >
              <Calendar className="h-5 w-5" />
              Book Advance Appointment
            </button>
          </div>

        </div>
      </div>
    </section>
  );
};

const Dashboard = () => {
  const { role } = useAuth();
  if (role === 'admin' || role === 'staff') return <AdminDashboard />;
  return <UserDashboard />;
};

export default Dashboard;
