import Notification from "../models/Notification.model.js";

const canAccess = (notification, user) => {
  if (!notification || !user) return false;
  return (
    user.role === "admin" ||
    user.role === "staff" ||
    String(notification.user?._id || notification.user) === String(user._id)
  );
};

const serializeNotification = (notification) => {
  if (!notification) return notification;

  return {
    ...notification,
    isRead: Boolean(notification.readAt),
    message: notification.body,
  };
};

export const listNotifications = async (req, res) => {
  const { user, type, sentVia, isRead, page = 1, limit = 50, all } = req.query;

  const query = {};

  if (all === "true" && req.user.role !== "user") {
    if (user) query.user = user;
  } else {
    query.user = req.user.id;
  }

  if (type) query.type = type;
  if (sentVia) query.sentVia = sentVia;
  if (isRead === "true") query.readAt = { $ne: null };
  if (isRead === "false") query.readAt = null;

  const pageNumber = Math.max(Number(page) || 1, 1);
  const limitNumber = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const skip = (pageNumber - 1) * limitNumber;

  const [notifications, total] = await Promise.all([
    Notification.find(query)
      .populate("user", "name email")
      .populate("relatedToken", "tokenNo status")
      .populate("relatedAppointment", "requestedAt status")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber)
      .lean(),
    Notification.countDocuments(query),
  ]);

  return res.status(200).json({
    success: true,
    notifications: notifications.map(serializeNotification),
    pagination: {
      total,
      page: pageNumber,
      limit: limitNumber,
      pages: Math.ceil(total / limitNumber),
    },
  });
};

export const getNotification = async (req, res) => {
  const notification = await Notification.findById(req.params.id)
    .populate("user", "name email")
    .populate("relatedToken", "tokenNo status queuePosition")
    .populate("relatedAppointment", "requestedAt preferredSlotStartTime status")
    .lean();

  if (!notification) {
    return res
      .status(404)
      .json({ success: false, message: "Notification not found." });
  }

  if (!canAccess(notification, req.user)) {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }

  return res.status(200).json({
    success: true,
    notification: serializeNotification(notification),
  });
};

export const createNotification = async (req, res) => {
  const {
    user,
    title,
    body,
    type,
    relatedToken,
    relatedAppointment,
    sentVia,
    payload,
  } = req.body;

  if (!user || !title || !body || !type || !sentVia) {
    return res.status(400).json({
      success: false,
      message: "user, title, body, type and sentVia are required.",
    });
  }

  const notification = await Notification.create({
    user,
    title: String(title).trim(),
    body: String(body).trim(),
    type,
    relatedToken: relatedToken || undefined,
    relatedAppointment: relatedAppointment || undefined,
    sentVia,
    payload: payload || undefined,
  });

  const populatedNotification = await Notification.findById(notification._id)
    .populate("user", "name email")
    .populate("relatedToken", "tokenNo status")
    .populate("relatedAppointment", "requestedAt status")
    .lean();

  return res.status(201).json({
    success: true,
    message: "Notification created successfully.",
    notification: serializeNotification(populatedNotification),
  });
};

export const markAsRead = async (req, res) => {
  const notification = await Notification.findById(req.params.id);

  if (!notification) {
    return res
      .status(404)
      .json({ success: false, message: "Notification not found." });
  }

  if (!canAccess(notification, req.user)) {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }

  if (!notification.readAt) {
    notification.readAt = new Date();
    await notification.save();
  }

  const updatedNotification = await Notification.findById(notification._id)
    .populate("user", "name email")
    .populate("relatedToken", "tokenNo status")
    .populate("relatedAppointment", "requestedAt status")
    .lean();

  return res.status(200).json({
    success: true,
    message: "Notification marked as read.",
    notification: serializeNotification(updatedNotification),
  });
};

export const markAllAsRead = async (req, res) => {
  const query =
    req.user.role === "admin"
      ? { readAt: null }
      : { user: req.user.id, readAt: null };

  const now = new Date();
  const result = await Notification.updateMany(query, { $set: { readAt: now } });

  return res.status(200).json({
    success: true,
    message: "All notifications marked as read.",
    updatedCount: result.modifiedCount || 0,
  });
};

export const deleteNotification = async (req, res) => {
  const notification = await Notification.findById(req.params.id);

  if (!notification) {
    return res
      .status(404)
      .json({ success: false, message: "Notification not found." });
  }

  if (!canAccess(notification, req.user)) {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }

  await Notification.findByIdAndDelete(req.params.id);

  return res.status(200).json({
    success: true,
    message: "Notification deleted successfully.",
  });
};

export const bulkDeleteNotifications = async (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ success: false, message: "No notification IDs provided." });
  }

  const query = { _id: { $in: ids } };
  if (req.user.role !== "admin" && req.user.role !== "staff") {
    query.user = req.user.id;
  }

  const result = await Notification.deleteMany(query);

  return res.status(200).json({
    success: true,
    message: "Notifications deleted successfully.",
    deletedCount: result.deletedCount || 0,
  });
};