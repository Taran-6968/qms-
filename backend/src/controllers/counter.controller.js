import Counter from "../models/Counter.model.js";
import QueueToken from "../models/QueueToken.model.js";
import Notification from "../models/Notification.model.js";

const notify = (payload) =>
  Notification.create({
    sentVia: "push",
    ...payload,
  });

export const listCounters = async (req, res) => {
  const { branch, isOpen, isOccupied, staff, page = 1, limit = 100 } = req.query;

  const query = {};
  if (branch) query.branch = branch;
  if (isOpen !== undefined) query.isOpen = isOpen === "true";
  if (isOccupied !== undefined) query.isOccupied = isOccupied === "true";
  if (staff) query.staff = staff;

  const pageNumber = Math.max(Number(page) || 1, 1);
  const limitNumber = Math.min(Math.max(Number(limit) || 100, 1), 500);
  const skip = (pageNumber - 1) * limitNumber;

  const [counters, total] = await Promise.all([
    Counter.find(query)
      .populate("branch", "name city state")
      .populate("service", "name estimatedDurationMins")
      .populate("currentToken", "tokenNo status queuePosition")
      .populate("staff", "name email role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber)
      .lean(),
    Counter.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    counters,
    pagination: {
      total,
      page: pageNumber,
      limit: limitNumber,
      pages: Math.ceil(total / limitNumber),
    },
  });
};

export const getCounter = async (req, res) => {
  const counter = await Counter.findById(req.params.id)
    .populate("branch", "name city state")
    .populate("service", "name estimatedDurationMins")
    .populate("currentToken", "tokenNo status queuePosition")
    .populate("staff", "name email role");

  if (!counter) {
    return res.status(404).json({ success: false, message: "Counter not found." });
  }

  return res.status(200).json({ success: true, counter });
};

export const createCounter = async (req, res) => {
  const { name, code, branch, service, currentToken, isOccupied, lastServedAt, isOpen, staff } = req.body;

  if (!name || !code || !branch) {
    return res.status(400).json({ success: false, message: "name, code and branch are required." });
  }

  const counter = await Counter.create({
    name: String(name).trim(),
    code: String(code).trim().toUpperCase(),
    branch,
    service: service || undefined,
    currentToken: currentToken || undefined,
    isOccupied: typeof isOccupied === "boolean" ? isOccupied : false,
    lastServedAt: lastServedAt || undefined,
    isOpen: typeof isOpen === "boolean" ? isOpen : true,
    staff: staff || undefined,
  });

  const populated = await Counter.findById(counter._id)
    .populate("branch", "name city state")
    .populate("service", "name estimatedDurationMins")
    .populate("currentToken", "tokenNo status queuePosition")
    .populate("staff", "name email role");

  return res.status(201).json({ success: true, message: "Counter created successfully.", counter: populated });
};

export const updateCounter = async (req, res) => {
  const counter = await Counter.findById(req.params.id);
  if (!counter) {
    return res.status(404).json({ success: false, message: "Counter not found." });
  }

  const { name, code, branch, service, currentToken, isOccupied, lastServedAt, isOpen, staff } = req.body;

  if (name !== undefined) counter.name = String(name).trim();
  if (code !== undefined) counter.code = String(code).trim().toUpperCase();
  if (branch !== undefined) counter.branch = branch;
  if (service !== undefined) counter.service = service || undefined;
  if (currentToken !== undefined) counter.currentToken = currentToken || undefined;
  if (isOccupied !== undefined) counter.isOccupied = Boolean(isOccupied);
  if (lastServedAt !== undefined) counter.lastServedAt = lastServedAt || undefined;
  if (isOpen !== undefined) counter.isOpen = Boolean(isOpen);
  if (staff !== undefined) counter.staff = staff || undefined;

  await counter.save();

  const updated = await Counter.findById(counter._id)
    .populate("branch", "name city state")
    .populate("service", "name estimatedDurationMins")
    .populate("currentToken", "tokenNo status queuePosition")
    .populate("staff", "name email role");

  return res.status(200).json({ success: true, message: "Counter updated successfully.", counter: updated });
};

// ─── FIXED: now handles { status: "open" | "closed" | "busy" } from the
// frontend (Counters.jsx handleStatusChange) in addition to the original
// { isOpen, isOccupied } boolean shape used internally.
export const updateCounterStatus = async (req, res) => {
  const { status, isOpen, isOccupied } = req.body;
  const counter = await Counter.findById(req.params.id);

  if (!counter) {
    return res.status(404).json({ success: false, message: "Counter not found." });
  }

  if (status !== undefined) {
    // Frontend sends a string status — map it to the boolean fields the model uses.
    if (!["open", "closed", "busy", "break", "resume"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "status must be one of: open, closed, busy, break, resume.",
      });
    }

    if (status === "open") {
      counter.isOpen = true;
      counter.isOnBreak = false;
      // Only clear isOccupied if the counter isn't actively serving a token
      if (!counter.currentToken) counter.isOccupied = false;
    } else if (status === "closed") {
      counter.isOpen = false;
      counter.isOccupied = false;
      counter.isOnBreak = false;
      // Release any currently held token back to waiting
      if (counter.currentToken) {
        await QueueToken.findByIdAndUpdate(counter.currentToken, {
          $unset: { counter: "" },
          status: "waiting",
          calledAt: undefined,
        });
        counter.currentToken = undefined;
      }
    } else if (status === "busy") {
      counter.isOpen = true;
      counter.isOccupied = true;
      counter.isOnBreak = false;
    } else if (status === "break") {
      counter.isOnBreak = true;
      if (counter.service) {
        const waitingTokens = await QueueToken.find({ service: counter.service, status: "waiting", isCheckedIn: true });
        for (const t of waitingTokens) {
          await notify({
            user: t.user,
            title: "Queue Paused",
            body: "Your doctor is on a short break. Queue wait times are temporarily extended.",
            type: "queue_delayed",
            relatedToken: t._id,
            relatedAppointment: t.appointment
          });
        }
      }
    } else if (status === "resume") {
      counter.isOnBreak = false;
      if (counter.service) {
        const waitingTokens = await QueueToken.find({ service: counter.service, status: "waiting", isCheckedIn: true });
        for (const t of waitingTokens) {
          await notify({
            user: t.user,
            title: "Queue Resumed",
            body: "Doctor is back from break. The queue is now resuming.",
            type: "queue_delayed",
            relatedToken: t._id,
            relatedAppointment: t.appointment
          });
        }
      }
    }
  } else {
    // Internal / direct boolean updates (used by openCounter / closeCounter routes)
    if (isOpen !== undefined) counter.isOpen = Boolean(isOpen);
    if (isOccupied !== undefined) counter.isOccupied = Boolean(isOccupied);
  }

  await counter.save();
  return res.status(200).json({
    success: true,
    message: "Counter status updated successfully.",
    counter,
  });
};

export const deleteCounter = async (req, res) => {
  const counter = await Counter.findByIdAndDelete(req.params.id);
  if (!counter) {
    return res.status(404).json({ success: false, message: "Counter not found." });
  }
  return res.status(200).json({ success: true, message: "Counter deleted successfully." });
};

export const openCounter = async (req, res) => {
  const counter = await Counter.findById(req.params.id);
  if (!counter) {
    return res.status(404).json({ success: false, message: "Counter not found." });
  }

  counter.isOpen = true;
  await counter.save();

  return res.status(200).json({ success: true, message: "Counter opened successfully.", counter });
};

export const closeCounter = async (req, res) => {
  const counter = await Counter.findById(req.params.id);
  if (!counter) {
    return res.status(404).json({ success: false, message: "Counter not found." });
  }

  counter.isOpen = false;
  counter.isOccupied = false;
  // Release any held token back to waiting when a counter is forcibly closed
  if (counter.currentToken) {
    await QueueToken.findByIdAndUpdate(counter.currentToken, {
      $unset: { counter: "" },
      status: "waiting",
      calledAt: undefined,
    });
    counter.currentToken = undefined;
  }
  await counter.save();

  return res.status(200).json({ success: true, message: "Counter closed successfully.", counter });
};

export const assignTokenToCounter = async (req, res) => {
  const { tokenId } = req.body;
  if (!tokenId) {
    return res.status(400).json({ success: false, message: "tokenId is required." });
  }

  const counter = await Counter.findById(req.params.id);
  if (!counter) return res.status(404).json({ success: false, message: "Counter not found." });
  if (!counter.isOpen || counter.isOccupied) {
    return res.status(400).json({ success: false, message: "Counter is not available." });
  }

  const token = await QueueToken.findById(tokenId);
  if (!token) return res.status(404).json({ success: false, message: "Token not found." });
  if (!["waiting", "called"].includes(token.status)) {
    return res.status(400).json({ success: false, message: "Token cannot be assigned." });
  }

  counter.currentToken = token._id;
  counter.isOccupied = true;
  counter.staff = req.user._id;
  token.counter = counter._id;
  token.status = "called";
  token.calledAt = new Date();

  await counter.save();
  await token.save();

  await notify({
    user: token.user,
    title: "Your token is called",
    body: `Token ${token.tokenNo} is now called. Please proceed to ${counter.name}.`,
    type: "token_called",
    relatedToken: token._id,
    relatedAppointment: token.appointment,
    payload: { counterId: counter._id, counterName: counter.name, status: "called" },
  });

  return res.status(200).json({ success: true, data: { counter, token } });
};

export const callNextToken = async (req, res) => {
  const counter = await Counter.findById(req.params.id);
  if (!counter) return res.status(404).json({ success: false, message: "Counter not found." });
  if (!counter.isOpen) return res.status(400).json({ success: false, message: "Counter is closed." });

  // If there's already a token, mark it as served (or if admin wants to skip, they must use skip endpoint)
  // Let's release the previous token to 'served' by default
  if (counter.currentToken) {
    const prevToken = await QueueToken.findById(counter.currentToken);
    if (prevToken && prevToken.status === "called") {
       prevToken.status = "served";
       prevToken.servedAt = new Date();
       await prevToken.save();
    }
  }

  // Find next waiting token
  const query = {
    branch: counter.branch,
    status: "waiting",
    isCheckedIn: true
  };
  if (counter.service) {
    query.service = counter.service;
  }

  const nextToken = await QueueToken.findOne(query).sort({ priorityWeight: 1, queuePosition: 1, createdAt: 1 });

  if (!nextToken) {
    counter.currentToken = undefined;
    counter.isOccupied = false;
    await counter.save();
    return res.status(200).json({ success: true, message: "Queue is empty. No tokens to call.", data: { counter, token: null } });
  }

  counter.currentToken = nextToken._id;
  counter.isOccupied = true;
  counter.staff = req.user._id;
  nextToken.counter = counter._id;
  nextToken.status = "called";
  nextToken.calledAt = new Date();

  await counter.save();
  await nextToken.save();

  await notify({
    user: nextToken.user,
    title: "Your token is called",
    body: `Token ${nextToken.tokenNo} is now called. Please proceed to ${counter.name}.`,
    type: "token_called",
    relatedToken: nextToken._id,
    relatedAppointment: nextToken.appointment,
    payload: { counterId: counter._id, counterName: counter.name, status: "called" },
  });

  return res.status(200).json({ success: true, message: `Called token ${nextToken.tokenNo}`, data: { counter, token: nextToken } });
};