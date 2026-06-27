import React, { useEffect, useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  XCircle,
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

const cardClass = "border border-[#e5e5e5] bg-white p-5 md:p-6";
const STATUS_OPTIONS = ["active", "inactive"];

const Branches = () => {
  const { role } = useAuth();
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);
  const [deletingBranch, setDeletingBranch] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [busyId, setBusyId] = useState("");

  const name = useInput("");
  const address = useInput("");
  const city = useInput("");
  const state = useInput("");
  const pincode = useInput("");
  const contactPhone = useInput("");
  const contactEmail = useInput("");
  const maxCapacity = useInput("50");
  const isActive = useInput(true);

  const filterConfig = useMemo(
    () => [
      { key: "isActive", label: "Status", type: "select", options: STATUS_OPTIONS },
      {
        key: "city",
        label: "City",
        type: "select",
        options: [...new Set(branches.map((b) => b.city).filter(Boolean))],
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
  } = useSearchFilter(branches, {
    searchKeys: ["name", "address", "city", "state", "pincode", "contactPhone", "contactEmail"],
    filters: filterConfig,
  });

  const resetForm = () => {
    name.setValue("");
    address.setValue("");
    city.setValue("");
    state.setValue("");
    pincode.setValue("");
    contactPhone.setValue("");
    contactEmail.setValue("");
    maxCapacity.setValue("50");
    isActive.setValue(true);
    setEditingBranch(null);
    setFormErrors({});
  };

  const hydrateForm = (b) => {
    name.setValue(b.name || "");
    address.setValue(b.address || "");
    city.setValue(b.city || "");
    state.setValue(b.state || "");
    pincode.setValue(b.pincode || "");
    contactPhone.setValue(b.contactPhone || "");
    contactEmail.setValue(b.contactEmail || "");
    maxCapacity.setValue(String(b.maxCapacity ?? 50));
    isActive.setValue(Boolean(b.isActive));
  };

  const fetchBranches = async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);

      const res = await api.get("/branches");
      const data = res?.data?.branches ?? res?.data ?? [];
      setBranches(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to fetch branches.");
      setBranches([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBranches();
  }, []);

  const validate = () => {
    const next = {};
    if (!name.value.trim()) next.name = "Branch name is required.";
    if (!address.value.trim()) next.address = "Address is required.";
    if (!city.value.trim()) next.city = "City is required.";
    if (!state.value.trim()) next.state = "State is required.";
    if (!pincode.value.trim()) next.pincode = "Pincode is required.";
    if (Number(maxCapacity.value) < 1) next.maxCapacity = "Max capacity must be at least 1.";
    setFormErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      name: name.value.trim(),
      address: address.value.trim(),
      city: city.value.trim(),
      state: state.value.trim(),
      pincode: pincode.value.trim(),
      contactPhone: contactPhone.value.trim() || undefined,
      contactEmail: contactEmail.value.trim().toLowerCase() || undefined,
      maxCapacity: Number(maxCapacity.value) || 50,
      isActive: Boolean(isActive.value),
    };

    try {
      setSaving(true);
      if (editingBranch?._id) {
        const res = await api.put(`/branches/${editingBranch._id}`, payload);
        toast.success(res?.data?.message || "Branch updated.");
      } else {
        const res = await api.post("/branches", payload);
        toast.success(res?.data?.message || "Branch created.");
      }
      setShowFormModal(false);
      resetForm();
      fetchBranches(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save branch.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusToggle = async (branch) => {
    try {
      setBusyId(branch._id);
      const nextIsActive = !branch.isActive;
      const res = await api.patch(`/branches/${branch._id}/status`, { isActive: nextIsActive });
      toast.success(res?.data?.message || "Status updated.");
      fetchBranches(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update status.");
    } finally {
      setBusyId("");
    }
  };

  const handleDelete = async () => {
    if (!deletingBranch?._id) return;
    try {
      const res = await api.delete(`/branches/${deletingBranch._id}`);
      toast.success(res?.data?.message || "Branch deleted.");
      setDeletingBranch(null);
      setShowDeleteModal(false);
      fetchBranches(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete branch.");
    }
  };

  const stats = useMemo(
    () => ({
      total: branches.length,
      active: branches.filter((b) => b.isActive).length,
      inactive: branches.filter((b) => !b.isActive).length,
      cities: new Set(branches.map((b) => b.city).filter(Boolean)).size,
    }),
    [branches]
  );

  const statusBadge = (val) => {
    return val ? "nm-badge nm-badge-success font-semibold text-xs" : "nm-badge nm-badge-muted font-semibold text-xs";
  };

  return (
    <section className="space-y-8 nm-fade-in">
      <div className={cardClass}>
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">
              Queue Management
            </p>
            <h1 className="mt-2 text-[32px] font-bold leading-none text-[var(--nm-text)]">
              Branches
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-[var(--nm-text-muted)]">
              Manage your service branches — locations, contact details, and operational status.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <button
              onClick={() => fetchBranches(true)}
              className="nm-btn-secondary !h-12 !px-6 !rounded-full w-full sm:w-auto flex items-center justify-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>

            {role === "admin" && (
              <button
                onClick={() => {
                  resetForm();
                  setShowFormModal(true);
                }}
                className="nm-btn-primary !h-12 !px-6 !rounded-full w-full sm:w-auto flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Branch
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total" value={stats.total} subtitle="All branches." icon={Building2} />
          <StatCard
            title="Active"
            value={stats.active}
            subtitle="Operational branches."
            icon={CheckCircle2}
          />
          <StatCard
            title="Inactive"
            value={stats.inactive}
            subtitle="Closed branches."
            icon={XCircle}
          />
          <StatCard
            title="Cities"
            value={stats.cities}
            subtitle="Unique cities covered."
            icon={Building2}
          />
        </div>
      </div>

      <div className={cardClass}>
        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          placeholder="Search by name, city, state, pincode..."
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
                  {["Branch", "City", "Contact", "Status", "Actions"].map((h) => (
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
                    <td colSpan={5} className="px-5 py-12 text-center text-sm text-[var(--nm-text-muted)] font-medium">
                      Loading branches...
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center text-sm text-[var(--nm-text-muted)] font-medium">
                      No branches found.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((b) => (
                    <tr key={b._id} className="align-middle">
                      <td className="px-5 py-4">
                        <p className="font-bold text-[var(--nm-text)]">{b.name}</p>
                        <p className="mt-0.5 text-xs text-[var(--nm-text-muted)]">{b.address || "—"}</p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-[var(--nm-text)]">{b.city || "—"}</p>
                        <p className="text-xs text-[var(--nm-text-muted)]">
                          {b.state || "—"} • {b.pincode || "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-[var(--nm-text)]">{b.contactPhone || "—"}</p>
                        <p className="text-xs text-[var(--nm-text-muted)]">{b.contactEmail || "—"}</p>
                      </td>

                      <td className="px-5 py-4">
                        <span className={statusBadge(b.isActive)}>
                          {b.isActive ? "active" : "inactive"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          {role === "admin" && (
                            <button
                              onClick={() => handleStatusToggle(b)}
                              disabled={busyId === b._id}
                              className="nm-btn-secondary !h-9 !px-3 !py-0 !rounded-full text-xs flex items-center gap-1.5"
                            >
                              {b.isActive ? (
                                <>
                                  <XCircle className="h-3.5 w-3.5" /> Deactivate
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="h-3.5 w-3.5" /> Activate
                                </>
                              )}
                            </button>
                          )}

                          {role === "admin" && (
                            <button
                              onClick={() => {
                                setEditingBranch(b);
                                hydrateForm(b);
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
                                setDeletingBranch(b);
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
            <EmptyState text="Loading branches..." />
          ) : filteredData.length === 0 ? (
            <EmptyState text="No branches found." />
          ) : (
            filteredData.map((b) => (
              <div key={b._id} className="nm-card p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-[var(--nm-text)]">{b.name}</p>
                    <p className="text-sm text-[var(--nm-text-muted)] font-medium">{b.city || "—"}</p>
                    <p className="text-xs text-[var(--nm-text-muted)]">
                      {b.state || "—"} • {b.pincode || "—"}
                    </p>
                  </div>
                  <span className={statusBadge(b.isActive)}>
                    {b.isActive ? "active" : "inactive"}
                  </span>
                </div>

                <div className="nm-inset-sm p-4 rounded-[var(--nm-radius)] space-y-1.5 text-xs text-[var(--nm-text-muted)] font-medium">
                  <p><span className="font-bold text-[var(--nm-text)]">Address:</span> {b.address || "—"}</p>
                  <p><span className="font-bold text-[var(--nm-text)]">Phone:</span> {b.contactPhone || "—"}</p>
                  <p><span className="font-bold text-[var(--nm-text)]">Email:</span> {b.contactEmail || "—"}</p>
                </div>

                {role === "admin" && (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      onClick={() => {
                        setEditingBranch(b);
                        hydrateForm(b);
                        setShowFormModal(true);
                      }}
                      className="nm-btn-secondary !h-10 text-xs w-full"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleStatusToggle(b)}
                      disabled={busyId === b._id}
                      className="nm-btn-secondary !h-10 text-xs w-full"
                    >
                      {b.isActive ? "Deactivate" : "Activate"}
                    </button>

                    <button
                      onClick={() => {
                        setDeletingBranch(b);
                        setShowDeleteModal(true);
                      }}
                      className="nm-btn-danger !h-10 text-xs col-span-2 w-full"
                    >
                      Delete
                    </button>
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
        title={editingBranch ? "Edit Branch" : "Add Branch"}
      >
        <form onSubmit={handleSave} className="space-y-5">
          <InputField
            label="Branch Name *"
            placeholder="e.g. Main Branch"
            {...name.bind}
            error={formErrors.name}
          />
          <InputField
            label="Address *"
            placeholder="Full address"
            {...address.bind}
            error={formErrors.address}
          />
          <InputField label="City *" placeholder="City name" {...city.bind} error={formErrors.city} />
          <InputField
            label="State *"
            placeholder="State name"
            {...state.bind}
            error={formErrors.state}
          />
          <InputField
            label="Pincode *"
            placeholder="Pincode"
            {...pincode.bind}
            error={formErrors.pincode}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <InputField label="Phone" placeholder="+91..." type="tel" {...contactPhone.bind} />
            <InputField
              label="Email"
              placeholder="branch@example.com"
              type="email"
              {...contactEmail.bind}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Max Capacity"
              type="number"
              min="1"
              {...maxCapacity.bind}
              error={formErrors.maxCapacity}
            />
            <SelectField
              label="Status"
              options={STATUS_OPTIONS}
              value={isActive.value ? "active" : "inactive"}
              onChange={(e) => isActive.setValue(e.target.value === "active")}
            />
          </div>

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
              {saving ? "Saving..." : editingBranch ? "Update Branch" : "Create Branch"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeletingBranch(null);
        }}
        title="Delete Branch"
        size="sm"
      >
        <p className="text-sm text-[var(--nm-text-muted)] font-medium">
          Are you sure you want to delete{" "}
          <strong className="text-[var(--nm-text)]">{deletingBranch?.name}</strong>? This action cannot
          be undone.
        </p>

        <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-[rgba(163,177,198,0.3)]">
          <button
            onClick={() => {
              setShowDeleteModal(false);
              setDeletingBranch(null);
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

export default Branches;