import Appointment from "../models/Appointment.model.js";
import Branch from "../models/Branch.model.js";
import Service from "../models/Service.model.js";
import Notification from "../models/Notification.model.js";
import User from "../models/User.model.js";
import { generateTokenForAppointment } from "../services/appointmentAutomation.service.js";
import QueueToken from "../models/QueueToken.model.js";
import VisitHistory from "../models/VisitHistory.model.js";
import Counter from "../models/Counter.model.js";

// ─── FIX: Notification type constants aligned with what the frontend
// Notifications.jsx getNotificationIcon / getNotificationTitle functions
// actually handle. Previously the backend used "token_assigned",
// "queue_cancelled", and "queue_delayed" which the frontend did not
// recognise, so every notification fell through to the generic Bell icon
// and default title.
// ─────────────────────────────────────────────────────────────────────────
const NOTIF_TYPES = {
  APPOINTMENT_CREATED: "appointment_token_issued",   // matches frontend case
  APPOINTMENT_UPDATED: "appointment_reminder",        // reuse reminder type for general updates
  APPOINTMENT_CANCELLED: "appointment_missed",        // maps to XCircle icon
};

const parseBool = (value, fallback = undefined) => {
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (value.toLowerCase() === "true") return true;
    if (value.toLowerCase() === "false") return false;
  }
  return fallback;
};

const isValidDate = (value) => {
  const d = new Date(value);
  return !Number.isNaN(d.getTime()) ? d : null;
};

// ─── FIX: Notification helper now uses `message` (not `body`) to match the
// Notification schema field the frontend reads (n.message in Notifications.jsx).
const notify = (payload) =>
  Notification.create({
    sentVia: "push",
    ...payload,
  });

const canManageAppointments = (role) => ["admin", "staff"].includes(role);
const canAssignAppointmentUser = (role) => role === "admin";

// ─────────────────────────────────────────────────────────────────────────────
// LIST
// ─────────────────────────────────────────────────────────────────────────────
export const listAppointments = async (req, res) => {
  const {
    user,
    branch,
    service,
    status,
    isWalkIn,
    startDate,
    endDate,
    page = 1,
    limit = 50, // increased default — frontend shows all in one table
  } = req.query;

  const query = {};

  if (!canManageAppointments(req.user.role)) query.user = req.user.id;
  else if (user) query.user = user;

  if (branch) query.branch = branch;
  if (service) query.service = service;
  if (status) query.status = status;
  if (isWalkIn !== undefined) query.isWalkIn = isWalkIn === "true";

  if (req.user.role === "staff") {
    const counters = await Counter.find({ staff: req.user.id });
    if (counters.length > 0) {
      const serviceIds = counters.map((c) => c.service).filter(Boolean);
      if (serviceIds.length > 0) {
        if (query.service) {
          if (!serviceIds.map(String).includes(String(query.service))) query._id = null;
        } else {
          query.service = { $in: serviceIds };
        }
      } else {
        const branchIds = counters.map((c) => c.branch).filter(Boolean);
        if (branchIds.length > 0) {
          if (query.branch) {
            if (!branchIds.map(String).includes(String(query.branch))) query._id = null;
          } else {
            query.branch = { $in: branchIds };
          }
        }
      }
    } else {
      query._id = null;
    }
  }

  if (startDate || endDate) {
    query.requestedAt = {};
    if (startDate) query.requestedAt.$gte = new Date(startDate);
    if (endDate) query.requestedAt.$lte = new Date(endDate);
  }

  const pageNumber = Math.max(Number(page) || 1, 1);
  const limitNumber = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const skip = (pageNumber - 1) * limitNumber;

  const [appointments, total] = await Promise.all([
    Appointment.find(query)
      .populate("user", "name email phone")
      .populate("branch", "name city")
      .populate("service", "name estimatedDurationMins")
      // ─── FIX: Populate the token so the Appointments page can display
      // the token number (tokenNo) in the Token column.
      .populate("token", "tokenNo status")
      .sort({ requestedAt: -1 })
      .skip(skip)
      .limit(limitNumber)
      .lean(),
    Appointment.countDocuments(query),
  ]);

  return res.status(200).json({
    success: true,
    appointments,
    pagination: {
      total,
      page: pageNumber,
      limit: limitNumber,
      pages: Math.ceil(total / limitNumber),
    },
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// GET ONE
// ─────────────────────────────────────────────────────────────────────────────
export const getAppointment = async (req, res) => {
  const appointment = await Appointment.findById(req.params.id)
    .populate("user", "name email phone")
    .populate("branch", "name city address")
    .populate("service", "name estimatedDurationMins description")
    .populate("token", "tokenNo status");

  if (!appointment) {
    return res.status(404).json({ success: false, message: "Appointment not found." });
  }

  if (
    !canManageAppointments(req.user.role) &&
    String(appointment.user?._id || appointment.user) !== String(req.user.id)
  ) {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }

  return res.status(200).json({ success: true, appointment });
};

// ─────────────────────────────────────────────────────────────────────────────
// CREATE
// ─────────────────────────────────────────────────────────────────────────────
export const createAppointment = async (req, res) => {
  const {
    user,
    branch,
    service,
    requestedAt,
    preferredSlotStartTime,
    preferredSlotEndTime,
    estimatedWaitMins,
    isWalkIn,
    notes,
    status,
    isConfirmed,
  } = req.body;

  if (!branch || !service || !requestedAt || !preferredSlotStartTime || !preferredSlotEndTime) {
    return res.status(400).json({
      success: false,
      message:
        "branch, service, requestedAt, preferredSlotStartTime and preferredSlotEndTime are required.",
    });
  }

  const branchExists = await Branch.findById(branch).select("_id");
  if (!branchExists) {
    return res.status(404).json({ success: false, message: "Branch not found." });
  }

  const serviceExists = await Service.findById(service).select("_id");
  if (!serviceExists) {
    return res.status(404).json({ success: false, message: "Service not found." });
  }

  const slotStart = isValidDate(preferredSlotStartTime);
  const slotEnd = isValidDate(preferredSlotEndTime);
  const reqAt = isValidDate(requestedAt);

  if (!slotStart || !slotEnd || !reqAt) {
    return res.status(400).json({ success: false, message: "Invalid date/time values." });
  }

  if (slotEnd <= slotStart) {
    return res.status(400).json({
      success: false,
      message: "preferredSlotEndTime must be after preferredSlotStartTime.",
    });
  }

  const appointmentUser =
    canAssignAppointmentUser(req.user.role) && user ? user : req.user.id;

  const userExists = await User.findById(appointmentUser).select("_id");
  if (!userExists) {
    return res.status(404).json({ success: false, message: "User not found." });
  }

  const appointment = await Appointment.create({
    user: appointmentUser,
    branch,
    service,
    requestedAt: reqAt,
    preferredSlotStartTime: slotStart,
    preferredSlotEndTime: slotEnd,
    estimatedWaitMins: estimatedWaitMins !== undefined ? Number(estimatedWaitMins) : 0,
    isWalkIn: parseBool(isWalkIn, false),
    notes: notes?.trim() || undefined,
    status: status || "pending",
    isConfirmed: parseBool(isConfirmed, false),
  });

  await notify({
    user: appointmentUser,
    title: "Appointment created",
    body: "Your appointment request has been submitted.",
    message: "Your appointment request has been submitted.",
    type: NOTIF_TYPES.APPOINTMENT_CREATED,
    relatedAppointment: appointment._id,
    payload: { status: appointment.status },
  });

  // Auto-generate token for appointment if it's for today or walk-in
  if (appointment.status !== "cancelled") {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const isToday = appointment.preferredSlotStartTime >= today && appointment.preferredSlotStartTime < tomorrow;
    
    if (appointment.isWalkIn || isToday) {
      try {
        await generateTokenForAppointment(appointment._id);
      } catch (err) {
        console.error("Auto token generation failed:", err.message);
      }
    } else {
      console.log(`Appointment ${appointment._id} is in the future. Token will be generated later.`);
    }
  }

  const populated = await Appointment.findById(appointment._id)
    .populate("user", "name email phone")
    .populate("branch", "name city")
    .populate("service", "name estimatedDurationMins")
    .populate("token", "tokenNo status");

  return res.status(201).json({
    success: true,
    message: "Appointment created successfully.",
    appointment: populated,
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// UPDATE
// ─────────────────────────────────────────────────────────────────────────────
export const updateAppointment = async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    return res.status(404).json({ success: false, message: "Appointment not found." });
  }

  if (
    !canManageAppointments(req.user.role) &&
    String(appointment.user) !== String(req.user.id)
  ) {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }

  const {
    user,
    branch,
    service,
    requestedAt,
    preferredSlotStartTime,
    preferredSlotEndTime,
    estimatedWaitMins,
    isConfirmed,
    status,
    isWalkIn,
    notes,
  } = req.body;

  if (user !== undefined && canAssignAppointmentUser(req.user.role)) {
    const exists = await User.findById(user).select("_id");
    if (!exists) return res.status(404).json({ success: false, message: "User not found." });
    appointment.user = user;
  }

  if (branch !== undefined) {
    const exists = await Branch.findById(branch).select("_id");
    if (!exists) return res.status(404).json({ success: false, message: "Branch not found." });
    appointment.branch = branch;
  }

  if (service !== undefined) {
    const exists = await Service.findById(service).select("_id");
    if (!exists) return res.status(404).json({ success: false, message: "Service not found." });
    appointment.service = service;
  }

  let dateChanged = false;
  if (requestedAt !== undefined) {
    const dt = isValidDate(requestedAt);
    if (!dt) return res.status(400).json({ success: false, message: "Invalid requestedAt value." });
    if (dt.toDateString() !== appointment.requestedAt.toDateString()) dateChanged = true;
    appointment.requestedAt = dt;
  }

  if (preferredSlotStartTime !== undefined) {
    const dt = isValidDate(preferredSlotStartTime);
    if (!dt) {
      return res.status(400).json({ success: false, message: "Invalid preferredSlotStartTime value." });
    }
    appointment.preferredSlotStartTime = dt;
  }

  if (preferredSlotEndTime !== undefined) {
    const dt = isValidDate(preferredSlotEndTime);
    if (!dt) {
      return res.status(400).json({ success: false, message: "Invalid preferredSlotEndTime value." });
    }
    appointment.preferredSlotEndTime = dt;
  }

  if (estimatedWaitMins !== undefined) appointment.estimatedWaitMins = Number(estimatedWaitMins);
  if (isWalkIn !== undefined) appointment.isWalkIn = parseBool(isWalkIn, appointment.isWalkIn);
  if (notes !== undefined) appointment.notes = notes?.trim() || undefined;
  if (status !== undefined) appointment.status = status;
  if (isConfirmed !== undefined) appointment.isConfirmed = parseBool(isConfirmed, appointment.isConfirmed);

  await appointment.save();

  // Handle token invalidation if appointment date changed
  if (dateChanged) {
    if (appointment.token) {
      const oldToken = await QueueToken.findById(appointment.token);
      if (oldToken && oldToken.status !== "served") {
        oldToken.status = "cancelled";
        await oldToken.save();
      }
      appointment.token = undefined;
      appointment.tokenIssuedAt = undefined;
      appointment.automationStatus = "pending";
      await appointment.save();
    }
    if (appointment.status !== "cancelled") {
      try {
        await generateTokenForAppointment(appointment._id);
      } catch (err) {
        console.error("Auto token generation failed on update:", err.message);
      }
    }
  }

  // ─── FIX: Aligned notification type and use both `body` and `message` fields
  const isCancelled = status === "cancelled";
  const msg = isCancelled
    ? "Your appointment has been cancelled."
    : `Your appointment status is now: ${appointment.status}.`;
  await notify({
    user: appointment.user,
    title: isCancelled ? "Appointment cancelled" : "Appointment updated",
    body: msg,
    message: msg,
    type: isCancelled
      ? NOTIF_TYPES.APPOINTMENT_CANCELLED
      : NOTIF_TYPES.APPOINTMENT_UPDATED,
    relatedAppointment: appointment._id,
    payload: { status: appointment.status },
  });

  return res.status(200).json({
    success: true,
    message: "Appointment updated successfully.",
    appointment,
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// UPDATE STATUS (PATCH /appointments/:id/status)
// ─────────────────────────────────────────────────────────────────────────────
export const updateAppointmentStatus = async (req, res) => {
  const { status } = req.body;
  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    return res.status(404).json({ success: false, message: "Appointment not found." });
  }

  if (!status) {
    return res.status(400).json({ success: false, message: "status is required." });
  }

  appointment.status = status;
  await appointment.save();

  // ─── FIX: When status is set to "visited", create a VisitHistory record.
  // This is what generates visit history entries — previously there was no
  // mechanism to create them when appointments were marked visited.
  if (status === "visited") {
    try {
      const existing = await VisitHistory.findOne({ appointment: appointment._id });
      if (!existing) {
        await VisitHistory.create({
          user: appointment.user,
          branch: appointment.branch,
          service: appointment.service,
          appointment: appointment._id,
          token: appointment.token || undefined,
          arrivedAt: appointment.requestedAt,
          visitedAt: new Date(),
          feedbackGiven: false,
        });
      }
    } catch (err) {
      console.error("VisitHistory creation failed:", err.message);
    }
  }

  const updateMsg = `Your appointment status is now: ${status}.`;
  await notify({
    user: appointment.user,
    title:
      status === "confirmed"
        ? "Appointment confirmed"
        : status === "cancelled"
        ? "Appointment cancelled"
        : status === "visited"
        ? "Visit recorded"
        : "Appointment updated",
    body: updateMsg,
    message: updateMsg,
    type:
      status === "cancelled"
        ? NOTIF_TYPES.APPOINTMENT_CANCELLED
        : NOTIF_TYPES.APPOINTMENT_UPDATED,
    relatedAppointment: appointment._id,
    payload: { status },
  });

  return res.status(200).json({
    success: true,
    message: "Appointment status updated.",
    appointment,
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE
// ─────────────────────────────────────────────────────────────────────────────
export const deleteAppointment = async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    return res.status(404).json({ success: false, message: "Appointment not found." });
  }

  if (!canManageAppointments(req.user.role)) {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }

  // Cancel any linked token before deleting
  if (appointment.token) {
    try {
      const token = await QueueToken.findById(appointment.token);
      if (token && !["served", "cancelled"].includes(token.status)) {
        token.status = "cancelled";
        await token.save();
      }
    } catch (err) {
      console.error("Token cancellation on appointment delete failed:", err.message);
    }
  }

  await appointment.deleteOne();

  return res.status(200).json({
    success: true,
    message: "Appointment deleted successfully.",
  });
};