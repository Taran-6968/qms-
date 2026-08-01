import mongoose from "mongoose";
import QueueToken from "../models/QueueToken.model.js";
import Counter from "../models/Counter.model.js";
import Notification from "../models/Notification.model.js";
import VisitHistory from "../models/VisitHistory.model.js";
import Appointment from "../models/Appointment.model.js";
import User from "../models/User.model.js";
import { calculateDynamicWaitTime, getRecommendations, getLiveAIWaitMetrics } from "../services/ai.service.js";

const makeTokenNo = (n) => String(n).padStart(3, "0");

const notify = async (data) => {
  if (data.user) {
    const userObj = await User.findById(data.user).select("role");
    if (userObj && (userObj.role === "admin" || userObj.role === "staff")) {
      return; // Skip token notifications for admins/staff (walk-ins)
    }
  }
  return Notification.create({
    sentVia: "push",
    ...data,
  });
};

const getTokenOwnerId = (token) => String(token.user?._id || token.user);
const canManageTokens = (role) => ["admin", "staff"].includes(role);

export const listTokens = async (req, res) => {
  const filter = canManageTokens(req.user.role) ? {} : { user: req.user.id };

  if (req.user.role === "staff") {
    const counters = await Counter.find({ staff: req.user.id });
    if (counters.length > 0) {
      const serviceIds = counters.map((c) => c.service).filter(Boolean);
      if (serviceIds.length > 0) {
        filter.service = { $in: serviceIds };
      } else {
        const branchIds = counters.map((c) => c.branch).filter(Boolean);
        if (branchIds.length > 0) {
          filter.branch = { $in: branchIds };
        }
      }
    } else {
      filter._id = null;
    }
  }

  const tokens = await QueueToken.find(filter)
    .sort({ createdAt: -1 })
    .populate("user", "name email phone")
    .populate("branch", "name city state")
    .populate("service", "name estimatedDurationMins")
    .populate("counter", "name code")
    .populate("appointment", "status requestedAt")
    .lean();

  res.json({ success: true, tokens });
};

export const getToken = async (req, res) => {
  const token = await QueueToken.findById(req.params.id)
    .populate("user", "name email phone")
    .populate("branch", "name city state")
    .populate("service", "name estimatedDurationMins")
    .populate("counter", "name code")
    .populate("appointment", "status requestedAt")
    .lean();

  if (!token) {
    return res.status(404).json({ success: false, message: "Token not found" });
  }

  if (!canManageTokens(req.user.role) && getTokenOwnerId(token) !== String(req.user.id)) {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }

  res.json({ success: true, token });
};

export const getQueueStatus = async (req, res) => {
  const { branch, service } = req.query;
  const filter = {};
  if (branch) filter.branch = branch;
  if (service) filter.service = service;

  if (req.user && req.user.role === "staff") {
    const counters = await Counter.find({ staff: req.user.id });
    if (counters.length > 0) {
      const serviceIds = counters.map(c => c.service).filter(Boolean);
      if (serviceIds.length > 0) filter.service = { $in: serviceIds };
      else {
        const branchIds = counters.map(c => c.branch).filter(Boolean);
        if (branchIds.length > 0) filter.branch = { $in: branchIds };
      }
    } else {
      filter._id = null; // No counters assigned, show empty
    }
  }

  const tokens = await QueueToken.find({
    ...filter,
    status: { $in: ["waiting", "called", "serving"] },
    isCheckedIn: true,
  })
    .sort({ priorityWeight: 1, queuePosition: 1, createdAt: 1 })
    .populate("user", "name phone")
    .populate("branch", "name city")
    .populate("service", "name")
    .populate("counter", "name code")
    .lean();

  if (req.user && req.user.role === "user") {
    tokens.forEach((t) => {
      if (t.user && t.user._id.toString() !== req.user.id) {
        t.user.name = "Patient";
        t.user.phone = "******";
      }
    });
  }

  const waiting = tokens.filter((t) => t.status === "waiting").length;
  let aiMetrics = null;
  if (service) {
    aiMetrics = await getLiveAIWaitMetrics(service, waiting);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [servedToday, totalToday] = await Promise.all([
    QueueToken.countDocuments({
      ...filter,
      status: "served",
      issuedForDate: { $gte: today, $lt: tomorrow }
    }),
    QueueToken.countDocuments({
      ...filter,
      issuedForDate: { $gte: today, $lt: tomorrow }
    })
  ]);

  res.json({
    success: true,
    data: {
      tokens,
      total: tokens.length,
      nowServing: tokens.find((t) => t.status === "serving") || null,
      nextUp: tokens.find((t) => t.status === "waiting") || null,
      waiting,
      servedToday,
      totalToday,
      aiMetrics,
    },
  });
};

export const issueToken = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { branch, service, appointment = undefined, priority = "normal" } = req.body;

    if (!branch || !service) {
      await session.abortTransaction();
      return res
        .status(400)
        .json({ success: false, message: "branch and service are required." });
    }

    // Prevent duplicate token for the same appointment
    if (appointment) {
      const existingApp = await Appointment.findById(appointment).session(session);
      if (existingApp && existingApp.token) {
        await session.abortTransaction();
        return res.status(400).json({ success: false, message: "Appointment already has a token." });
      }
    }

    const serviceAppointment = appointment
      ? await Appointment.findById(appointment).session(session)
      : null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const last = await QueueToken.findOne({ branch, issuedForDate: today })
      .sort({ queuePosition: -1 })
      .session(session);

    const nextPosition = (last?.queuePosition || 0) + 1;
    const tokenNo = makeTokenNo(nextPosition);

    const tokenDocs = await QueueToken.create(
      [
        {
          tokenNo,
          appointment,
          user: req.user.id,
          branch,
          service,
          queuePosition: nextPosition,
          priority,
          status: "waiting",
          arrivalAt: new Date(),
          estimatedWaitMins: serviceAppointment?.estimatedWaitMins || 0,
          issuedForDate: today,
          isCheckedIn: true,
        },
      ],
      { session }
    );

    const token = tokenDocs[0];

    const openCounter = await Counter.findOne({
      branch,
      service,
      isOpen: true,
      isOccupied: false,
    }).session(session);

    if (openCounter) {
      openCounter.currentToken = token._id;
      openCounter.isOccupied = true;
      await openCounter.save({ session });

      token.counter = openCounter._id;
      token.status = "called";
      token.calledAt = new Date();
      await token.save({ session });
    }

    // Enhanced notification with branch and service details
    const branchData = await Branch.findById(branch).select("name").session(session);
    const serviceData = await Service.findById(service).select("name").session(session);
    await notify({
      user: req.user.id,
      title: "Token issued",
      body: `Your token ${token.tokenNo} for "${serviceData.name}" at ${branchData.name} has been created.`,
      type: "token_assigned",
      relatedToken: token._id,
      relatedAppointment: appointment,
      payload: { tokenNo, queuePosition: nextPosition, branch, service },
    });

    await session.commitTransaction();

    const populatedToken = await QueueToken.findById(token._id)
      .populate("user", "name email phone")
      .populate("branch", "name city state")
      .populate("service", "name estimatedDurationMins")
      .populate("counter", "name code")
      .populate("appointment", "status requestedAt")
      .lean();

    res.status(201).json({ success: true, token: populatedToken });
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

const markTokenAsServed = async (tokenDoc, now) => {
  tokenDoc.status = "served";
  tokenDoc.servedAt = now;

  const counter = tokenDoc.counter ? await Counter.findById(tokenDoc.counter) : null;
  if (counter) {
    counter.isOccupied = false;
    counter.currentToken = undefined;
    counter.lastServedAt = now;
    await counter.save();
  }

  const arrivedAt = tokenDoc.arrivalAt || tokenDoc.createdAt;
  const startedAt = tokenDoc.calledAt || tokenDoc.arrivalAt || tokenDoc.createdAt;
  const endedAt = now;

  await VisitHistory.create({
    user: tokenDoc.user,
    branch: tokenDoc.branch,
    service: tokenDoc.service,
    appointment: tokenDoc.appointment || undefined,
    token: tokenDoc._id,
    arrivedAt,
    startedAt,
    endedAt,
    totalWaitMins: Math.max(0, Math.round((startedAt - arrivedAt) / 60000)),
    totalServiceMins: Math.max(0, Math.round((endedAt - startedAt) / 60000)),
    feedbackGiven: false,
  });

  if (tokenDoc.appointment) {
    const app = await Appointment.findById(tokenDoc.appointment);
    if (app) {
      app.status = "visited";
      app.isConfirmed = true;
      app.automationStatus = "completed";
      app.visitMarkedAt = now;
      await app.save();
    }
  }

  // Auto-advance next waiting patient
  const nextToken = await QueueToken.findOne({
    branch: tokenDoc.branch,
    service: tokenDoc.service,
    status: "waiting",
    isCheckedIn: true
  }).sort({ priorityWeight: 1, queuePosition: 1, createdAt: 1 });

  if (nextToken) {
    nextToken.status = "called";
    nextToken.calledAt = now;
    nextToken.counter = tokenDoc.counter; // Assign to the same counter
    await nextToken.save();

    if (counter) {
      counter.isOccupied = true;
      counter.currentToken = nextToken._id;
      await counter.save();
    }
  }

  await tokenDoc.save();

  await notify({
    user: tokenDoc.user,
    title: "Service completed",
    body: `Your token ${tokenDoc.tokenNo} has been served.`,
    type: "service_ended",
    relatedToken: tokenDoc._id,
    relatedAppointment: tokenDoc.appointment,
    payload: { status: "served" },
  });
};

export const updateTokenStatus = async (req, res) => {
  const { status } = req.body;
  const token = await QueueToken.findById(req.params.id);

  if (!token) {
    return res.status(404).json({ success: false, message: "Token not found" });
  }

  const now = new Date();

  if (status === "called") {
    token.status = "called";
    token.calledAt = now;

    await notify({
      user: token.user,
      title: "Your token is called",
      body: `Token ${token.tokenNo} is now called.`,
      type: "token_called",
      relatedToken: token._id,
      relatedAppointment: token.appointment,
      payload: { status: "called" },
    });
  }

  if (status === "serving") {
    // Auto-mark previous serving token as served with full logic
    const prevServing = await QueueToken.findOne({
      branch: token.branch,
      service: token.service,
      status: "serving"
    });
    if (prevServing && prevServing._id.toString() !== token._id.toString()) {
      await markTokenAsServed(prevServing, now);
    }

    token.status = "serving";
    if (!token.calledAt) token.calledAt = now;
    
    // Assign token to the current staff member's counter
    if (!token.counter) {
      const counterObj = await Counter.findOne({
        staff: req.user.id,
        branch: token.branch,
        service: token.service
      });
      if (counterObj) {
        token.counter = counterObj._id;
        counterObj.isOccupied = true;
        counterObj.currentToken = token._id;
        await counterObj.save();
      }
    }

    await notify({
      user: token.user,
      title: "It's your turn!",
      body: `Please proceed to the cabin. Your token ${token.tokenNo} has been called.`,
      type: "service_started",
      relatedToken: token._id,
      relatedAppointment: token.appointment,
      payload: { status: "serving" },
    });
  }

  if (status === "served") {
    await markTokenAsServed(token, now);
  }

  if (status === "paused") {
    token.status = "paused";
  }

  if (status === "no_show") {
    token.status = "no_show";
    token.noShowDetectedAt = now;

    if (token.appointment) {
      await Appointment.findByIdAndUpdate(token.appointment, {
        status: "no_show",
        automationStatus: "missed",
        tokenExpiredAt: now,
      });
    }

    await notify({
      user: token.user,
      title: "Token marked no-show",
      body: `Token ${token.tokenNo} was marked as no-show.`,
      type: "queue_delayed",
      relatedToken: token._id,
      relatedAppointment: token.appointment,
      payload: { status: "no_show" },
    });
  }

  await token.save();
  res.json({ success: true, token });
};

export const cancelToken = async (req, res) => {
  const token = await QueueToken.findById(req.params.id);
  if (!token) {
    return res.status(404).json({ success: false, message: "Token not found" });
  }

  if (!canManageTokens(req.user.role) && getTokenOwnerId(token) !== String(req.user.id)) {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }

  token.status = "cancelled";
  await token.save();

  if (token.counter) {
    const counter = await Counter.findById(token.counter);
    if (counter && String(counter.currentToken) === String(token._id)) {
      counter.isOccupied = false;
      counter.currentToken = undefined;
      await counter.save();
    }
  }

  if (token.appointment) {
    await Appointment.findByIdAndUpdate(token.appointment, {
      status: "cancelled",
      automationStatus: "pending",
      token: undefined,
      tokenIssuedAt: undefined,
    });
  }

  await notify({
    user: token.user,
    title: "Token cancelled",
    body: `Your token ${token.tokenNo} has been cancelled.`,
    type: "queue_cancelled",
    relatedToken: token._id,
    relatedAppointment: token.appointment,
    payload: { status: "cancelled" },
  });

  res.json({ success: true, token });
};

export const transferToken = async (req, res) => {
  const { newService } = req.body;
  const token = await QueueToken.findById(req.params.id);

  if (!token) {
    return res.status(404).json({ success: false, message: "Token not found" });
  }

  if (!newService) {
    return res.status(400).json({ success: false, message: "newService is required." });
  }

  token.isTransferred = true;
  token.transferFromToken = token._id;
  token.service = newService;
  token.counter = undefined;
  token.status = "waiting";
  token.calledAt = undefined;
  token.servedAt = undefined;
  token.noShowDetectedAt = undefined;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const last = await QueueToken.findOne({ branch: token.branch, issuedForDate: today })
    .sort({ queuePosition: -1 });

  token.queuePosition = (last?.queuePosition || 0) + 1;
  token.tokenNo = makeTokenNo(token.queuePosition);
  await token.save();

  await notify({
    user: token.user,
    title: "Token transferred",
    body: `Your token has been transferred to a new service.`,
    type: "queue_delayed",
    relatedToken: token._id,
    relatedAppointment: token.appointment,
    payload: { newService },
  });

  res.json({ success: true, token });
};

export const checkInToken = async (req, res) => {
  const token = await QueueToken.findById(req.params.id);
  if (!token) {
    return res.status(404).json({ success: false, message: "Token not found" });
  }

  if (!canManageTokens(req.user.role) && getTokenOwnerId(token) !== String(req.user.id)) {
    return res.status(403).json({ success: false, message: "Forbidden" });
  }

  if (token.isCheckedIn) {
    return res.status(400).json({ success: false, message: "Already checked in" });
  }

  token.isCheckedIn = true;
  token.arrivalAt = new Date();
  
  // Calculate dynamic AI wait time
  const dynamicWaitTime = await calculateDynamicWaitTime(token.service, token.queuePosition);
  token.estimatedWaitMins = dynamicWaitTime;

  await token.save();

  await notify({
    user: token.user,
    title: "Check-In Successful",
    body: `You are now checked in for token ${token.tokenNo}. Estimated wait: ${dynamicWaitTime} mins.`,
    type: "token_assigned",
    relatedToken: token._id,
    payload: { tokenNo: token.tokenNo },
  });

  res.json({ success: true, token });
};

export const getAIPredictions = async (req, res) => {
  const recommendations = await getRecommendations();
  res.json({ success: true, ...recommendations });
};