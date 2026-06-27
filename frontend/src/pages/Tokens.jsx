import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRightLeft,
  CheckCircle2,
  Clock3,
  ListTodo,
  Plus,
  RefreshCw,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import useInput from "../hooks/useInput";
import useSearchFilter from "../hooks/useSearchFilter";
import Modal from "../components/Modal";
import SearchFilterBar from "../components/SearchFilterBar";
import { SelectField } from "../components/FormFields";
import StatCard from "../components/StatCard";
import EmptyState from "../components/EmptyState";

const cardClass = "nm-card";
const TOKEN_STATUSES = [
  "waiting",
  "called",
  "serving",
  "served",
  "cancelled",
  "paused",
  "no_show",
];

const fmt = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const Tokens = () => {
  const { role } = useAuth();
  const [tokens, setTokens] = useState([]);
  const [branches, setBranches] = useState([]);
  const [services, setServices] = useState([]);
  const [queueStatus, setQueueStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferToken, setTransferToken] = useState(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");

  const branch = useInput("");
  const service = useInput("");
  const transferService = useInput("");

  const filterConfig = useMemo(
    () => [
      { key: "status", label: "Status", options: TOKEN_STATUSES },
      {
        key: "branch._id",
        label: "Branch",
        options: branches.map((b) => b._id),
        optionLabels: branches.map((b) => b.name),
      },
      {
        key: "service._id",
        label: "Service",
        options: services.map((s) => s._id),
        optionLabels: services.map((s) => s.name),
      },
    ],
    [branches, services],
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
  } = useSearchFilter(tokens, {
    searchKeys: [
      "tokenNo",
      "user.name",
      "branch.name",
      "service.name",
      "status",
    ],
    filters: filterConfig,
  });

  const resetIssueForm = () => {
    branch.setValue("");
    service.setValue("");
  };

  const fetchAll = async (silent = false) => {
    try {
      silent ? setRefreshing(true) : setLoading(true);

      const [tRes, bRes, sRes] = await Promise.all([
        api.get("/tokens"),
        api.get("/branches"),
        api.get("/services"),
      ]);

      setTokens(Array.isArray(tRes?.data?.tokens) ? tRes.data.tokens : []);
      setBranches(
        Array.isArray(bRes?.data?.branches ?? bRes?.data)
          ? (bRes?.data?.branches ?? bRes?.data)
          : [],
      );
      setServices(
        Array.isArray(sRes?.data?.services ?? sRes?.data)
          ? (sRes?.data?.services ?? sRes?.data)
          : [],
      );

      try {
        const qRes = await api.get("/tokens/queue-status", {
          params: {
            branch: branch.value || undefined,
            service: service.value || undefined,
          },
        });
        setQueueStatus(qRes?.data?.data || null);
      } catch {
        setQueueStatus(null);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to fetch tokens.");
      setTokens([]);
      setBranches([]);
      setServices([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const _handleIssueToken = async (e) => {
    e.preventDefault();
    if (!branch.value || !service.value)
      return toast.error("Branch and service are required.");
    try {
      setSaving(true);
      const res = await api.post("/tokens", {
        branch: branch.value,
        service: service.value,
      });
      toast.success(
        res?.data?.message ||
          `Token issued: ${res?.data?.token?.tokenNo || res?.data?.data?.tokenNo || ""}`,
      );
      resetIssueForm();
      fetchAll(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to issue token.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async (token, nextStatus) => {
    try {
      setBusyId(token._id);
      const res = await api.patch(`/tokens/${token._id}/status`, {
        status: nextStatus,
      });
      toast.success(res?.data?.message || "Token status updated.");
      fetchAll(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update token.");
    } finally {
      setBusyId("");
    }
  };

  const handleCancel = async (token) => {
    try {
      setBusyId(token._id);
      const res = await api.patch(`/tokens/${token._id}/cancel`);
      toast.success(res?.data?.message || "Token cancelled.");
      fetchAll(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to cancel token.");
    } finally {
      setBusyId("");
    }
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    if (!transferToken?._id || !transferService.value)
      return toast.error("Select a service to transfer to.");
    try {
      setSaving(true);
      const res = await api.post(`/tokens/${transferToken._id}/transfer`, {
        newService: transferService.value,
      });
      toast.success(res?.data?.message || "Token transferred.");
      setShowTransferModal(false);
      setTransferToken(null);
      transferService.setValue("");
      fetchAll(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to transfer token.");
    } finally {
      setSaving(false);
    }
  };

  const stats = useMemo(
    () => ({
      total: tokens.length,
      waiting: tokens.filter((t) => t.status === "waiting").length,
      serving: tokens.filter((t) => t.status === "serving").length,
      done: tokens.filter((t) => t.status === "done" || t.status === "served")
        .length,
    }),
    [tokens],
  );

  const statusBadge = (val) => {
    const base = "nm-badge";
    if (val === "waiting") return `${base} nm-badge-muted`;
    if (val === "serving") return `${base} nm-badge-accent`;
    if (val === "done" || val === "served") return `${base} nm-badge-success`;
    if (val === "cancelled") return `${base} nm-badge-danger`;
    return `${base} nm-badge-muted`;
  };

  const canManage = role === "admin";
  const em = (v) => (v === undefined || v === null || v === "" ? "—" : v);

  return (
    <section className="space-y-6">
      <div className={cardClass}>
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">
              Queue Management
            </p>
            <h1 className="mt-2 text-[32px] font-medium leading-none text-[var(--nm-text)]">
              {role === "admin" ? "Tokens" : "My Tokens"}
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-[var(--nm-text-muted)]">
              {role === "admin"
                ? "Issue queue tokens, track live status, cancel, or transfer between services."
                : "View your active and past queue tokens, and get a new token when needed."}
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <button
              onClick={() => fetchAll(true)}
              className="nm-btn-secondary !h-12 !px-6 !rounded-full w-full sm:w-auto flex items-center justify-center gap-2"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total"
            value={stats.total}
            subtitle="All tokens"
            icon={ListTodo}
          />
          <StatCard
            title="Waiting"
            value={stats.waiting}
            subtitle="In queue"
            icon={Clock3}
          />
          <StatCard
            title="Serving"
            value={stats.serving}
            subtitle="Being served"
            icon={CheckCircle2}
          />
          <StatCard
            title="Done"
            value={stats.done}
            subtitle="Completed today"
            icon={CheckCircle2}
          />
        </div>
      </div>

      {queueStatus && (
        <div className={cardClass}>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">
            Live
          </p>
          <h2 className="mt-1 mb-4 text-lg font-medium text-[var(--nm-text)]">
            Queue Status
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              title="Now Serving"
              value={
                queueStatus.nowServing?.tokenNo ?? queueStatus.nowServing ?? "—"
              }
              subtitle="Current token number"
              icon={CheckCircle2}
            />
            <StatCard
              title="In Queue"
              value={queueStatus.total ?? queueStatus.inQueue ?? 0}
              subtitle="Waiting customers"
              icon={Clock3}
            />
            <StatCard
              title="Waiting"
              value={queueStatus.waiting ?? 0}
              subtitle="Waiting now"
              icon={Clock3}
            />
          </div>
        </div>
      )}

      <div className={cardClass}>
        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          placeholder="Search by token #, customer, branch, service..."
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
                    "Token #",
                    "Customer",
                    "Branch / Service",
                    "Issued At",
                    "Status",
                    "Actions",
                  ].map((h) => (
                    <th
                      key={h}
                      className={h === "Actions" ? "text-right" : "text-left"}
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
                      Loading tokens...
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center text-sm text-[var(--nm-text-muted)]"
                    >
                      No tokens found.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((t) => (
                    <tr key={t._id} className="align-middle">
                      <td className="px-5 py-4">
                        <p className="text-xl font-semibold text-[var(--nm-text)]">
                          {em(t.tokenNo)}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[var(--nm-text)]">
                          {t.user?.name || "Guest"}
                        </p>
                        <p className="text-xs text-[var(--nm-text-muted)]">
                          {em(t.user?.phone)}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-[var(--nm-text)]">
                          {em(t.branch?.name)}
                        </p>
                        <p className="text-xs text-[var(--nm-text-muted)]">
                          {em(t.service?.name)}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-[var(--nm-text)]">
                          {fmt(t.createdAt)}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-2">
                          <div>
                            <span className={statusBadge(t.status)}>
                              {t.status}
                            </span>
                          </div>
                          {canManage &&
                            !["done", "served", "cancelled"].includes(
                              t.status,
                            ) && (
                              <select
                                value={t.status}
                                onChange={(e) =>
                                  handleStatusUpdate(t, e.target.value)
                                }
                                disabled={busyId === t._id}
                                className="block h-9 nm-select px-3 text-xs w-28"
                              >
                                {TOKEN_STATUSES.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          {canManage &&
                            !["done", "served", "cancelled"].includes(
                              t.status,
                            ) && (
                              <button
                                onClick={() => {
                                  setTransferToken(t);
                                  setShowTransferModal(true);
                                }}
                                className="nm-btn-secondary h-9 px-3 text-xs"
                              >
                                <ArrowRightLeft className="h-3.5 w-3.5" />
                                Transfer
                              </button>
                            )}
                          {!["done", "served", "cancelled"].includes(
                            t.status,
                          ) && (
                            <button
                              onClick={() => handleCancel(t)}
                              disabled={busyId === t._id}
                              className="nm-btn-danger h-9 px-3 text-xs"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Cancel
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
            <EmptyState text="Loading tokens..." />
          ) : filteredData.length === 0 ? (
            <EmptyState text="No tokens found." />
          ) : (
            filteredData.map((t) => (
              <div key={t._id} className="nm-raised-sm p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-2xl font-semibold text-[var(--nm-text)]">
                      {em(t.tokenNo)}
                    </p>
                    <p className="text-sm text-[var(--nm-text-muted)]">
                      {t.user?.name || "Guest"}
                    </p>
                  </div>
                  <span className={statusBadge(t.status)}>{t.status}</span>
                </div>
                <div className="space-y-1 text-sm text-[var(--nm-text-muted)]">
                  <p>
                    {em(t.branch?.name)} · {em(t.service?.name)}
                  </p>
                  <p className="text-xs text-[var(--nm-text-light)]">{fmt(t.createdAt)}</p>
                </div>
                {!["done", "served", "cancelled"].includes(t.status) && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {canManage ? (
                      <button
                        onClick={() => {
                          setTransferToken(t);
                          setShowTransferModal(true);
                        }}
                        className="nm-btn-secondary h-9 text-xs"
                      >
                        Transfer
                      </button>
                    ) : (
                      <div />
                    )}
                    <button
                      onClick={() => handleCancel(t)}
                      disabled={busyId === t._id}
                      className="nm-btn-danger h-9 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <Modal
        open={showTransferModal}
        onClose={() => {
          setShowTransferModal(false);
          setTransferToken(null);
          transferService.setValue("");
        }}
        title={`Transfer Token ${transferToken?.tokenNo || ""}`}
        size="sm"
      >
        <form onSubmit={handleTransfer} className="space-y-4">
          <p className="text-sm text-[var(--nm-text-muted)]">
            Select a service to transfer this token to:
          </p>
          <SelectField
            label="Transfer to Service"
            placeholder="— Select service —"
            options={services.map((s) => s._id)}
            optionLabels={services.map((s) => s.name)}
            {...transferService.bind}
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-dashed border-[var(--nm-shadow-dark)]/40">
            <button
              type="button"
              onClick={() => {
                setShowTransferModal(false);
                setTransferToken(null);
                transferService.setValue("");
              }}
              className="nm-btn-secondary h-11 px-6 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="nm-btn-primary h-11 px-6 font-medium"
            >
              {saving ? "Transferring..." : "Transfer"}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
};

export default Tokens;
