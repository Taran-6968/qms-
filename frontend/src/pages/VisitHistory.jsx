import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  MessageSquare,
  RefreshCw,
  Star,
  ThumbsUp,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import useSearchFilter from "../hooks/useSearchFilter";
import SearchFilterBar from "../components/SearchFilterBar";
import StatCard from "../components/StatCard";
import EmptyState from "../components/EmptyState";

const cardClass = "nm-card";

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

// ─── FIX: Helper that resolves the token number from a visit record.
// The QueueToken model stores the field as `tokenNo`, NOT `tokenNumber`.
// The previous code used `v.token?.tokenNumber` which always returned
// undefined, so the Token # column showed "—" for every row.
// We check multiple field names for resilience against schema variations.
const resolveTokenNo = (v) =>
  v.token?.tokenNo ??
  v.token?.tokenNumber ??
  v.tokenNo ??
  v.tokenNumber ??
  null;

const VisitHistory = () => {
  const { role } = useAuth();
  const [visits, setVisits] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [selectedVisitForFeedback, setSelectedVisitForFeedback] = useState(null);
  const [feedbackRating, setFeedbackRating] = useState(0);

  const [feedbackComment, setFeedbackComment] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const filterConfig = useMemo(
    () => [
      { key: "feedbackGiven", label: "Feedback", type: "bool", options: ["true", "false"], optionLabels: ["Yes", "No"] },
      {
        key: "branchId",
        label: "Branch",
        type: "select",
        options: branches.map((b) => b._id),
        optionLabels: branches.map((b) => b.name),
      },
    ],
    [branches]
  );

  const {
    searchQuery,
    setSearchQuery,
    activeFilters,
    setFilter,
    clearFilters,
    filteredData,
    resultCount,
    hasActiveFilters,
  } = useSearchFilter(visits, {
    // ─── FIX: Updated search key from "token.tokenNumber" to "token.tokenNo"
    // to match the actual QueueToken schema field name.
    searchKeys: [
      "user.name",
      "branch.name",
      "service.name",
      "token.tokenNo",
    ],
    filters: filterConfig,
  });

  const fetchAll = async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);

      const [vRes, bRes] = await Promise.all([
        api.get("/visit-history"),
        api.get("/branches"),
      ]);

      // ─── FIX: Guard against different API response shapes.
      // Some controllers return { visits: [...] }, others return the array
      // directly. Handle both.
      const rawVisits =
        vRes?.data?.data ??
        vRes?.data?.visits ??
        vRes?.data?.visitHistory ??
        (Array.isArray(vRes?.data) ? vRes.data : []);

      setVisits(
        rawVisits.map((v) => ({
          ...v,
          // Inject a branchId shortcut for the filter hook
          branchId: v.branch?._id ?? v.branchId,
        }))
      );

      setBranches(
        bRes?.data?.branches ??
        bRes?.data ??
        []
      );
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to fetch visit history."
      );
      setVisits([]);
      setBranches([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const submitFeedback = async () => {
    if (!selectedVisitForFeedback) return;
    if (feedbackRating === 0) {
      toast.error("Please select a star rating.");
      return;
    }
    try {
      setSubmittingFeedback(true);
      await api.patch(`/visit-history/${selectedVisitForFeedback._id}/feedback`, { 
        rating: feedbackRating,
        comment: feedbackComment
      });
      toast.success("Thank you for your feedback");
      setVisits((prev) =>
        prev.map((v) => (v._id === selectedVisitForFeedback._id ? { ...v, feedbackGiven: true, rating: feedbackRating, comment: feedbackComment } : v))
      );
      setSelectedVisitForFeedback(null);
      setFeedbackRating(0);
      setFeedbackComment("");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update feedback.");
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const stats = useMemo(
    () => ({
      total: visits.length,
      withFeedback: visits.filter((v) => v.feedbackGiven).length,
      pendingFeedback: visits.filter((v) => !v.feedbackGiven).length,
      branches: new Set(visits.map((v) => v.branch?._id).filter(Boolean)).size,
    }),
    [visits]
  );

  return (
    <section className="space-y-6">
      <div className={cardClass}>
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">
              Queue Management
            </p>
            <h1 className="mt-2 text-[32px] font-medium leading-none text-[var(--nm-text)]">
              {role === "admin" || role === "staff" ? "Visit History" : "My Visit History"}
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-[var(--nm-text-muted)]">
              {role === "admin" || role === "staff"
                ? "View completed service visits, customer feedback status, and service delivery records."
                : "Review your past visits and service interactions."}
            </p>
          </div>
          <button
            onClick={() => fetchAll(true)}
            className="nm-btn-secondary !h-12 !px-6 !rounded-full w-full sm:w-auto flex items-center justify-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Visits"
            value={stats.total}
            subtitle="All recorded visits"
            icon={Activity}
          />
          <StatCard
            title="Feedback Given"
            value={stats.withFeedback}
            subtitle="Customers who responded"
            icon={ThumbsUp}
          />
          <StatCard
            title="Pending Feedback"
            value={stats.pendingFeedback}
            subtitle="Awaiting response"
            icon={MessageSquare}
          />
          <StatCard
            title="Branches"
            value={stats.branches}
            subtitle="Branches with visits"
            icon={CheckCircle2}
          />
        </div>
      </div>

      <div className={cardClass}>
        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          placeholder="Search by customer, branch, service, token..."
          filters={filterConfig}
          activeFilters={activeFilters}
          onFilterChange={setFilter}
          onClear={clearFilters}
          hasActiveFilters={hasActiveFilters}
          resultCount={resultCount}
        />

        <div className="mt-5 hidden md:block nm-table-wrap">
          <div className="overflow-x-auto">
            <table className="w-full nm-table">
              <thead>
                <tr>
                  {[
                    "Customer",
                    "Branch / Service",
                    "Token #",
                    "Visited At",
                    "Feedback",
                    ...(role !== "admin" ? ["Action"] : []),
                  ].map((h) => (
                    <th
                      key={h}
                      className={h === "Action" ? "text-right" : "text-left"}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={role === "admin" ? 5 : 6}
                      className="px-5 py-12 text-center text-sm text-[var(--nm-text-muted)]"
                    >
                      Loading visit history...
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td
                      colSpan={role === "admin" ? 5 : 6}
                      className="px-5 py-12 text-center text-sm text-[var(--nm-text-muted)]"
                    >
                      No visit records found.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((v) => (
                    <tr key={v._id} className="align-middle">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[var(--nm-text)]">
                          {v.user?.name || "Guest"}
                        </p>
                        <p className="text-xs text-[var(--nm-text-muted)]">
                          {v.user?.phone || "—"}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-[var(--nm-text)]">
                          {v.branch?.name || "—"}
                        </p>
                        <p className="text-xs text-[var(--nm-text-muted)]">
                          {v.service?.name || "—"}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-lg font-semibold text-[var(--nm-text)]">
                          {resolveTokenNo(v) ?? "—"}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-[var(--nm-text-muted)]">
                          {fmt(
                            v.visitedAt ||
                            v.serviceEndTime ||
                            v.serviceStartTime ||
                            v.createdAt ||
                            v.arrivedAt
                          )}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        {v.feedbackGiven ? (
                          <span className="nm-badge nm-badge-success">
                            <ThumbsUp className="h-3 w-3" /> Given
                          </span>
                        ) : (
                          <span className="nm-badge nm-badge-muted">
                            Pending
                          </span>
                        )}
                      </td>
                      {role !== "admin" && (
                        <td className="px-5 py-4">
                          <div className="flex justify-end">
                            {!v.feedbackGiven && (
                              <button
                                onClick={() => {
                                  setSelectedVisitForFeedback(v);
                                  setFeedbackRating(0);
                                  setFeedbackComment("");
                                }}
                                className="nm-btn-secondary h-9 px-3 text-xs"
                              >
                                <Star className="h-3.5 w-3.5" />
                                Mark Feedback
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-5 space-y-4 md:hidden">
          {loading ? (
            <EmptyState text="Loading visits..." />
          ) : filteredData.length === 0 ? (
            <EmptyState text="No visit records found." />
          ) : (
            filteredData.map((v) => (
              <div key={v._id} className="nm-raised-sm p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[var(--nm-text)]">
                      {v.user?.name || "Guest"}
                    </p>
                    <p className="text-xs text-[var(--nm-text-muted)]">
                      {v.branch?.name || "—"} · {v.service?.name || "—"}
                    </p>
                  </div>
                  <p className="text-xl font-semibold text-[var(--nm-text)]">
                    {resolveTokenNo(v) ?? "—"}
                  </p>
                </div>
                <p className="text-xs text-[var(--nm-text-muted)]">
                  {fmt(
                    v.visitedAt ||
                    v.serviceEndTime ||
                    v.serviceStartTime ||
                    v.createdAt ||
                    v.arrivedAt
                  )}
                </p>
                <div className="flex items-center justify-between pt-1">
                  {v.feedbackGiven ? (
                    <span className="nm-badge nm-badge-success">
                      <ThumbsUp className="h-3 w-3" /> Given
                    </span>
                  ) : role !== "admin" ? (
                    <button
                      onClick={() => {
                        setSelectedVisitForFeedback(v);
                        setFeedbackRating(0);
                        setFeedbackComment("");
                      }}
                      className="nm-btn-secondary h-9 text-xs"
                    >
                      <Star className="h-3.5 w-3.5" /> Mark Feedback
                    </button>
                  ) : (
                    <span className="nm-badge nm-badge-muted">
                      Pending
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Feedback Modal */}
      {selectedVisitForFeedback && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="nm-card w-full max-w-md p-8 rounded-[2.5rem] space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-black text-[var(--nm-text)]">Rate Your Visit</h2>
              <p className="text-sm font-semibold text-[var(--nm-text-muted)] mt-2">
                {selectedVisitForFeedback.service?.name} at {selectedVisitForFeedback.branch?.name}
              </p>
            </div>
            
            <div className="flex justify-center gap-2 my-6">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setFeedbackRating(star)}
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                    feedbackRating >= star && feedbackRating > 0
                      ? 'nm-inset text-[var(--nm-accent)] scale-110' 
                      : 'nm-convex text-[var(--nm-text-muted)] hover:text-[var(--nm-accent)]'
                  }`}
                >
                  <Star className={`w-6 h-6 ${feedbackRating >= star && feedbackRating > 0 ? 'fill-current' : ''}`} />
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <label className="block text-[10px] font-black uppercase tracking-widest text-[var(--nm-text-muted)] pl-1">
                Any comments? (Optional)
              </label>
              <textarea
                value={feedbackComment}
                onChange={(e) => setFeedbackComment(e.target.value)}
                placeholder="Tell us about your experience..."
                rows="3"
                className="w-full nm-inset p-4 rounded-2xl text-sm font-bold text-[var(--nm-text)] focus:outline-none focus:ring-2 focus:ring-[var(--nm-accent)] resize-none"
              ></textarea>
            </div>

            <div className="flex gap-4 pt-4 border-t border-[rgba(163,177,198,0.2)]">
              <button 
                onClick={() => setSelectedVisitForFeedback(null)}
                className="flex-1 py-3 nm-btn-secondary text-[10px] font-black uppercase tracking-widest text-[var(--nm-text-muted)] hover:text-[var(--nm-text)] rounded-xl"
                disabled={submittingFeedback}
              >
                Cancel
              </button>
              <button 
                onClick={submitFeedback}
                disabled={submittingFeedback}
                className="flex-1 py-3 nm-btn-primary text-[10px] font-black uppercase tracking-widest rounded-xl"
              >
                {submittingFeedback ? 'Submitting...' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default VisitHistory;