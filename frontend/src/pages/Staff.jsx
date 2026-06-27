import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Mail,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Stethoscope,
  Trash2,
  UserRound,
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

const cardClass = "nm-card";

const normalizeBool = (v) => {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") return v === "true";
  return false;
};

const getStaffId = (s) => s?._id || s?.id || "";

const Staff = () => {
  const { user: currentUser } = useAuth();

  const [staffList, setStaffList] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [showFormModal, setShowFormModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [editingStaff, setEditingStaff] = useState(null);
  const [deletingStaff, setDeletingStaff] = useState(null);

  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [busyId, setBusyId] = useState("");

  const name = useInput("");
  const email = useInput("");
  const password = useInput("");
  const phone = useInput("");
  const role = useInput("staff");
  const preferredLocation = useInput("");
  const isActive = useInput(true);
  const isEmailVerified = useInput(false);

  const currentUserId = getStaffId(currentUser);
  const isAdmin = currentUser?.role === "admin";

  const filterConfig = useMemo(
    () => [
      { key: "isActive", label: "Active", type: "bool", options: ["true", "false"], optionLabels: ["Yes", "No"] },
      { key: "isEmailVerified", label: "Email Verified", type: "bool", options: ["true", "false"], optionLabels: ["Yes", "No"] },
    ],
    [],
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
  } = useSearchFilter(staffList, {
    searchKeys: ["name", "email", "phone"],
    filters: filterConfig,
  });

  const resetForm = () => {
    name.setValue("");
    email.setValue("");
    password.setValue("");
    phone.setValue("");
    role.setValue("staff");
    preferredLocation.setValue("");
    isActive.setValue(true);
    isEmailVerified.setValue(false);
    setEditingStaff(null);
    setFormErrors({});
  };

  const hydrateForm = (s) => {
    name.setValue(s?.name || "");
    email.setValue(s?.email || "");
    password.setValue("");
    phone.setValue(s?.phone || "");
    role.setValue(s?.role || "staff");
    preferredLocation.setValue(
      s?.preferredLocation?._id || s?.preferredLocation || "",
    );
    isActive.setValue(normalizeBool(s?.isActive));
    isEmailVerified.setValue(normalizeBool(s?.isEmailVerified));
    setFormErrors({});
  };

  const closeFormModal = () => {
    setShowFormModal(false);
    setEditingStaff(null);
    resetForm();
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setDeletingStaff(null);
  };

  const fetchStaff = async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);

      const [sRes, bRes] = await Promise.all([
        api.get("/users/staff"),
        api.get("/branches"),
      ]);

      const staffData = sRes?.data?.users ?? sRes?.data ?? [];
      const branchData = bRes?.data?.branches ?? bRes?.data ?? [];

      setStaffList(Array.isArray(staffData) ? staffData : []);
      setBranches(Array.isArray(branchData) ? branchData : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to fetch staff.");
      setStaffList([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const validate = () => {
    const next = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!name.value.trim() || name.value.trim().length < 2) {
      next.name = "Name must be at least 2 characters.";
    }

    if (!email.value.trim() || !emailRegex.test(email.value.trim())) {
      next.email = "Enter a valid email.";
    }

    if (!editingStaff?._id && !editingStaff?.id) {
      const pwd = password.value;

      if (!pwd) next.password = "Password is required.";
      else if (pwd.length < 8)
        next.password = "Password must be at least 8 characters.";
      else if (!/[A-Z]/.test(pwd)) {
        next.password = "Password must contain at least one uppercase letter.";
      } else if (!/[a-z]/.test(pwd)) {
        next.password = "Password must contain at least one lowercase letter.";
      } else if (!/[0-9]/.test(pwd)) {
        next.password = "Password must contain at least one number.";
      } else if (!/[^A-Za-z0-9]/.test(pwd)) {
        next.password = "Password must contain at least one special character.";
      }
    }

    setFormErrors(next);
    return Object.keys(next).length === 0;
  };

  const getPayload = () => ({
    name: name.value.trim(),
    email: email.value.trim(),
    phone: phone.value.trim() || undefined,
    role: role.value,
    preferredLocation: preferredLocation.value || undefined,
    isActive: normalizeBool(isActive.value),
    isEmailVerified: normalizeBool(isEmailVerified.value),
    ...(editingStaff ? {} : { password: password.value }),
  });

  const openCreate = () => {
    resetForm();
    setEditingStaff(null);
    setShowFormModal(true);
  };

  const openEdit = (item) => {
    setEditingStaff(item);
    hydrateForm(item);
    setShowFormModal(true);
  };

  const openDelete = (item) => {
    setDeletingStaff(item);
    setShowDeleteModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setSaving(true);
      const payload = getPayload();
      const id = getStaffId(editingStaff);

      if (id) {
        const res = await api.put(`/users/${id}`, payload);
        toast.success(res?.data?.message || "Staff updated successfully.");
      } else {
        const res = await api.post("/users", payload);
        toast.success(res?.data?.message || "Staff created successfully.");
      }

      closeFormModal();
      fetchStaff(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save staff.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async (staffId, nextValue) => {
    try {
      setBusyId(staffId);
      const res = await api.patch(`/users/${staffId}/status`, {
        isActive: Boolean(nextValue),
      });
      toast.success(res?.data?.message || "Staff status updated.");
      fetchStaff(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update staff.");
    } finally {
      setBusyId("");
    }
  };

  const handleDelete = async () => {
    const id = getStaffId(deletingStaff);
    if (!id) return;

    try {
      const res = await api.delete(`/users/${id}`);
      toast.success(res?.data?.message || "Staff deleted successfully.");
      closeDeleteModal();
      fetchStaff(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete staff.");
    }
  };

  const stats = useMemo(
    () => ({
      total: staffList.length,
      active: staffList.filter((u) => normalizeBool(u.isActive)).length,
      inactive: staffList.filter((u) => !normalizeBool(u.isActive)).length,
      verified: staffList.filter((u) => normalizeBool(u.isEmailVerified))
        .length,
    }),
    [staffList],
  );

  const canEditRow = () => isAdmin;
  const canDeleteRow = (item) => isAdmin && getStaffId(item) !== currentUserId;

  return (
    <section className="space-y-8 nm-fade-in">
      <div className={cardClass}>
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">
              System
            </p>
            <h1 className="mt-2 text-[32px] font-bold leading-none text-[var(--nm-text)]">
              Team
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-[var(--nm-text-muted)]">
              Manage team members — admins, doctors, technicians, and service
              personnel assigned to counters and branches.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <button
              type="button"
              onClick={() => fetchStaff(true)}
              className="nm-btn-secondary !h-12 !px-6 !rounded-full w-full sm:w-auto flex items-center justify-center gap-2"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={openCreate}
                className="nm-btn-primary !h-12 !px-6 !rounded-full w-full sm:w-auto flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Staff
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total"
            value={stats.total}
            subtitle="All staff members."
            icon={Stethoscope}
          />
          <StatCard
            title="Active"
            value={stats.active}
            subtitle="Currently active staff."
            icon={CheckCircle2}
          />
          <StatCard
            title="Inactive"
            value={stats.inactive}
            subtitle="Deactivated staff."
            icon={XCircle}
          />
          <StatCard
            title="Verified"
            value={stats.verified}
            subtitle="Email-verified accounts."
            icon={Mail}
          />
        </div>
      </div>

      <div className={cardClass}>
        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          placeholder="Search by name, email, phone..."
          filters={filterConfig}
          activeFilters={activeFilters}
          onFilterChange={setFilter}
          onClear={clearFilters}
          hasActiveFilters={hasActiveFilters}
          resultCount={resultCount}
        />

        {/* Mobile cards */}
        <div className="mt-6 md:hidden">
          {loading ? (
            <EmptyState text="Loading staff..." />
          ) : filteredData.length === 0 ? (
            <EmptyState text="No staff found." />
          ) : (
            <div className="space-y-4">
              {filteredData.map((item) => {
                const itemId = getStaffId(item);
                return (
                  <div
                    key={itemId}
                    className="nm-card p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="nm-circle-inset h-10 w-10 text-[var(--nm-text-muted)]">
                          <UserRound className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-base font-bold text-[var(--nm-text)]">
                            {item.name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[var(--nm-text-muted)] font-medium">
                            {item.email}
                            <span className={`ml-2 nm-badge font-semibold text-[9px] uppercase ${item.role === 'admin' ? 'nm-badge-danger' : 'nm-badge-accent'}`}>
                              {item.role}
                            </span>
                          </p>
                        </div>
                      </div>
                      <span
                        className={`nm-badge font-semibold text-xs ${
                          normalizeBool(item.isActive)
                            ? "nm-badge-success"
                            : "nm-badge-muted"
                        }`}
                      >
                        {normalizeBool(item.isActive) ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="nm-inset-sm p-4 rounded-[var(--nm-radius)] space-y-1.5 text-xs text-[var(--nm-text-muted)] font-medium">
                      <p className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-[var(--nm-accent-dark)]" />
                        {item.phone || "—"}
                      </p>
                      <p className="flex items-center gap-2">
                        {normalizeBool(item.isEmailVerified) ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--nm-success-dark)]" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-[var(--nm-text-light)]" />
                        )}
                        {normalizeBool(item.isEmailVerified)
                          ? "Email verified"
                          : "Email not verified"}
                      </p>
                    </div>

                    {(canEditRow(item) || canDeleteRow(item)) && (
                      <div className="grid grid-cols-2 gap-3 pt-2">
                        {canEditRow(item) && (
                          <button
                            type="button"
                            onClick={() =>
                              handleStatusUpdate(
                                itemId,
                                !normalizeBool(item.isActive),
                              )
                            }
                            disabled={busyId === itemId}
                            className="nm-btn-secondary !h-10 text-xs w-full"
                          >
                            {normalizeBool(item.isActive)
                              ? "Deactivate"
                              : "Activate"}
                          </button>
                        )}

                        {canEditRow(item) && (
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="nm-btn-secondary !h-10 text-xs w-full"
                          >
                            Edit
                          </button>
                        )}

                        {canDeleteRow(item) && (
                          <button
                            type="button"
                            onClick={() => openDelete(item)}
                            className="nm-btn-danger !h-10 text-xs col-span-2 w-full"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Desktop table */}
        <div className="mt-6 hidden md:block">
          <div className="nm-table-wrap">
            <table className="nm-table">
              <thead>
                <tr>
                  <th className="px-5 py-4 text-left">
                    Staff Member
                  </th>
                  <th className="px-5 py-4 text-left">
                    Phone
                  </th>
                  <th className="px-5 py-4 text-left">
                    Status
                  </th>
                  <th className="px-5 py-4 text-left">
                    Verified
                  </th>
                  <th className="px-5 py-4 text-right">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-12 text-center text-sm text-[var(--nm-text-muted)] font-medium"
                    >
                      Loading staff...
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-12 text-center text-sm text-[var(--nm-text-muted)] font-medium"
                    >
                      No staff found.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((item) => {
                    const itemId = getStaffId(item);
                    return (
                      <tr
                        key={itemId}
                        className="align-middle"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="nm-circle-inset h-10 w-10 text-[var(--nm-text-muted)]">
                              <UserRound className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="font-bold text-[var(--nm-text)]">
                                {item.name}
                              </p>
                              <p className="text-xs text-[var(--nm-text-muted)] font-medium">
                                {item.email}
                                <span className={`ml-2 nm-badge font-semibold text-[9px] uppercase ${item.role === 'admin' ? 'nm-badge-danger' : 'nm-badge-accent'}`}>
                                  {item.role}
                                </span>
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold text-[var(--nm-text)]">
                            {item.phone || "—"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <span
                              className={`nm-badge font-semibold text-xs ${
                                normalizeBool(item.isActive)
                                  ? "nm-badge-success"
                                  : "nm-badge-muted"
                              }`}
                            >
                              {normalizeBool(item.isActive)
                                ? "Active"
                                : "Inactive"}
                            </span>

                            {canEditRow(item) && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleStatusUpdate(
                                    itemId,
                                    !normalizeBool(item.isActive),
                                  )
                                }
                                disabled={busyId === itemId}
                                className="nm-btn-secondary !h-9 !px-3 !py-0 !rounded-full text-xs"
                              >
                                {busyId === itemId
                                  ? "Updating..."
                                  : normalizeBool(item.isActive)
                                    ? "Deactivate"
                                    : "Activate"}
                              </button>
                            )}
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          {normalizeBool(item.isEmailVerified) ? (
                            <div className="flex items-center gap-2 text-[var(--nm-success-dark)]">
                              <CheckCircle2 className="h-4 w-4" />
                              <span className="text-sm font-semibold">
                                Verified
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 text-[var(--nm-text-muted)] font-medium">
                              <XCircle className="h-4 w-4" />
                              <span className="text-sm">
                                Not verified
                              </span>
                            </div>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            {canEditRow(item) && (
                              <button
                                type="button"
                                onClick={() => openEdit(item)}
                                className="nm-btn-secondary !h-9 !px-3 !py-0 !rounded-full text-xs flex items-center gap-1.5"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </button>
                            )}

                            {canDeleteRow(item) && (
                              <button
                                type="button"
                                onClick={() => openDelete(item)}
                                className="nm-btn-danger !h-9 !px-3 !py-0 !rounded-full text-xs flex items-center gap-1.5"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── Create / Edit Modal ── */}
      <Modal
        open={showFormModal}
        onClose={closeFormModal}
        title={editingStaff ? "Edit Staff" : "Add Staff"}
      >
        <form onSubmit={handleSave} className="space-y-5">
          <InputField
            label="Name *"
            {...name.bind}
            error={formErrors.name}
            placeholder="Dr. John Doe"
          />

          <InputField
            label="Email *"
            {...email.bind}
            error={formErrors.email}
            type="email"
            placeholder="john@clinic.com"
          />

          {!editingStaff ? (
            <InputField
              label="Password *"
              {...password.bind}
              error={formErrors.password}
              type="password"
              placeholder="Min. 8 characters"
            />
          ) : null}

          <InputField
            label="Phone"
            {...phone.bind}
            type="tel"
            placeholder="+91 98765 43210"
          />

          <SelectField
            label="Role *"
            options={["staff", "admin"]}
            optionLabels={["Staff", "Admin"]}
            {...role.bind}
          />

          <SelectField
            label="Preferred Branch"
            placeholder="— Select branch —"
            options={branches.map((b) => b._id)}
            optionLabels={branches.map((b) => b.name)}
            {...preferredLocation.bind}
          />

          <div className="space-y-3 pt-2">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={normalizeBool(isActive.value)}
                onChange={(e) => isActive.setValue(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-400"
              />
              <span className="text-sm font-semibold text-[var(--nm-text-muted)]">
                Account is active
              </span>
            </label>

            <br />

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={normalizeBool(isEmailVerified.value)}
                onChange={(e) => isEmailVerified.setValue(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-400"
              />
              <span className="text-sm font-semibold text-[var(--nm-text-muted)]">
                Mark email as verified
              </span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-[rgba(163,177,198,0.3)]">
            <button
              type="button"
              onClick={closeFormModal}
              className="nm-btn-secondary h-11 px-6 rounded-full"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="nm-btn-primary h-11 px-6 rounded-full"
            >
              {saving
                ? editingStaff
                  ? "Updating..."
                  : "Creating..."
                : editingStaff
                  ? "Update Staff"
                  : "Add Staff"}
            </button>
          </div>
        </form>
      </Modal>

      {/* ── Delete Modal ── */}
      <Modal
        open={showDeleteModal}
        onClose={closeDeleteModal}
        title="Delete Staff"
        size="sm"
      >
        <p className="text-sm text-[var(--nm-text-muted)] font-medium">
          This will permanently remove{" "}
          <strong className="text-[var(--nm-text)]">
            {deletingStaff?.name || "this staff member"}
          </strong>{" "}
          from the system. This action cannot be undone.
        </p>

        <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-[rgba(163,177,198,0.3)]">
          <button
            type="button"
            onClick={closeDeleteModal}
            className="nm-btn-secondary h-11 px-6 rounded-full"
          >
            Cancel
          </button>

          <button
            type="button"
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

export default Staff;
