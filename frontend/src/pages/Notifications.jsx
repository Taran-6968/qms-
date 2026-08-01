import React, { useEffect, useMemo, useState } from "react";
import {
  Bell,
  CheckCheck,
  Clock3,
  RefreshCw,
  Trash2,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import useSearchFilter from "../hooks/useSearchFilter";
import SearchFilterBar from "../components/SearchFilterBar";
import StatCard from "../components/StatCard";
import EmptyState from "../components/EmptyState";
import Modal from "../components/Modal";

const cardClass = "nm-card";

const fmt = (iso) => {
  if (!iso) return "";
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const normalizeNotification = (n) => ({
  ...n,
  isRead: typeof n?.isRead === "boolean" ? n.isRead : Boolean(n?.readAt),
  message: n?.message || n?.body || "",
});

const Notifications = () => {
  const { role } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const [selectedIds, setSelectedIds] = useState([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  const filterConfig = useMemo(
    () => [
      {
        key: "isRead",
        label: "Status",
        type: "bool",
        options: ["false", "true"],
        optionLabels: ["Unread", "Read"],
      },
    ],
    []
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
  } = useSearchFilter(notifications, {
    searchKeys: ["title", "message"],
    filters: filterConfig,
  });

  const fetchNotifications = async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);

      const res = await api.get("/notifications", {
        params: { page: 1, limit: 100 },
      });

      const list = res?.data?.notifications || res?.data || [];
      setNotifications(list.map(normalizeNotification));
      setSelectedIds([]); // clear selection on fetch
      setIsSelectionMode(false);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to fetch notifications."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      setBusyId(id);

      const res = await api.patch(`/notifications/${id}/read`);
      const updated = res?.data?.notification
        ? normalizeNotification(res.data.notification)
        : null;

      setNotifications((prev) =>
        prev.map((n) =>
          n._id === id
            ? updated || { ...n, isRead: true, readAt: new Date().toISOString() }
            : n
        )
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to mark as read.");
    } finally {
      setBusyId("");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      setMarkingAll(true);
      await api.patch("/notifications/read-all");

      setNotifications((prev) =>
        prev.map((n) => ({
          ...n,
          isRead: true,
          readAt: n.readAt || new Date().toISOString(),
        }))
      );

      toast.success("All notifications marked as read.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to mark all read.");
    } finally {
      setMarkingAll(false);
    }
  };

  const toggleSelection = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = (checked) => {
    if (checked) {
      setSelectedIds(filteredData.map((n) => n._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleDelete = async () => {
    try {
      if (isBulkDeleting) {
        if (selectedIds.length === 0) return;
        await api.post("/notifications/bulk-delete", { ids: selectedIds });
        setNotifications((prev) => prev.filter((n) => !selectedIds.includes(n._id)));
        setSelectedIds([]);
        setIsSelectionMode(false);
        toast.success(`${selectedIds.length} notifications deleted.`);
      } else {
        if (!deletingId) return;
        await api.delete(`/notifications/${deletingId}`);
        setNotifications((prev) => prev.filter((n) => n._id !== deletingId));
        toast.success("Notification deleted.");
        setSelectedIds((prev) => prev.filter(id => id !== deletingId));
      }
      setDeletingId(null);
      setIsBulkDeleting(false);
      setShowDeleteModal(false);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to delete notification(s)."
      );
    }
  };

  const stats = useMemo(
    () => ({
      total: notifications.length,
      unread: notifications.filter((n) => !n.isRead).length,
      read: notifications.filter((n) => n.isRead).length,
    }),
    [notifications]
  );

  const getNotificationIcon = (type, isRead) => {
    const cls = isRead ? "h-4 w-4 text-[var(--nm-text-muted)]" : "h-4 w-4 text-white";
    switch (type) {
      case "appointment_token_issued":
        return <Bell className={cls} />;
      case "appointment_missed":
        return <XCircle className={cls} />;
      case "appointment_reminder":
        return <Clock3 className={cls} />;
      default:
        return <Bell className={cls} />;
    }
  };

  const getNotificationTitle = (type, defaultTitle) => {
    switch (type) {
      case "appointment_token_issued":
        return "Token ready for appointment";
      case "appointment_missed":
        return "Appointment window ended";
      case "appointment_reminder":
        return "Appointment reminder";
      case "token_assigned":
        return defaultTitle || "Appointment update";
      case "queue_cancelled":
        return defaultTitle || "Appointment cancelled";
      case "queue_delayed":
        return defaultTitle || "Appointment updated";
      default:
        return defaultTitle || "Notification";
    }
  };

  return (
    <section className="space-y-6">
      <div className={cardClass}>
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--nm-text-muted)]">
              Queue Management
            </p>
            <h1 className="mt-2 text-[32px] font-medium leading-none text-[var(--nm-text)]">
              {role === "admin" ? "Notifications" : "My Notifications"}
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-[var(--nm-text-muted)]">
              Stay updated with queue alerts, appointment confirmations, and
              system messages.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row flex-wrap justify-end">
            {isSelectionMode ? (
              <>
                <button
                  onClick={() => {
                    setIsSelectionMode(false);
                    setSelectedIds([]);
                  }}
                  className="nm-btn-secondary !h-12 !px-6 !rounded-full w-full sm:w-auto flex items-center justify-center gap-2"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (selectedIds.length === 0) return toast.error("Select at least one notification.");
                    setIsBulkDeleting(true);
                    setShowDeleteModal(true);
                  }}
                  className="nm-btn-danger !h-12 !px-6 !rounded-full w-full sm:w-auto flex items-center justify-center gap-2"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete ({selectedIds.length})
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setIsSelectionMode(true)}
                  className="nm-btn-danger !h-12 !px-6 !rounded-full w-full sm:w-auto flex items-center justify-center gap-2"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
                <button
                  onClick={() => fetchNotifications(true)}
                  className="nm-btn-secondary !h-12 !px-6 !rounded-full w-full sm:w-auto flex items-center justify-center gap-2"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                  />
                  Refresh
                </button>
                {stats.unread > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    disabled={markingAll}
                    className="nm-btn-primary !h-12 !px-6 !rounded-full w-full sm:w-auto flex items-center justify-center gap-2"
                  >
                    <CheckCheck className="h-4 w-4" />
                    {markingAll ? "Marking..." : "Mark All Read"}
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <StatCard
            title="Total"
            value={stats.total}
            subtitle="All notifications"
            icon={Bell}
          />
          <StatCard
            title="Unread"
            value={stats.unread}
            subtitle="New notifications"
            icon={Bell}
          />
          <StatCard
            title="Read"
            value={stats.read}
            subtitle="Already seen"
            icon={CheckCheck}
          />
        </div>
      </div>

      <div className={cardClass}>
        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          placeholder="Search notifications..."
          filters={filterConfig}
          activeFilters={activeFilters}
          onFilterChange={setFilter}
          onClear={clearFilters}
          hasActiveFilters={hasActiveFilters}
          resultCount={resultCount}
        />

        <div className="mt-5 space-y-4">
          {filteredData.length > 0 && !loading && isSelectionMode && (
            <div className="flex items-center gap-3 px-2 pb-2 border-b border-[rgba(163,177,198,0.2)]">
              <input
                type="checkbox"
                id="selectAll"
                checked={filteredData.length > 0 && selectedIds.length === filteredData.length}
                onChange={(e) => toggleSelectAll(e.target.checked)}
                className="h-4 w-4 accent-[var(--nm-danger)] cursor-pointer shrink-0"
              />
              <label htmlFor="selectAll" className="text-sm font-bold text-[var(--nm-text-muted)] cursor-pointer select-none">
                Select All
              </label>
            </div>
          )}

          {loading ? (
            <EmptyState text="Loading notifications..." />
          ) : filteredData.length === 0 ? (
            <EmptyState text="No notifications found." />
          ) : (
            filteredData.map((n) => (
              <div
                key={n._id}
                className={`flex items-start gap-4 p-4 rounded-2xl transition nm-raised-sm ${
                  n.isRead
                    ? ""
                    : "ring-2 ring-[var(--nm-accent-glow)]"
                }`}
              >
                {isSelectionMode && (
                  <input 
                    type="checkbox"
                    checked={selectedIds.includes(n._id)}
                    onChange={() => toggleSelection(n._id)}
                    className="mt-3 h-4 w-4 accent-[var(--nm-danger)] cursor-pointer shrink-0"
                  />
                )}

                <div
                  className={`mt-0.5 shrink-0 ${
                    n.isRead ? "nm-circle-inset h-9 w-9 text-[var(--nm-text-muted)]" : "nm-circle-accent h-9 w-9"
                  }`}
                >
                  {getNotificationIcon(n.type, n.isRead)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className={`font-semibold ${
                        n.isRead ? "text-[var(--nm-text-muted)]" : "text-[var(--nm-text)]"
                      }`}
                    >
                      {getNotificationTitle(n.type, n.title)}
                    </p>
                    <span className="shrink-0 text-xs text-[var(--nm-text-muted)]">
                      {fmt(n.createdAt)}
                    </span>
                  </div>

                  {n.message && (
                    <p className="mt-1 text-sm text-[var(--nm-text-muted)]">{n.message}</p>
                  )}

                  <div className="mt-3 flex gap-2">
                    {!n.isRead && (
                      <button
                        onClick={() => handleMarkRead(n._id)}
                        disabled={busyId === n._id}
                        className="nm-btn-primary h-8 px-4 rounded-full text-xs font-semibold flex items-center justify-center gap-1"
                      >
                        <CheckCheck className="h-3 w-3" />
                        {busyId === n._id ? "Marking..." : "Mark read"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <Modal
        open={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeletingId(null);
          setIsBulkDeleting(false);
        }}
        title={isBulkDeleting ? "Delete Notifications" : "Delete Notification"}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--nm-text-muted)]">
            {isBulkDeleting
              ? `Are you sure you want to delete ${selectedIds.length} notifications? This cannot be undone.`
              : "Delete this notification? This cannot be undone."}
          </p>

          <div className="flex justify-end gap-3 pt-4 border-t border-dashed border-[var(--nm-shadow-dark)]/40">
            <button
              onClick={() => {
                setShowDeleteModal(false);
                setDeletingId(null);
                setIsBulkDeleting(false);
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

export default Notifications;