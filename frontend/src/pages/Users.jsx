import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Mail,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  UserRound,
  Users as UsersIcon,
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

const ROLE_OPTIONS = ["admin", "staff", "user"];
const cardClass = "nm-card";

const normalizeBool = (v) => {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") return v === "true";
  return false;
};

const getUserId = (user) => user?._id || user?.id || "";

const Users = () => {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [showFormModal, setShowFormModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [editingUser, setEditingUser] = useState(null);
  const [deletingUser, setDeletingUser] = useState(null);

  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [busyId, setBusyId] = useState("");

  const name = useInput("");
  const email = useInput("");
  const password = useInput("");
  const phone = useInput("");
  const role = useInput("user");
  const isActive = useInput(true);
  const isEmailVerified = useInput(false);

  const currentUserId = getUserId(currentUser);
  const isAdmin = currentUser?.role === "admin";
  const canWrite = isAdmin;

  const canEditRow = () => canWrite;
  const canDeleteRow = (item) => isAdmin && getUserId(item) !== currentUserId;

  const filterConfig = useMemo(
    () => [
      { key: "isActive", label: "Active", type: "bool", options: ["true", "false"], optionLabels: ["Yes", "No"] },
      { key: "role", label: "Role", type: "select", options: ROLE_OPTIONS },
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
  } = useSearchFilter(users, {
    searchKeys: ["name", "email", "phone", "role"],
    filters: filterConfig,
  });

  const resetForm = () => {
    name.setValue("");
    email.setValue("");
    password.setValue("");
    phone.setValue("");
    role.setValue("user");
    isActive.setValue(true);
    isEmailVerified.setValue(false);
    setEditingUser(null);
    setFormErrors({});
  };

  const hydrateForm = (user) => {
    name.setValue(user?.name || "");
    email.setValue(user?.email || "");
    password.setValue("");
    phone.setValue(user?.phone || "");
    role.setValue(user?.role || "user");
    isActive.setValue(normalizeBool(user?.isActive));
    isEmailVerified.setValue(normalizeBool(user?.isEmailVerified));
    setFormErrors({});
  };

  const closeFormModal = () => {
    setShowFormModal(false);
    setEditingUser(null);
    resetForm();
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setDeletingUser(null);
  };

  const fetchUsers = async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);

      const res = await api.get("/users", { params: { page: 1, limit: 100 } });
      const data = res?.data?.users ?? res?.data ?? [];
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to fetch users.");
      setUsers([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchUsers();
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

    if (!editingUser?._id && !editingUser?.id) {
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
    isActive: normalizeBool(isActive.value),
    isEmailVerified: normalizeBool(isEmailVerified.value),
    ...(editingUser ? {} : { password: password.value }),
  });

  const openCreate = () => {
    resetForm();
    setEditingUser(null);
    setShowFormModal(true);
  };

  const openEdit = (item) => {
    setEditingUser(item);
    hydrateForm(item);
    setShowFormModal(true);
  };

  const openDelete = (item) => {
    setDeletingUser(item);
    setShowDeleteModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setSaving(true);
      const payload = getPayload();
      const id = getUserId(editingUser);

      if (id) {
        const res = await api.put(`/users/${id}`, payload);
        toast.success(res?.data?.message || "User updated successfully.");
      } else {
        const res = await api.post("/users", payload);
        toast.success(res?.data?.message || "User created successfully.");
      }

      closeFormModal();
      fetchUsers(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save user.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async (userId, nextValue) => {
    try {
      setBusyId(userId);
      const res = await api.patch(`/users/${userId}/status`, {
        isActive: Boolean(nextValue),
      });
      toast.success(res?.data?.message || "User status updated.");
      fetchUsers(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update user.");
    } finally {
      setBusyId("");
    }
  };

  const handleDelete = async () => {
    const id = getUserId(deletingUser);
    if (!id) return;

    try {
      const res = await api.delete(`/users/${id}`);
      toast.success(res?.data?.message || "User deleted successfully.");
      closeDeleteModal();
      fetchUsers(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete user.");
    }
  };

  const stats = useMemo(
    () => ({
      total: users.length,
      active: users.filter((u) => normalizeBool(u.isActive)).length,
      verified: users.filter((u) => normalizeBool(u.isEmailVerified)).length,
    }),
    [users],
  );

  const roleBadge = (value) => {
    if (value === "admin") return "nm-badge nm-badge-danger font-semibold text-xs";
    if (value === "staff") return "nm-badge nm-badge-accent font-semibold text-xs";
    return "nm-badge nm-badge-muted font-semibold text-xs";
  };

  return (
    <section className="space-y-8 nm-fade-in">
      <div className={cardClass}>
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">
              System
            </p>
            <h1 className="mt-2 text-[32px] font-bold leading-none text-[var(--nm-text)]">
              Users Record
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-[var(--nm-text-muted)]">
              Manage user accounts with active status and verification visibility.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <button
              type="button"
              onClick={() => fetchUsers(true)}
              className="nm-btn-secondary !h-12 !px-6 !rounded-full w-full sm:w-auto flex items-center justify-center gap-2"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </button>

            {canWrite && (
              <button
                type="button"
                onClick={openCreate}
                className="nm-btn-primary !h-12 !px-6 !rounded-full w-full sm:w-auto flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add User
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            title="Total"
            value={stats.total}
            subtitle="All user accounts."
            icon={UsersIcon}
          />
          <StatCard
            title="Active"
            value={stats.active}
            subtitle="Currently active users."
            icon={CheckCircle2}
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
          placeholder="Search by name, email, phone, role..."
          filters={filterConfig}
          activeFilters={activeFilters}
          onFilterChange={setFilter}
          onClear={clearFilters}
          hasActiveFilters={hasActiveFilters}
          resultCount={resultCount}
        />

        <div className="mt-5 md:hidden">
          {loading ? (
            <EmptyState text="Loading users..." />
          ) : filteredData.length === 0 ? (
            <EmptyState text="No users found." />
          ) : (
            <div className="space-y-4">
              {filteredData.map((item) => {
                const itemId = getUserId(item);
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
                            {currentUserId === itemId ? (
                              <span className="ml-1.5 text-xs font-normal text-[var(--nm-text-muted)]">
                                (you)
                              </span>
                            ) : null}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[var(--nm-text-muted)] font-medium">
                            {item.email}
                          </p>
                        </div>
                      </div>
                      <span className={roleBadge(item.role)}>{item.role}</span>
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
                            disabled={
                              busyId === itemId || currentUserId === itemId
                            }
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

        <div className="mt-6 hidden md:block">
          <div className="nm-table-wrap">
            <table className="nm-table">
              <thead>
                <tr>
                  <th className="px-5 py-4 text-left">
                    User
                  </th>
                  <th className="px-5 py-4 text-left">
                    Role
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
                      colSpan={6}
                      className="px-5 py-12 text-center text-sm text-[var(--nm-text-muted)] font-medium"
                    >
                      Loading users...
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center text-sm text-[var(--nm-text-muted)] font-medium"
                    >
                      No users found.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((item) => {
                    const itemId = getUserId(item);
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
                                {currentUserId === itemId ? (
                                  <span className="ml-1.5 text-xs font-normal text-[var(--nm-text-muted)]">
                                    (you)
                                  </span>
                                ) : null}
                              </p>
                              <p className="text-xs text-[var(--nm-text-muted)] font-medium">
                                {item.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span className={roleBadge(item.role)}>
                            {item.role}
                          </span>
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
                                disabled={
                                  busyId === itemId || currentUserId === itemId
                                }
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
                            <div className="flex items-center gap-2 text-[var(--nm-success-dark)] font-semibold">
                              <CheckCircle2 className="h-4 w-4" />
                              <span className="text-sm">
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

      <Modal
        open={showFormModal}
        onClose={closeFormModal}
        title={editingUser ? "Edit User" : "Create User"}
      >
        <form onSubmit={handleSave} className="space-y-5">
          <InputField
            label="Name"
            {...name.bind}
            error={formErrors.name}
            placeholder="John Doe"
          />

          <InputField
            label="Email"
            {...email.bind}
            error={formErrors.email}
            type="email"
            placeholder="john@example.com"
          />

          {!editingUser ? (
            <InputField
              label="Password"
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

          <SelectField label="Role" {...role.bind} options={ROLE_OPTIONS} />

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
                ? editingUser
                  ? "Updating..."
                  : "Creating..."
                : editingUser
                  ? "Update User"
                  : "Create User"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={showDeleteModal}
        onClose={closeDeleteModal}
        title="Delete User"
        size="sm"
      >
        <p className="text-sm text-[var(--nm-text-muted)] font-medium">
          This will permanently remove{" "}
          <strong className="text-[var(--nm-text)]">
            {deletingUser?.name || "this user"}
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

export default Users;
