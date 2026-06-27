import React, { useEffect, useState, useMemo } from "react";
import { Activity, Clock, Users, Zap, CheckCircle2, Navigation } from "lucide-react";
import api from "../services/api";

const LiveQueueTracker = ({ appointment }) => {
  const [queueStatus, setQueueStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const branchId = appointment?.branch?._id || appointment?.branch;
  const serviceId = appointment?.service?._id || appointment?.service;
  const myTokenObj = typeof appointment?.token === "object" ? appointment.token : null;
  const myTokenId = myTokenObj?._id;
  const myTokenNo = myTokenObj?.tokenNo || appointment?.token;

  useEffect(() => {
    let interval;
    const fetchStatus = async () => {
      if (!branchId || !serviceId) return;
      try {
        const res = await api.get("/tokens/queue-status", {
          params: { branch: branchId, service: serviceId },
        });
        setQueueStatus(res.data.data);
      } catch (err) {
        console.error("Failed to fetch live queue status", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStatus();
    interval = setInterval(fetchStatus, 15000); // refresh every 15s
    return () => clearInterval(interval);
  }, [branchId, serviceId]);

  const metrics = useMemo(() => {
    if (!queueStatus) return null;
    const tokens = queueStatus.tokens || [];
    const nowServing = queueStatus.nowServing;
    
    // Find my position in the active queue
    const myIndex = tokens.findIndex((t) => t._id === myTokenId);
    
    const aiMetrics = queueStatus.aiMetrics;
    
    let patientsAhead = "—";
    let progress = 0;
    let isActive = false;
    let isCheckedIn = myTokenObj?.isCheckedIn;
    let estimatedWait = myTokenObj?.estimatedWaitMins || "—";
    const previousWait = myTokenObj?.estimatedWaitMins;

    if (myIndex !== -1) {
      isActive = true;
      isCheckedIn = true; // Confirmed by the backend returning it in the live active queue
      patientsAhead = myIndex;
      progress = Math.max(5, 100 - (patientsAhead / Math.max(10, tokens.length)) * 100);
      if (patientsAhead === 0) progress = 95;
      if (tokens[myIndex].status === "serving") progress = 100;
      
      if (aiMetrics) {
        estimatedWait = patientsAhead * aiMetrics.avgTimeMins;
      }
    } else {
      if (myTokenObj?.status === "served" || appointment?.status === "visited") {
        progress = 100;
        patientsAhead = 0;
      }
    }

    return {
      currentServingNo: queueStatus.nowServing?.tokenNo || "—",
      nextUpNo: queueStatus.nextUp?.tokenNo || "—",
      totalWaiting: queueStatus.waiting || 0,
      patientsAhead,
      progress: Math.min(100, Math.round(progress)),
      isActive,
      estimatedWait,
      previousWait,
      isCheckedIn,
      aiTrend: aiMetrics?.trend || "normal",
      aiReason: aiMetrics?.reason,
      avgTimeMins: aiMetrics?.avgTimeMins || 0,
    };
  }, [queueStatus, myTokenId, myTokenObj, appointment]);

  if (loading) {
    return (
      <div className="nm-card p-6 animate-pulse flex items-center justify-center min-h-[200px]">
        <div className="flex flex-col items-center gap-3">
          <Activity className="h-8 w-8 text-[var(--nm-accent)] animate-bounce" />
          <p className="text-sm font-medium text-[var(--nm-text-muted)]">Loading Live Tracker...</p>
        </div>
      </div>
    );
  }

  if (!metrics) return null;

  return (
    <div className="relative overflow-hidden rounded-3xl p-1 mb-8" style={{ background: "linear-gradient(135deg, var(--nm-accent) 0%, var(--nm-accent-dark) 100%)" }}>
      <div className="bg-[var(--nm-bg)] rounded-[22px] p-6 md:p-8 w-full relative z-10 nm-inset">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* Header Info */}
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <div className="h-10 w-10 rounded-full nm-circle-accent flex items-center justify-center">
                <Zap className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[var(--nm-text)]">Live Queue Status</h3>
                <p className="text-sm font-medium text-[var(--nm-text-muted)]">
                  {appointment?.branch?.name} • {appointment?.service?.name}
                </p>
              </div>
            </div>
          </div>

          {/* Token Callout */}
          <div className="flex items-center gap-6 bg-[var(--nm-bg)] nm-raised-sm px-6 py-4 rounded-2xl">
            <div className="text-center pr-6 border-r border-[var(--nm-shadow-dark)]/10">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--nm-text-muted)] mb-1">Current Serving</p>
              <p className="text-3xl font-black text-[var(--nm-text)]">#{metrics.currentServingNo}</p>
            </div>
            <div className="text-center pr-6 border-r border-[var(--nm-shadow-dark)]/10">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--nm-text-muted)] mb-1">Next</p>
              <p className="text-3xl font-black text-[var(--nm-text)]">#{metrics.nextUpNo}</p>
            </div>
            <div className="text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--nm-accent)] mb-1">Your Token</p>
              <p className="text-3xl font-black text-[var(--nm-accent)]">#{myTokenNo}</p>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
          <div className="nm-inset-sm p-4 rounded-2xl flex flex-col items-center justify-center text-center">
            <Users className="h-5 w-5 text-[var(--nm-text-muted)] mb-2" />
            <p className="text-2xl font-bold text-[var(--nm-text)]">{metrics.patientsAhead}</p>
            <p className="text-xs font-semibold text-[var(--nm-text-muted)] uppercase tracking-wide">Patients Ahead</p>
          </div>
          
          <div className="nm-inset-sm p-4 rounded-2xl flex flex-col items-center justify-center text-center">
            <Clock className="h-5 w-5 text-[var(--nm-text-muted)] mb-2" />
            <p className="text-2xl font-bold text-[var(--nm-text)]">{metrics.totalWaiting}</p>
            <p className="text-xs font-semibold text-[var(--nm-text-muted)] uppercase tracking-wide">Total Waiting</p>
          </div>

          <div className="nm-inset-sm p-4 rounded-2xl flex flex-col items-center justify-center text-center">
            <Activity className="h-5 w-5 text-[var(--nm-accent)] mb-2" />
            <p className="text-2xl font-bold text-[var(--nm-accent)]">{metrics.estimatedWait} <span className="text-sm font-semibold">min</span></p>
            <p className="text-xs font-semibold text-[var(--nm-text-muted)] uppercase tracking-wide">Est. Wait</p>
          </div>

          <div className="nm-inset-sm p-4 rounded-2xl flex flex-col items-center justify-center text-center">
            <CheckCircle2 className="h-5 w-5 text-[var(--nm-success)] mb-2" />
            <p className="text-2xl font-bold text-[var(--nm-text)] capitalize">{myTokenObj?.status || appointment?.status}</p>
            <p className="text-xs font-semibold text-[var(--nm-text-muted)] uppercase tracking-wide">Status</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-8">
          <div className="flex justify-between items-end mb-2">
            <p className="text-sm font-bold text-[var(--nm-text)]">Queue Progress</p>
            <p className="text-sm font-bold text-[var(--nm-accent)]">{metrics.progress}%</p>
          </div>
          <div className="h-4 w-full bg-[var(--nm-bg)] nm-inset-sm rounded-full overflow-hidden p-0.5">
            <div 
              className="h-full rounded-full transition-all duration-1000 ease-out relative overflow-hidden"
              style={{ 
                width: `${metrics.progress}%`,
                background: "linear-gradient(90deg, var(--nm-accent) 0%, var(--nm-accent-glow) 100%)"
              }}
            >
              <div className="absolute inset-0 bg-white/20 animate-[pulse_2s_ease-in-out_infinite]" />
            </div>
          </div>
          
          {!metrics.isCheckedIn && myTokenObj?.status !== "served" && appointment?.status !== "visited" && (
            <div className="mt-4 flex items-center justify-center p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
              <p className="text-sm font-semibold text-yellow-600 dark:text-yellow-400">
                You haven't checked in yet. Please arrive at the branch and check in to secure your place in the active queue.
              </p>
            </div>
          )}

          {metrics.isActive && (
            <div className={`mt-6 p-5 rounded-2xl border ${metrics.aiTrend !== 'normal' ? (metrics.aiTrend === 'slower' ? 'bg-red-500/10 border-red-500/20' : 'bg-green-500/10 border-green-500/20') : 'nm-inset-sm border-transparent'}`}>
              <div className="flex items-center gap-2 mb-3">
                <Activity className={`h-5 w-5 ${metrics.aiTrend !== 'normal' ? (metrics.aiTrend === 'slower' ? 'text-[var(--nm-danger)]' : 'text-[var(--nm-success)]') : 'text-[var(--nm-accent)]'}`} />
                <h4 className={`text-base font-bold ${metrics.aiTrend !== 'normal' ? (metrics.aiTrend === 'slower' ? 'text-[var(--nm-danger)]' : 'text-[var(--nm-success)]') : 'text-[var(--nm-accent)]'}`}>
                  AI Waiting Time Prediction
                </h4>
              </div>
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-[var(--nm-text-muted)]">Average consultation time:</span>
                  <span className="font-bold text-[var(--nm-text)]">{metrics.avgTimeMins} min / patient</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-[var(--nm-text-muted)]">Patients ahead:</span>
                  <span className="font-bold text-[var(--nm-text)]">{metrics.patientsAhead}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-[var(--nm-shadow-dark)]/10">
                  <span className="font-bold text-[var(--nm-text)]">Estimated wait:</span>
                  <span className={`text-lg font-black ${metrics.aiTrend !== 'normal' ? (metrics.aiTrend === 'slower' ? 'text-[var(--nm-danger)]' : 'text-[var(--nm-success)]') : 'text-[var(--nm-accent)]'}`}>
                    {metrics.estimatedWait} min
                  </span>
                </div>
              </div>

              {metrics.aiTrend !== 'normal' && metrics.previousWait !== metrics.estimatedWait && (
                <div className="mt-4 pt-4 border-t border-[var(--nm-shadow-dark)]/10">
                  <div className="flex justify-between items-center text-sm mb-1">
                    <span className="font-semibold text-[var(--nm-text-muted)]">Previous Estimate:</span>
                    <span className="font-bold text-[var(--nm-text-muted)] line-through">{metrics.previousWait} min</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-semibold text-[var(--nm-text-muted)]">Updated Estimate:</span>
                    <span className={`font-bold ${metrics.aiTrend === 'slower' ? 'text-[var(--nm-danger)]' : 'text-[var(--nm-success)]'}`}>{metrics.estimatedWait} min</span>
                  </div>
                  <p className="text-xs font-medium mt-3 text-[var(--nm-text)] bg-white/40 p-2 rounded-lg">
                    <span className="font-bold text-[var(--nm-text-muted)] uppercase tracking-wide mr-1">Reason:</span> 
                    {metrics.aiReason}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LiveQueueTracker;
