import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Eye, EyeOff, Landmark, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import useInput from "../hooks/useInput";
import useSearchFilter from "../hooks/useSearchFilter";
import Modal from "../components/Modal";
import SearchFilterBar from "../components/SearchFilterBar";
import { InputField, SelectField, TextAreaField } from "../components/FormFields";
import StatCard from "../components/StatCard";
import EmptyState from "../components/EmptyState";

const cardClass = "border border-[#e5e5e5] bg-white p-5 md:p-6";

const Services = () => {
  const { role } = useAuth();
  const [services, setServices] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [deletingService, setDeletingService] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [busyId, setBusyId] = useState("");

  const name = useInput("");
  const description = useInput("");
  const branch = useInput("");
  const estimatedDurationMins = useInput("10");
  const isVisible = useInput("true");

  const filterConfig = useMemo(
    () => [
      { key: "isVisible", label: "Visibility", options: ["true", "false"], optionLabels: ["Visible", "Hidden"] },
      {
        key: "branch._id",
        label: "Branch",
        options: branches.map((b) => b._id),
        optionLabels: branches.map((b) => b.name),
      },
    ],
    [branches]
  );

  const { searchQuery, setSearchQuery, activeFilters, setFilter, clearFilters, filteredData, resultCount, hasActiveFilters } =
    useSearchFilter(services, {
      searchKeys: ["name", "description", "branch.name"],
      filters: filterConfig,
    });

  const resetForm = () => {
    name.setValue("");
    description.setValue("");
    branch.setValue("");
    estimatedDurationMins.setValue("10");
    isVisible.setValue("true");
    setEditingService(null);
    setFormErrors({});
  };

  const hydrateForm = (s) => {
    name.setValue(s.name || "");
    description.setValue(s.description || "");
    branch.setValue(s.branch?._id || s.branch || "");
    estimatedDurationMins.setValue(String(s.estimatedDurationMins ?? 10));
    isVisible.setValue(String(s.isVisible !== false));
  };

  const fetchAll = async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);
      const [servRes, branchRes] = await Promise.all([api.get("/services"), api.get("/branches")]);
      const serviceData = servRes?.data?.services ?? servRes?.data ?? [];
      const branchData = branchRes?.data?.branches ?? branchRes?.data ?? [];
      setServices(Array.isArray(serviceData) ? serviceData : []);
      setBranches(Array.isArray(branchData) ? branchData : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to fetch services.");
      setServices([]);
      setBranches([]);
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
    if (!name.value.trim()) next.name = "Service name is required.";
    if (!branch.value) next.branch = "Branch is required.";
    if (Number(estimatedDurationMins.value) < 1) next.estimatedDurationMins = "Estimated time must be at least 1.";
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
        description: description.value.trim(),
        branch: branch.value,
        estimatedDurationMins: Number(estimatedDurationMins.value) || 10,
        isVisible: isVisible.value === "true",
      };

      if (editingService?._id) {
        const res = await api.put(`/services/${editingService._id}`, payload);
        toast.success(res?.data?.message || "Service updated.");
      } else {
        const res = await api.post("/services", payload);
        toast.success(res?.data?.message || "Service created.");
      }

      setShowFormModal(false);
      resetForm();
      fetchAll(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save service.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisible = async (service) => {
    try {
      setBusyId(service._id);
      const payload = {
        name: service.name,
        description: service.description || "",
        branch: service.branch?._id || service.branch,
        estimatedDurationMins: Number(service.estimatedDurationMins) || 10,
        isVisible: !(service.isVisible !== false),
      };
      const res = await api.put(`/services/${service._id}`, payload);
      toast.success(res?.data?.message || "Visibility updated.");
      fetchAll(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update.");
    } finally {
      setBusyId("");
    }
  };

  const handleDelete = async () => {
    if (!deletingService?._id) return;
    try {
      const res = await api.delete(`/services/${deletingService._id}`);
      toast.success(res?.data?.message || "Service deleted.");
      setDeletingService(null);
      setShowDeleteModal(false);
      fetchAll(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete service.");
    }
  };

  const stats = useMemo(
    () => ({
      total: services.length,
      visible: services.filter((s) => s.isVisible !== false).length,
      hidden: services.filter((s) => s.isVisible === false).length,
      branches: new Set(services.map((s) => s.branch?._id || s.branch).filter(Boolean)).size,
    }),
    [services]
  );

  const statusBadge = (val) => {
    return val !== false ? "nm-badge nm-badge-success font-semibold text-xs" : "nm-badge nm-badge-muted font-semibold text-xs";
  };

  return (
    <section className="space-y-8 nm-fade-in">
      <div className={cardClass}>
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">Queue Management</p>
            <h1 className="mt-2 text-[32px] font-bold leading-none text-[var(--nm-text)]">Services</h1>
            <p className="mt-3 max-w-2xl text-sm text-[var(--nm-text-muted)]">
              Configure services offered at each branch — names, descriptions, estimated times, and visibility.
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
            {(role === "admin" || role === "manager") && (
              <button
                onClick={() => {
                  resetForm();
                  setShowFormModal(true);
                }}
                className="nm-btn-primary !h-12 !px-6 !rounded-full w-full sm:w-auto flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Service
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total" value={stats.total} subtitle="All services." icon={Landmark} />
          <StatCard title="Visible" value={stats.visible} subtitle="Customer-facing services." icon={Eye} />
          <StatCard title="Hidden" value={stats.hidden} subtitle="Not shown to customers." icon={EyeOff} />
          <StatCard title="Branches" value={stats.branches} subtitle="Branches with services." icon={CheckCircle2} />
        </div>
      </div>

      <div className={cardClass}>
        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          placeholder="Search by name, description, branch..."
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
                  {["Service", "Branch", "Est. Time", "Visibility", "Actions"].map((h) => (
                    <th
                      key={h}
                      className={`px-5 py-4 text-${h === "Actions" ? "right" : "left"}`}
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
                      Loading services...
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center text-sm text-[var(--nm-text-muted)] font-medium">
                      No services found.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((s) => (
                    <tr key={s._id} className="align-middle">
                      <td className="px-5 py-4">
                        <p className="font-bold text-[var(--nm-text)]">{s.name}</p>
                        <p className="mt-0.5 max-w-[280px] truncate text-xs text-[var(--nm-text-muted)]">{s.description || "—"}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-[var(--nm-text)]">{s.branch?.name || "—"}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-[var(--nm-text)]">
                          {s.estimatedDurationMins ? `${s.estimatedDurationMins} min` : "—"}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span className={statusBadge(s.isVisible)}>
                          {s.isVisible !== false ? "Visible" : "Hidden"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          {(role === "admin" || role === "manager") && (
                            <>
                              <button
                                onClick={() => handleToggleVisible(s)}
                                disabled={busyId === s._id}
                                className="nm-btn-secondary !h-9 !px-3 !py-0 !rounded-full text-xs flex items-center gap-1.5"
                              >
                                {s.isVisible !== false ? (
                                  <>
                                    <EyeOff className="h-3.5 w-3.5" /> Hide
                                  </>
                                ) : (
                                  <>
                                    <Eye className="h-3.5 w-3.5" /> Show
                                  </>
                                )}
                              </button>
                              <button
                                onClick={() => {
                                  setEditingService(s);
                                  hydrateForm(s);
                                  setShowFormModal(true);
                                }}
                                className="nm-btn-secondary !h-9 !px-3 !py-0 !rounded-full text-xs flex items-center gap-1.5"
                              >
                                <Pencil className="h-3.5 w-3.5" /> Edit
                              </button>
                            </>
                          )}
                          {role === "admin" && (
                            <button
                              onClick={() => {
                                  setDeletingService(s);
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
            <EmptyState text="Loading services..." />
          ) : filteredData.length === 0 ? (
            <EmptyState text="No services found." />
          ) : (
            filteredData.map((s) => (
              <div key={s._id} className="nm-card p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-[var(--nm-text)]">{s.name}</p>
                    <p className="text-sm text-[var(--nm-text-muted)] font-medium">{s.branch?.name || "No branch"}</p>
                  </div>
                  <span className={statusBadge(s.isVisible)}>
                    {s.isVisible !== false ? "Visible" : "Hidden"}
                  </span>
                </div>
                <div className="nm-inset-sm p-4 rounded-[var(--nm-radius)] space-y-1.5 text-xs text-[var(--nm-text-muted)] font-medium">
                  <p><span className="font-bold text-[var(--nm-text)]">Description:</span> {s.description || "—"}</p>
                  <p><span className="font-bold text-[var(--nm-text)]">Est. time:</span> {s.estimatedDurationMins ? `${s.estimatedDurationMins} min` : "—"}</p>
                </div>
                {(role === "admin" || role === "manager") && (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      onClick={() => {
                        setEditingService(s);
                        hydrateForm(s);
                        setShowFormModal(true);
                      }}
                      className="nm-btn-secondary !h-10 text-xs w-full"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleToggleVisible(s)}
                      disabled={busyId === s._id}
                      className="nm-btn-secondary !h-10 text-xs w-full"
                    >
                      {s.isVisible !== false ? "Hide" : "Show"}
                    </button>
                    {role === "admin" && (
                      <button
                        onClick={() => {
                          setDeletingService(s);
                          setShowDeleteModal(true);
                        }}
                        className="nm-btn-danger !h-10 text-xs col-span-2 w-full"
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
        title={editingService ? "Edit Service" : "Add Service"}
      >
        <form onSubmit={handleSave} className="space-y-5">
          <InputField label="Service Name *" placeholder="e.g. Account Opening" {...name.bind} error={formErrors.name} />
          <TextAreaField label="Description" placeholder="Brief description of the service..." {...description.bind} />
          <SelectField
            label="Branch *"
            placeholder="— Select branch —"
            options={branches.map((b) => b._id)}
            optionLabels={branches.map((b) => b.name)}
            {...branch.bind}
            error={formErrors.branch}
          />
          <InputField
            label="Estimated Time (minutes) *"
            type="number"
            min="1"
            {...estimatedDurationMins.bind}
            error={formErrors.estimatedDurationMins}
          />
          <SelectField
            label="Visibility"
            options={["true", "false"]}
            optionLabels={["Visible to customers", "Hidden"]}
            {...isVisible.bind}
          />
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
              {saving ? "Saving..." : editingService ? "Update Service" : "Create Service"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeletingService(null);
        }}
        title="Delete Service"
        size="sm"
      >
        <p className="text-sm text-[var(--nm-text-muted)] font-medium">
          Delete <strong className="text-[var(--nm-text)]">{deletingService?.name}</strong>? This cannot be undone.
        </p>
        <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-[rgba(163,177,198,0.3)]">
          <button
            onClick={() => {
              setShowDeleteModal(false);
              setDeletingService(null);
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

export default Services;