// src/pages/Counters.jsx
import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Pencil,
  Plus,
  RefreshCw,
  ScanLine,
  Trash2,
  XCircle,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import useInput from "../hooks/useInput";
import useSearchFilter from "../hooks/useSearchFilter";
import Modal from "../components/Modal";
import SearchFilterBar from "../components/SearchFilterBar";
import { InputField, SelectField } from "../components/FormFields";
import StatCard from "../components/StatCard";
import EmptyState from "../components/EmptyState";

const cardClass = "nm-card";
const COUNTER_STATUS = ["open", "closed", "busy", "break"];

const getVirtualStatus = (c) => {
  if (c.isOnBreak) return "break";
  if (c.isOpen === false) return "closed";
  if (c.isOccupied) return "busy";
  return "open";
};

const Counters = () => {
  const { role } = useAuth();
  const [counters, setCounters] = useState([]);
  const [branches, setBranches] = useState([]);
  const [services, setServices] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editingCounter, setEditingCounter] = useState(null);
  const [deletingCounter, setDeletingCounter] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [busyId, setBusyId] = useState("");

  const name = useInput("");
  const code = useInput("");
  const branch = useInput("");
  const service = useInput("");
  const assignedTo = useInput("");
  const isOpen = useInput("open");

  const filterConfig = useMemo(
    () => [
      {
        key: "isOpen",
        label: "Status",
        type: "select",
        options: COUNTER_STATUS,
      },
      {
        key: "branch._id",
        label: "Branch",
        type: "select",
        options: branches.map((b) => b._id),
        optionLabels: branches.map((b) => b.name),
      },
      {
        key: "service._id",
        label: "Service",
        type: "select",
        options: services.map((s) => s._id),
        optionLabels: services.map((s) => s.name),
      },
    ],
    [branches, services]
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
  } = useSearchFilter(counters, {
    searchKeys: ["name", "code", "branch.name", "service.name", "staff.name"],
    filters: filterConfig,
  });

  const resetForm = () => {
    name.setValue("");
    code.setValue("");
    branch.setValue("");
    service.setValue("");
    assignedTo.setValue("");
    isOpen.setValue("open");
    setEditingCounter(null);
    setFormErrors({});
  };

  const hydrateForm = (c) => {
    name.setValue(c.name || "");
    code.setValue(c.code || "");
    branch.setValue(c.branch?._id || "");
    service.setValue(c.service?._id || "");
    assignedTo.setValue(c.staff?._id || "");
    isOpen.setValue(getVirtualStatus(c));
  };

  const fetchAll = async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);

      const [cRes, bRes, sRes] = await Promise.all([
        api.get("/counters"),
        api.get("/branches"),
        api.get("/services"),
      ]);

      let staffData = [];
      try {
        const uRes = await api.get("/users/staff", { params: { limit: 100 } });
        staffData = uRes?.data?.users ?? uRes?.data ?? [];
      } catch {
        staffData = [];
      }
      setStaff(Array.isArray(staffData) ? staffData : []);

      const counterData = cRes?.data?.counters ?? cRes?.data ?? [];
      const branchData = bRes?.data?.branches ?? bRes?.data ?? [];
      const serviceData = sRes?.data?.services ?? sRes?.data ?? [];

      setCounters(Array.isArray(counterData) ? counterData : []);
      setBranches(Array.isArray(branchData) ? branchData : []);
      setServices(Array.isArray(serviceData) ? serviceData : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to fetch counters.");
      setCounters([]);
      setBranches([]);
      setServices([]);
      setStaff([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const validate = () => {
    const next = {};
    if (!name.value.trim()) next.name = "Counter name is required.";
    if (!code.value.trim()) next.code = "Counter code is required.";
    if (!branch.value) next.branch = "Branch is required.";
    setFormErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setSaving(true);

      const payload = {
        name: name.value.trim(),
        code: code.value.trim().toUpperCase(),
        branch: branch.value || undefined,
        service: service.value || undefined,
        staff: assignedTo.value || undefined,
        isOpen: isOpen.value === "open",
      };

      if (editingCounter?._id) {
        const res = await api.put(`/counters/${editingCounter._id}`, payload);
        toast.success(res?.data?.message || "Counter updated.");
      } else {
        const res = await api.post("/counters", payload);
        toast.success(res?.data?.message || "Counter created.");
      }

      setShowFormModal(false);
      resetForm();
      fetchAll(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save counter.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (counter, nextStatus) => {
    try {
      setBusyId(counter._id);
      const res = await api.patch(`/counters/${counter._id}/status`, {
        status: nextStatus,
      });
      toast.success(res?.data?.message || "Counter status updated.");
      fetchAll(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update status.");
    } finally {
      setBusyId("");
    }
  };

  const handleCallNext = async (counter) => {
    try {
      setBusyId(counter._id);
      const res = await api.post(`/counters/${counter._id}/call-next`);
      toast.success(res?.data?.message || "Called next patient.");
      fetchAll(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to call next patient.");
    } finally {
      setBusyId("");
    }
  };

  const handleMarkDone = async (counter) => {
    if (!counter.currentToken) {
      toast.error("No active patient to mark as done.");
      return;
    }
    try {
      setBusyId(counter._id);
      const tokenId = counter.currentToken?._id || counter.currentToken;
      await api.patch(`/tokens/${tokenId}/status`, { status: "served" });
      toast.success("Patient marked as served ✓");
      fetchAll(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to mark patient as done.");
    } finally {
      setBusyId("");
    }
  };

  const handleDelete = async () => {
    if (!deletingCounter?._id) return;
    try {
      const res = await api.delete(`/counters/${deletingCounter._id}`);
      toast.success(res?.data?.message || "Counter deleted.");
      setDeletingCounter(null);
      setShowDeleteModal(false);
      fetchAll(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete counter.");
    }
  };

  const stats = useMemo(
    () => ({
      total: counters.length,
      open: counters.filter((c) => getVirtualStatus(c) === "open").length,
      closed: counters.filter((c) => getVirtualStatus(c) === "closed").length,
      busy: counters.filter((c) => getVirtualStatus(c) === "busy").length,
      break: counters.filter((c) => getVirtualStatus(c) === "break").length,
    }),
    [counters]
  );

  const statusBadge = (val) => {
    if (val === "open") return "nm-badge nm-badge-success font-semibold text-xs";
    if (val === "busy") return "nm-badge nm-badge-accent font-semibold text-xs";
    if (val === "break") return "nm-badge bg-[var(--nm-warning)] text-white font-semibold text-xs";
    return "nm-badge nm-badge-muted font-semibold text-xs";
  };

  const canManage = role === "admin";
  const canOperate = role === "admin" || role === "staff";
  const em = (v) => (v === undefined || v === null || v === "" ? "—" : v);

  return (
    <section className="space-y-8 nm-fade-in">
      <div className={cardClass}>
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">
              Queue Management
            </p>
            <h1 className="mt-2 text-[32px] font-bold leading-none text-[var(--nm-text)]">
              Counters
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-[var(--nm-text-muted)]">
              Monitor service counters, assigned staff, and real-time counter status across all
              branches.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <button
              onClick={() => fetchAll(true)}
              className="nm-btn-secondary !h-12 !px-6 !rounded-full w-full sm:w-auto flex items-center justify-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>

            {canManage && (
              <button
                onClick={() => {
                  resetForm();
                  setShowFormModal(true);
                }}
                className="nm-btn-primary !h-12 !px-6 !rounded-full w-full sm:w-auto flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Counter
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total" value={stats.total} subtitle="All counters." icon={ScanLine} />
          <StatCard
            title="Open"
            value={stats.open}
            subtitle="Accepting customers."
            icon={CheckCircle2}
          />
          <StatCard title="Busy" value={stats.busy} subtitle="Currently serving." icon={Users} />
          <StatCard title="On Break" value={stats.break} subtitle="Temporarily paused." icon={Users} />
          <StatCard title="Closed" value={stats.closed} subtitle="Not accepting." icon={XCircle} />
        </div>
      </div>

      <div className={cardClass}>
        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          placeholder="Search by counter name, code, branch, service, staff..."
          filters={filterConfig}
          activeFilters={activeFilters}
          onFilterChange={setFilter}
          onClear={clearFilters}
          hasActiveFilters={hasActiveFilters}
          resultCount={resultCount}
        />

        <div className="mt-6 hidden md:block">
          <div className="nm-table-wrap">
            <table className="nm-table">
              <thead>
                <tr>
                  {[
                    "Counter",
                    "Code",
                    "Branch",
                    "Service",
                    "Assigned Staff",
                    "Current Token",
                    "Status",
                    "Actions",
                  ].map((h) => (
                    <th
                      key={h}
                      className={`px-5 py-4 text-${
                        h === "Actions" ? "right" : "left"
                      }`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-sm text-[var(--nm-text-muted)] font-medium">
                      Loading counters...
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-sm text-[var(--nm-text-muted)] font-medium">
                      No counters found.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((c) => (
                    <tr key={c._id} className="align-middle">
                      <td className="px-5 py-4">
                        <p className="font-bold text-[var(--nm-text)]">{em(c.name)}</p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-[var(--nm-text)]">{em(c.code)}</p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-[var(--nm-text)]">{em(c.branch?.name)}</p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-[var(--nm-text)]">{em(c.service?.name)}</p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-[var(--nm-text)]">{c.staff?.name || "Unassigned"}</p>
                      </td>

                      <td className="px-5 py-4">
                        {c.currentToken ? (
                          <div className="flex flex-col">
                            <span className="text-lg font-black text-[var(--nm-accent)]">{c.currentToken.tokenNo}</span>
                            <span className="text-[10px] uppercase font-bold text-[var(--nm-text-muted)]">Serving</span>
                          </div>
                        ) : (
                          <span className="text-sm font-semibold text-[var(--nm-text-muted)]">—</span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1.5 items-start">
                          <span
                            className={statusBadge(getVirtualStatus(c))}
                          >
                            {getVirtualStatus(c)}
                          </span>

                          {canOperate && (
                            <select
                              value={getVirtualStatus(c)}
                              onChange={handleStatusChange ? (e) => handleStatusChange(c, e.target.value) : undefined}
                              disabled={busyId === c._id}
                              className="nm-select !h-8 !px-2 !py-0 text-xs mt-1 block"
                            >
                              {COUNTER_STATUS.map((s) => (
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
                          {role === "staff" && c.isOpen !== false && c.currentToken && (
                            <button
                              onClick={() => handleMarkDone(c)}
                              disabled={busyId === c._id}
                              className="nm-btn-success !h-9 !px-3 !py-0 !rounded-full text-xs flex items-center gap-1.5"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Mark Done
                            </button>
                          )}
                          {role === "staff" && c.isOpen !== false && (
                            <button
                              onClick={() => handleCallNext(c)}
                              disabled={busyId === c._id}
                              className="nm-btn-primary !h-9 !px-3 !py-0 !rounded-full text-xs flex items-center gap-1.5"
                            >
                              <Plus className="h-3.5 w-3.5" /> Call Next
                            </button>
                          )}

                          {canManage && (
                            <button
                              onClick={() => {
                                setEditingCounter(c);
                                hydrateForm(c);
                                setShowFormModal(true);
                              }}
                              className="nm-btn-secondary !h-9 !px-3 !py-0 !rounded-full text-xs flex items-center gap-1.5"
                            >
                              <Pencil className="h-3.5 w-3.5" /> Edit
                            </button>
                          )}

                          {role === "admin" && (
                            <button
                              onClick={() => {
                                setDeletingCounter(c);
                                setShowDeleteModal(true);
                              }}
                              className="nm-btn-danger !h-9 !px-3 !py-0 !rounded-full text-xs flex items-center gap-1.5"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Delete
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
            <EmptyState text="Loading counters..." />
          ) : filteredData.length === 0 ? (
            <EmptyState text="No counters found." />
          ) : (
            filteredData.map((c) => (
              <div key={c._id} className="nm-card p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-[var(--nm-text)]">{em(c.name)}</p>
                    <p className="text-sm text-[var(--nm-text-muted)] font-medium">{em(c.code)}</p>
                    <p className="text-xs text-[var(--nm-text-muted)]">{em(c.branch?.name)}</p>
                  </div>

                  <span className={statusBadge(getVirtualStatus(c))}>
                    {getVirtualStatus(c)}
                  </span>
                </div>

                <div className="nm-inset-sm p-4 rounded-[var(--nm-radius)] space-y-1.5 text-xs text-[var(--nm-text-muted)] font-medium">
                  <p><span className="font-bold text-[var(--nm-text)]">Service:</span> {em(c.service?.name)}</p>
                  <p><span className="font-bold text-[var(--nm-text)]">Staff:</span> {c.staff?.name || "Unassigned"}</p>
                  <p><span className="font-bold text-[var(--nm-text)]">Current Token:</span> {c.currentToken ? <span className="text-[var(--nm-accent)] font-black">{c.currentToken.tokenNo}</span> : "—"}</p>
                </div>

                {role === "staff" && c.isOpen !== false && c.currentToken && (
                  <button
                    onClick={() => handleMarkDone(c)}
                    disabled={busyId === c._id}
                    className="nm-btn-success !h-10 text-xs w-full flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Mark Done — Token {c.currentToken?.tokenNo}
                  </button>
                )}

                {role === "staff" && c.isOpen !== false && (
                  <button
                    onClick={() => handleCallNext(c)}
                    disabled={busyId === c._id}
                    className="nm-btn-primary !h-10 text-xs w-full flex items-center justify-center gap-2"
                  >
                    <Plus className="h-4 w-4" /> Call Next
                  </button>
                )}

                {canManage && (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      onClick={() => {
                        setEditingCounter(c);
                        hydrateForm(c);
                        setShowFormModal(true);
                      }}
                      className="nm-btn-secondary !h-10 text-xs w-full"
                    >
                      Edit
                    </button>

                    {role === "admin" && (
                      <button
                        onClick={() => {
                          setDeletingCounter(c);
                          setShowDeleteModal(true);
                        }}
                        className="nm-btn-danger !h-10 text-xs w-full"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <Modal
        open={showFormModal}
        onClose={() => {
          setShowFormModal(false);
          resetForm();
        }}
        title={editingCounter ? "Edit Counter" : "Add Counter"}
      >
        <form onSubmit={handleSave} className="space-y-5">
          <InputField
            label="Counter Name *"
            placeholder="e.g. Counter A"
            {...name.bind}
            error={formErrors.name}
          />

          <InputField
            label="Counter Code *"
            placeholder="e.g. A1"
            {...code.bind}
            error={formErrors.code}
          />

          <SelectField
            label="Branch"
            placeholder="— Select branch —"
            options={branches.map((b) => b._id)}
            optionLabels={branches.map((b) => b.name)}
            {...branch.bind}
            error={formErrors.branch}
          />

          <SelectField
            label="Service"
            placeholder="— Select service —"
            options={services.map((s) => s._id)}
            optionLabels={services.map((s) => s.name)}
            {...service.bind}
          />

          <SelectField
            label="Assigned Staff"
            placeholder="— Unassigned —"
            options={staff.map((u) => u._id)}
            optionLabels={staff.map((u) => u.name)}
            {...assignedTo.bind}
          />

          <SelectField label="Status" options={COUNTER_STATUS} {...isOpen.bind} />

          <div className="flex justify-end gap-3 pt-4 border-t border-[rgba(163,177,198,0.3)]">
            <button
              type="button"
              onClick={() => {
                setShowFormModal(false);
                resetForm();
              }}
              className="nm-btn-secondary h-11 px-6 rounded-full"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="nm-btn-primary h-11 px-6 rounded-full"
            >
              {saving ? "Saving..." : editingCounter ? "Update" : "Create Counter"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeletingCounter(null);
        }}
        title="Delete Counter"
        size="sm"
      >
        <p className="text-sm text-[var(--nm-text-muted)] font-medium">
          Delete counter <strong className="text-[var(--nm-text)]">{deletingCounter?.name}</strong>? This
          cannot be undone.
        </p>

        <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-[rgba(163,177,198,0.3)]">
          <button
            onClick={() => {
              setShowDeleteModal(false);
              setDeletingCounter(null);
            }}
            className="nm-btn-secondary h-11 px-6 rounded-full"
          >
            Cancel
          </button>

          <button
            onClick={handleDelete}
            className="nm-btn-danger h-11 px-6 rounded-full"
          >
            Delete
          </button>
        </div>
      </Modal>
    </section>
  );
};

export default Counters;