import React, { useEffect, useMemo, useState } from "react";
import UserBookings from "./UserBookings";
import {
  CalendarCheck,
  CheckCircle2,
  Clock3,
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
import {
  InputField,
  SelectField,
  TextAreaField,
} from "../components/FormFields";
import StatCard from "../components/StatCard";
import EmptyState from "../components/EmptyState";

const cardClass = "nm-card";
const APPT_STATUSES = ["pending", "confirmed", "cancelled", "visited"];

const fmt = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};


const splitDateTime = (iso) => {
  if (!iso) return { date: "", time: "" };
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const mi = pad(d.getMinutes());
  return {
    date: `${yyyy}-${mm}-${dd}`,
    time: `${hh}:${mi}`,
  };
};

const AdminAppointments = () => {
  const { role } = useAuth();

  const [appointments, setAppointments] = useState([]);
  const [branches, setBranches] = useState([]);
  const [services, setServices] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editingAppt, setEditingAppt] = useState(null);
  const [deletingAppt, setDeletingAppt] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [busyId, setBusyId] = useState("");

  const customer = useInput("");
  const branch = useInput("");
  const service = useInput("");
  const requestedDate = useInput("");
  const requestedTime = useInput("");
  const preferredStartDate = useInput("");
  const preferredStartTime = useInput("");
  const preferredEndDate = useInput("");
  const preferredEndTime = useInput("");
  const estimatedWaitMins = useInput("0");
  const isWalkIn = useInput("false");
  const notes = useInput("");
  const status = useInput("pending");
  const isConfirmed = useInput("false");

  const canManage = role === "admin";
  const canSelectCustomer = role === "admin";

  const filterConfig = useMemo(
    () => [
      { key: "status", label: "Status", options: APPT_STATUSES },
      {
        key: "branch._id",
        label: "Branch",
        options: branches.map((b) => b._id),
        optionLabels: branches.map((b) => b.name),
      },
    ],
    [branches],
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
  } = useSearchFilter(appointments, {
    searchKeys: ["user.name", "branch.name", "service.name", "notes", "status"],
    filters: filterConfig,
  });

  const resetForm = () => {
    customer.setValue("");
    branch.setValue("");
    service.setValue("");
    requestedDate.setValue("");
    requestedTime.setValue("");
    preferredStartDate.setValue("");
    preferredStartTime.setValue("");
    preferredEndDate.setValue("");
    preferredEndTime.setValue("");
    estimatedWaitMins.setValue("0");
    isWalkIn.setValue("false");
    notes.setValue("");
    status.setValue("pending");
    isConfirmed.setValue("false");
    setEditingAppt(null);
    setFormErrors({});
  };

  const hydrateForm = (a) => {
    customer.setValue(a.user?._id || a.user || "");
    branch.setValue(a.branch?._id || a.branch || "");
    service.setValue(a.service?._id || a.service || "");
    
    const req = splitDateTime(a.requestedAt);
    requestedDate.setValue(req.date);
    requestedTime.setValue(req.time);

    const start = splitDateTime(a.preferredSlotStartTime);
    preferredStartDate.setValue(start.date);
    preferredStartTime.setValue(start.time);

    const end = splitDateTime(a.preferredSlotEndTime);
    preferredEndDate.setValue(end.date);
    preferredEndTime.setValue(end.time);

    estimatedWaitMins.setValue(String(a.estimatedWaitMins ?? 0));
    isWalkIn.setValue(String(a.isWalkIn === true));
    notes.setValue(a.notes || "");
    status.setValue(a.status || "pending");
    isConfirmed.setValue(String(a.isConfirmed === true));
  };

  const fetchAll = async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);

      const requests = [
        api.get("/appointments?isWalkIn=false"),
        api.get("/branches"),
        api.get("/services"),
      ];

      if (canSelectCustomer) {
        requests.push(api.get("/users"));
      }

      const [aRes, bRes, sRes, uRes] = await Promise.all(requests);

      const apptData = aRes?.data?.appointments ?? aRes?.data ?? [];
      const branchData = bRes?.data?.branches ?? bRes?.data ?? [];
      const serviceData = sRes?.data?.services ?? sRes?.data ?? [];
      const userData = uRes?.data?.users ?? uRes?.data ?? [];

      setAppointments(Array.isArray(apptData) ? apptData : []);
      setBranches(Array.isArray(branchData) ? branchData : []);
      setServices(Array.isArray(serviceData) ? serviceData : []);
      setUsers(Array.isArray(userData) ? userData : []);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to fetch appointments.",
      );
      setAppointments([]);
      setBranches([]);
      setServices([]);
      setUsers([]);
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
    if (canSelectCustomer && !customer.value)
      next.customer = "Customer is required.";
    if (!requestedDate.value || !requestedTime.value)
      next.requestedAt = "Requested date and time are required.";
    if (!preferredStartDate.value || !preferredStartTime.value) {
      next.preferredSlotStartTime = "Preferred start date and time are required.";
    }
    if (!preferredEndDate.value || !preferredEndTime.value) {
      next.preferredSlotEndTime = "Preferred end date and time are required.";
    }
    if (preferredStartDate.value && preferredStartTime.value && preferredEndDate.value && preferredEndTime.value) {
      const start = new Date(`${preferredStartDate.value}T${preferredStartTime.value}`);
      const end = new Date(`${preferredEndDate.value}T${preferredEndTime.value}`);
      if (end <= start) {
        next.preferredSlotEndTime = "Preferred end time must be after preferred start time.";
      }
    }
    if (!branch.value) next.branch = "Branch is required.";
    if (!service.value) next.service = "Service is required.";
    setFormErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setSaving(true);

      const payload = {
        branch: branch.value,
        service: service.value,
        requestedAt: `${requestedDate.value}T${requestedTime.value}`,
        preferredSlotStartTime: `${preferredStartDate.value}T${preferredStartTime.value}`,
        preferredSlotEndTime: `${preferredEndDate.value}T${preferredEndTime.value}`,
        estimatedWaitMins: Number(estimatedWaitMins.value) || 0,
        isWalkIn: isWalkIn.value === "true",
        notes: notes.value.trim(),
        status: status.value,
        isConfirmed: isConfirmed.value === "true",
      };

      if (canSelectCustomer && customer.value) {
        payload.user = customer.value;
      }

      if (editingAppt?._id) {
        const res = await api.put(`/appointments/${editingAppt._id}`, payload);
        toast.success(res?.data?.message || "Appointment updated.");
      } else {
        const res = await api.post("/appointments", payload);
        toast.success(res?.data?.message || "Appointment booked.");
      }

      setShowFormModal(false);
      resetForm();
      fetchAll(true);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to save appointment.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (appt, nextStatus) => {
    try {
      setBusyId(appt._id);
      const res = await api.patch(`/appointments/${appt._id}/status`, {
        status: nextStatus,
      });
      toast.success(res?.data?.message || "Status updated.");
      fetchAll(true);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update status.");
    } finally {
      setBusyId("");
    }
  };

  const handleDelete = async () => {
    if (!deletingAppt?._id) return;
    try {
      const res = await api.delete(`/appointments/${deletingAppt._id}`);
      toast.success(res?.data?.message || "Appointment deleted.");
      setDeletingAppt(null);
      setShowDeleteModal(false);
      fetchAll(true);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to delete appointment.",
      );
    }
  };

  const stats = useMemo(
    () => ({
      total: appointments.length,
      pending: appointments.filter((a) => a.status === "pending").length,
      confirmed: appointments.filter((a) => a.status === "confirmed").length,
      visited: appointments.filter((a) => a.status === "visited").length,
    }),
    [appointments],
  );

  const statusBadge = (val) => {
    const base = "nm-badge";
    if (val === "confirmed") return `${base} nm-badge-success`;
    if (val === "pending") return `${base} nm-badge-muted`;
    if (val === "visited") return `${base} nm-badge-accent`;
    return `${base} nm-badge-danger`;
  };

  const activeAppointment = useMemo(() => {
    return appointments.find(
      (a) =>
        a.token &&
        !["visited", "cancelled"].includes(a.status) &&
        (typeof a.token === "object"
          ? !["served", "cancelled", "no_show"].includes(a.token.status)
          : true)
    );
  }, [appointments]);

  return (
    <section className="space-y-6">
      <div className={cardClass}>
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">
              Queue Management
            </p>
            <h1 className="mt-2 text-[32px] font-bold leading-none text-[var(--nm-text)]">
              {role === "user" ? "My Appointments" : "Appointments"}
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-[var(--nm-text-muted)]">
              {role === "admin"
                ? "Schedule and manage customer appointments — confirm, cancel, or mark as visited."
                : "View and manage your upcoming appointments."}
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
            <button
              onClick={() => {
                resetForm();
                setShowFormModal(true);
              }}
              className="nm-btn-primary !h-12 !px-6 !rounded-full w-full sm:w-auto flex items-center justify-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Book Appointment
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total"
            value={stats.total}
            subtitle="All appointments"
            icon={CalendarCheck}
          />
          <StatCard
            title="Pending"
            value={stats.pending}
            subtitle="Awaiting confirmation"
            icon={Clock3}
          />
          <StatCard
            title="Confirmed"
            value={stats.confirmed}
            subtitle="Confirmed appointments"
            icon={CheckCircle2}
          />
          <StatCard
            title="Visited"
            value={stats.visited}
            subtitle="Completed visits"
            icon={CalendarCheck}
          />
        </div>
      </div>

      <div className={cardClass}>
        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          placeholder="Search by customer, branch, service, notes..."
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
                    "Scheduled At",
                    "Status",
                    "Token",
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
                      Loading appointments...
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center text-sm text-[var(--nm-text-muted)]"
                    >
                      No appointments found.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((a) => (
                    <tr key={a._id} className="align-middle">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[var(--nm-text)]">
                          {a.user?.name || "Guest"}
                        </p>
                        <p className="text-xs text-[var(--nm-text-muted)]">
                          {a.user?.phone || a.user?.email || "—"}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-[var(--nm-text)]">
                          {a.branch?.name || "—"}
                        </p>
                        <p className="text-xs text-[var(--nm-text-muted)]">
                          {a.service?.name || "—"}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-[var(--nm-text)]">
                          {fmt(a.preferredSlotStartTime)}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-2">
                          <div>
                            <span className={statusBadge(a.status)}>
                              {a.status}
                            </span>
                          </div>
                          {canManage && (
                            <select
                              value={a.status}
                              onChange={(e) =>
                                handleStatusChange(a, e.target.value)
                              }
                              disabled={busyId === a._id}
                              className="block h-9 nm-select px-3 text-xs w-28"
                            >
                              {APPT_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        {a.token ? (
                          <>
                            <p className="text-lg font-semibold text-[var(--nm-text)]">
                              #
                              {typeof a.token === "object"
                                ? a.token.tokenNo
                                : a.token}
                            </p>
                            {a.automationStatus && (
                              <p className="mt-1 text-xs capitalize text-[var(--nm-text-muted)]">
                                {a.automationStatus}
                              </p>
                            )}
                          </>
                        ) : (
                          <span className="text-sm text-[var(--nm-text-muted)]">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          {canManage && (
                            <button
                              onClick={() => {
                                setEditingAppt(a);
                                hydrateForm(a);
                                setShowFormModal(true);
                              }}
                              className="nm-btn-secondary h-9 px-3 text-xs"
                            >
                              <Pencil className="h-3.5 w-3.5" /> Edit
                            </button>
                          )}
                          {role === "admin" && (
                            <button
                              onClick={() => {
                                setDeletingAppt(a);
                                setShowDeleteModal(true);
                              }}
                              className="nm-btn-danger h-9 px-3 text-xs"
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
            <EmptyState text="Loading appointments..." />
          ) : filteredData.length === 0 ? (
            <EmptyState text="No appointments found." />
          ) : (
            filteredData.map((a) => (
              <div key={a._id} className="nm-raised-sm p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[var(--nm-text)]">
                      {a.user?.name || "Guest"}
                    </p>
                    <p className="text-xs text-[var(--nm-text-muted)]">
                      {a.branch?.name || "—"} · {a.service?.name || "—"}
                    </p>
                  </div>
                  <span className={statusBadge(a.status)}>{a.status}</span>
                </div>

                {a.token && (
                  <p className="mt-2 text-xl font-semibold text-[var(--nm-text)]">
                    #{typeof a.token === "object" ? a.token.tokenNo : a.token}
                  </p>
                )}

                <p className="mt-1 text-xs text-[var(--nm-text-muted)]">
                  {fmt(a.preferredSlotStartTime)}
                </p>
                {a.notes && (
                  <p className="mt-1 text-sm text-[var(--nm-text-muted)]">{a.notes}</p>
                )}
                {canManage && (
                  <div className="mt-4 grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={() => {
                        setEditingAppt(a);
                        hydrateForm(a);
                        setShowFormModal(true);
                      }}
                      className="nm-btn-secondary h-9 text-xs"
                    >
                      Edit
                    </button>
                    {role === "admin" && (
                      <button
                        onClick={() => {
                          setDeletingAppt(a);
                          setShowDeleteModal(true);
                        }}
                        className="nm-btn-danger h-9 text-xs"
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
        title={editingAppt ? "Edit Appointment" : "Book Appointment"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {canSelectCustomer && (
            <SelectField
              label="Customer *"
              placeholder="— Select customer —"
              options={users.map((u) => u._id)}
              optionLabels={users.map(
                (u) =>
                  `${u.name}${
                    u.phone ? ` (${u.phone})` : u.email ? ` (${u.email})` : ""
                  }`,
              )}
              {...customer.bind}
              error={formErrors.customer}
            />
          )}

          <SelectField
            label="Branch *"
            placeholder="— Select branch —"
            options={branches.map((b) => b._id)}
            optionLabels={branches.map((b) => b.name)}
            {...branch.bind}
            error={formErrors.branch}
          />
          <SelectField
            label="Service *"
            placeholder="— Select service —"
            options={services.map((s) => s._id)}
            optionLabels={services.map((s) => s.name)}
            {...service.bind}
            error={formErrors.service}
          />
          <div className="grid grid-cols-2 gap-3">
            <InputField
              label="Requested Date *"
              type="date"
              {...requestedDate.bind}
            />
            <InputField
              label="Requested Time *"
              type="time"
              {...requestedTime.bind}
            />
            {formErrors.requestedAt && (
              <p className="col-span-2 text-xs font-medium text-[var(--nm-danger)]">{formErrors.requestedAt}</p>
            )}
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <InputField
              label="Preferred Start Date *"
              type="date"
              {...preferredStartDate.bind}
            />
            <InputField
              label="Preferred Start Time *"
              type="time"
              {...preferredStartTime.bind}
            />
            {formErrors.preferredSlotStartTime && (
              <p className="col-span-2 text-xs font-medium text-[var(--nm-danger)]">{formErrors.preferredSlotStartTime}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <InputField
              label="Preferred End Date *"
              type="date"
              {...preferredEndDate.bind}
            />
            <InputField
              label="Preferred End Time *"
              type="time"
              {...preferredEndTime.bind}
            />
            {formErrors.preferredSlotEndTime && (
              <p className="col-span-2 text-xs font-medium text-[var(--nm-danger)]">{formErrors.preferredSlotEndTime}</p>
            )}
          </div>
          <InputField
            label="Estimated Wait (mins)"
            type="number"
            min="0"
            {...estimatedWaitMins.bind}
          />
          <SelectField
            label="Walk In"
            options={["true", "false"]}
            optionLabels={["Yes", "No"]}
            {...isWalkIn.bind}
          />
          <TextAreaField
            label="Notes"
            placeholder="Additional notes..."
            {...notes.bind}
          />
          {canManage && editingAppt && (
            <>
              <SelectField
                label="Status"
                options={APPT_STATUSES}
                {...status.bind}
              />
              <SelectField
                label="Confirmed"
                options={["true", "false"]}
                optionLabels={["Yes", "No"]}
                {...isConfirmed.bind}
              />
            </>
          )}
          <div className="flex justify-end gap-3 pt-4 border-t border-dashed border-[var(--nm-shadow-dark)]/40">
            <button
              type="button"
              onClick={() => {
                setShowFormModal(false);
                resetForm();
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
              {saving
                ? "Saving..."
                : editingAppt
                  ? "Update"
                  : "Book Appointment"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeletingAppt(null);
        }}
        title="Delete Appointment"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--nm-text-muted)]">
            Delete this appointment? This cannot be undone.
          </p>
          <div className="flex justify-end gap-3 pt-4 border-t border-dashed border-[var(--nm-shadow-dark)]/40">
            <button
              onClick={() => {
                setShowDeleteModal(false);
                setDeletingAppt(null);
              }}
              className="nm-btn-secondary h-11 px-6 font-medium"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              className="nm-btn-danger h-11 px-6 font-medium"
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
};

const Appointments = () => {
  const { role } = useAuth();
  if (role === "admin") return <AdminAppointments />;
  return <UserBookings />;
};

export default Appointments;
