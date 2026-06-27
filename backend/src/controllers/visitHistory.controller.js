import VisitHistory from "../models/VisitHistory.model.js";
import QueueToken from "../models/QueueToken.model.js";

const canAccess = (record, user) => {
  if (!record || !user) return false;
  return (
    user.role === "admin" ||
    String(record.user?._id || record.user) === String(user._id)
  );
};

const toDate = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const listVisitHistory = async (req, res) => {
  // Admins see all records; users see only their own.
  const filter = req.user.role === "admin" ? {} : { user: req.user._id };

  const data = await VisitHistory.find(filter)
    .sort({ arrivedAt: -1 })
    .populate("user", "name email phone")
    .populate("branch", "name city state")
    .populate("service", "name estimatedDurationMins")
    .populate("token", "tokenNo status queuePosition")
    .populate("appointment", "status requestedAt")
    .lean();

  res.json({ success: true, data });
};

export const getVisitHistory = async (req, res) => {
  const record = await VisitHistory.findById(req.params.id)
    .populate("user", "name email phone")
    .populate("branch", "name city state")
    .populate("service", "name estimatedDurationMins")
    .populate("token", "tokenNo status queuePosition")
    .populate("appointment", "status requestedAt")
    .lean();

  if (!record) {
    return res.status(404).json({ success: false, message: "Visit history not found" });
  }

  if (!canAccess(record, req.user)) {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }

  res.json({ success: true, data: record });
};

export const createVisitHistory = async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }

  const { token, arrivedAt, startedAt, endedAt, feedbackGiven = false } = req.body;

  if (!token || !arrivedAt || !startedAt || !endedAt) {
    return res.status(400).json({ success: false, message: "token, arrivedAt, startedAt and endedAt are required." });
  }

  const queueToken = await QueueToken.findById(token);
  if (!queueToken) {
    return res.status(404).json({ success: false, message: "Token not found" });
  }

  const a = toDate(arrivedAt);
  const s = toDate(startedAt);
  const e = toDate(endedAt);

  if (!a || !s || !e) {
    return res.status(400).json({ success: false, message: "Invalid date values." });
  }

  const totalWaitMins = Math.max(0, Math.round((s - a) / 60000));
  const totalServiceMins = Math.max(0, Math.round((e - s) / 60000));

  const record = await VisitHistory.create({
    user: queueToken.user,
    branch: queueToken.branch,
    service: queueToken.service,
    appointment: queueToken.appointment || undefined,
    token: queueToken._id,
    arrivedAt: a,
    startedAt: s,
    endedAt: e,
    totalWaitMins,
    totalServiceMins,
    feedbackGiven,
  });

  res.status(201).json({ success: true, data: record });
};

export const updateFeedback = async (req, res) => {
  const record = await VisitHistory.findById(req.params.id);

  if (!record) {
    return res.status(404).json({ success: false, message: "Visit history not found" });
  }

  if (!canAccess(record, req.user)) {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }

  record.feedbackGiven = true;
  await record.save();

  res.json({ success: true, data: record });
};