import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { ListTodo, CheckCircle2, Clock, Calendar, Hospital, User, Stethoscope } from 'lucide-react';
import { toast } from 'react-hot-toast';

const VisitHistoryPage = () => {
  const { role } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await api.get('/visit-history'); 
        const data = res.data?.visitHistory || res.data?.data || res.data || [];
        setHistory(Array.isArray(data) ? data : []);
      } catch (err) {
        toast.error('Failed to load visit history');
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [role]);

  if (loading) {
    return <div className="min-h-[60vh] flex items-center justify-center nm-pulse text-lg font-bold text-[var(--nm-text-muted)]">Loading Visit History...</div>;
  }

  return (
    <section className="space-y-8 nm-fade-in max-w-6xl mx-auto pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-end mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-accent-dark)]">Records</p>
          <h1 className="mt-2 text-[32px] font-black leading-none text-[var(--nm-text)]">🗂️ Visit History</h1>
        </div>
      </div>

      {history.length === 0 ? (
        <div className="nm-card text-center py-20">
          <ListTodo className="h-16 w-16 mx-auto text-[var(--nm-text-muted)] mb-4" />
          <h3 className="text-xl font-black text-[var(--nm-text)]">No visits found</h3>
          <p className="text-sm font-bold text-[var(--nm-text-muted)] mt-2">You don't have any completed visits yet.</p>
        </div>
      ) : (
        <div className="nm-card overflow-hidden p-0 rounded-[2rem]">
          <div className="overflow-x-auto p-4">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[rgba(163,177,198,0.2)]">
                  <th className="px-4 py-4 text-xs font-black uppercase tracking-wider text-[var(--nm-text-muted)]">Date</th>
                  {role === 'admin' && <th className="px-4 py-4 text-xs font-black uppercase tracking-wider text-[var(--nm-text-muted)]">Patient</th>}
                  <th className="px-4 py-4 text-xs font-black uppercase tracking-wider text-[var(--nm-text-muted)]">Department</th>
                  <th className="px-4 py-4 text-xs font-black uppercase tracking-wider text-[var(--nm-text-muted)]">Wait Time</th>
                  <th className="px-4 py-4 text-xs font-black uppercase tracking-wider text-[var(--nm-text-muted)]">Service Time</th>
                  <th className="px-4 py-4 text-xs font-black uppercase tracking-wider text-[var(--nm-text-muted)] text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(163,177,198,0.1)]">
                {history.map((h, i) => (
                  <tr key={h._id || i} className="hover:bg-[rgba(163,177,198,0.05)] transition-colors">
                    <td className="px-4 py-5">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 nm-inset rounded-full flex items-center justify-center text-[var(--nm-accent)]">
                          <Calendar className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-black text-[var(--nm-text)]">{new Date(h.arrivedAt || h.createdAt).toLocaleDateString("en-IN", { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                          <p className="text-[10px] font-bold uppercase text-[var(--nm-text-muted)]">{new Date(h.arrivedAt || h.createdAt).toLocaleTimeString("en-IN", { hour: '2-digit', minute: '2-digit' })}</p>
                        </div>
                      </div>
                    </td>
                    {role === 'admin' && (
                      <td className="px-4 py-5 font-bold text-[var(--nm-text)]">
                        {h.user?.name || "Walk-in Patient"}
                      </td>
                    )}
                    <td className="px-4 py-5">
                      <p className="font-bold text-[var(--nm-text)]">{h.service?.name || "Consultation"}</p>
                      <p className="text-[10px] font-bold text-[var(--nm-text-muted)]">{h.branch?.name || "General Hospital"}</p>
                    </td>
                    <td className="px-4 py-5 font-bold text-[var(--nm-text-muted)]">
                      {h.totalWaitMins || 0} mins
                    </td>
                    <td className="px-4 py-5 font-bold text-[var(--nm-text-muted)]">
                      {h.totalServiceMins || 0} mins
                    </td>
                    <td className="px-4 py-5 text-right">
                      <span className="inline-flex items-center gap-1 px-3 py-1 bg-[var(--nm-success)] text-white rounded-full text-[10px] font-black tracking-widest uppercase shadow-sm">
                        <CheckCircle2 className="h-3 w-3" /> Completed
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};

export default VisitHistoryPage;
