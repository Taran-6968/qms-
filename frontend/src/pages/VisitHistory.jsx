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

  const handleFeedback = async (id) => {
    try {
      setBusyId(id);
      await api.patch(`/visit-history/${id}/feedback`, { feedbackGiven: true });
      toast.success("Feedback recorded.");
      setVisits((prev) =>
        prev.map((v) => (v._id === id ? { ...v, feedbackGiven: true } : v))
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update feedback.");
    } finally {
      setBusyId("");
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
              {role === "admin" ? "Visit History" : "My Visit History"}
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-[var(--nm-text-muted)]">
              {role === "admin"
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
                    "Action",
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
                      colSpan={6}
                      className="px-5 py-12 text-center text-sm text-[var(--nm-text-muted)]"
                    >
                      Loading visit history...
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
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
                      <td className="px-5 py-4">
                        <div className="flex justify-end">
                          {!v.feedbackGiven && (
                            <button
                              onClick={() => handleFeedback(v._id)}
                              disabled={busyId === v._id}
                              className="nm-btn-secondary h-9 px-3 text-xs"
                            >
                              <Star className="h-3.5 w-3.5" />
                              {busyId === v._id ? "Saving..." : "Mark Feedback"}
                            </button>
                          )}
                        </div>
                      </td>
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
                  ) : (
                    <button
                      onClick={() => handleFeedback(v._id)}
                      disabled={busyId === v._id}
                      className="nm-btn-secondary h-9 text-xs"
                    >
                      <Star className="h-3.5 w-3.5" /> Mark Feedback
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
};

export default VisitHistory;