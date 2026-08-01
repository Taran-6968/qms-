import mongoose from "mongoose";
import Branch from "../models/Branch.model.js";
import Service from "../models/Service.model.js";
import Counter from "../models/Counter.model.js";
import QueueToken from "../models/QueueToken.model.js";
import Appointment from "../models/Appointment.model.js";
import VisitHistory from "../models/VisitHistory.model.js";

const objectId = (id) => new mongoose.Types.ObjectId(id);

export const getSummary = async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let filter = {};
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
      filter._id = null;
    }
  }

  const [
    totalBranches,
    activeBranches,
    totalServices,
    totalCounters,
    openCounters,
    totalTokensToday,
    waitingTokens,
    servingTokens,
    servedTokensToday,
    cancelledTokensToday,
    totalAppointmentsToday,
    pendingAppointments,
    confirmedAppointments,
    tokensByStatus,
    tokensByPriority,
  ] = await Promise.all([
    Branch.countDocuments(),
    Branch.countDocuments({ isActive: true }),
    Service.countDocuments(),
    Counter.countDocuments(),
    Counter.countDocuments({ isOpen: true }),
    QueueToken.countDocuments({ ...filter, createdAt: { $gte: today } }),
    QueueToken.countDocuments({ ...filter, status: "waiting" }),
    QueueToken.countDocuments({ ...filter, status: "serving" }),
    QueueToken.countDocuments({ ...filter, status: "served", createdAt: { $gte: today } }),
    QueueToken.countDocuments({ ...filter, status: "cancelled", createdAt: { $gte: today } }),
    Appointment.countDocuments({ ...filter, requestedAt: { $gte: today } }),
    Appointment.countDocuments({ ...filter, status: "pending" }),
    Appointment.countDocuments({ ...filter, status: "confirmed" }),
    QueueToken.aggregate([{ $match: filter }, { $group: { _id: "$status", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    QueueToken.aggregate([{ $match: filter }, { $group: { _id: "$priority", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
  ]);

  return res.status(200).json({
    success: true,
    summary: {
      branches: { total: totalBranches, active: activeBranches },
      services: { total: totalServices },
      counters: { total: totalCounters, open: openCounters },
      tokensToday: {
        total: totalTokensToday,
        waiting: waitingTokens,
        serving: servingTokens,
        served: servedTokensToday,
        cancelled: cancelledTokensToday,
      },
      appointments: {
        today: totalAppointmentsToday,
        pending: pendingAppointments,
        confirmed: confirmedAppointments,
      },
    },
    charts: { tokensByStatus, tokensByPriority },
  });
};

export const getBranchStats = async (req, res) => {
  const { branchId } = req.params;
  const { startDate, endDate } = req.query;

  const dateFilter = {};
  if (startDate || endDate) {
    dateFilter.createdAt = {};
    if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
    if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
  }

  const branchObjectId = objectId(branchId);

  const [tokenStats, serviceStats, avgWaitTime] = await Promise.all([
    QueueToken.aggregate([
      { $match: { branch: branchObjectId, ...dateFilter } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    QueueToken.aggregate([
      { $match: { branch: branchObjectId, ...dateFilter } },
      { $group: { _id: "$service", count: { $sum: 1 } } },
      { $lookup: { from: "services", localField: "_id", foreignField: "_id", as: "service" } },
      { $unwind: { path: "$service", preserveNullAndEmptyArrays: true } },
      { $project: { serviceId: "$_id", serviceName: "$service.name", count: 1 } },
      { $sort: { count: -1 } },
    ]),
    VisitHistory.aggregate([
      { $match: { branch: branchObjectId } },
      { $group: { _id: null, avgWait: { $avg: "$totalWaitMins" }, avgService: { $avg: "$totalServiceMins" } } },
    ]),
  ]);

  return res.status(200).json({
    success: true,
    branchId,
    tokenStats,
    serviceStats,
    avgWaitMins: avgWaitTime[0]?.avgWait || 0,
    avgServiceMins: avgWaitTime[0]?.avgService || 0,
  });
};

export const getStaffPerformance = async (req, res) => {
  const { startDate, endDate } = req.query;

  const dateFilter = {};
  if (startDate || endDate) {
    dateFilter.createdAt = {};
    if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
    if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
  }

  const counterStats = await Counter.aggregate([
    {
      $lookup: {
        from: "queuetokens",
        let: { counterId: "$_id" },
        pipeline: [
          { $match: { $expr: { $eq: ["$counter", "$$counterId"] }, status: "served", ...dateFilter } },
          { $group: { _id: null, totalServed: { $sum: 1 } } },
        ],
        as: "servedTokens",
      },
    },
    {
      $lookup: { from: "users", localField: "staff", foreignField: "_id", as: "staffUser" },
    },
    { $unwind: { path: "$staffUser", preserveNullAndEmptyArrays: true } },
    {
      $project: {
        counterId: "$_id",
        counterName: "$name",
        counterCode: "$code",
        staffName: "$staffUser.name",
        staffEmail: "$staffUser.email",
        totalServed: { $ifNull: [{ $arrayElemAt: ["$servedTokens.totalServed", 0] }, 0] },
        isOpen: 1,
        isOnBreak: 1,
        lastServedAt: 1,
      },
    },
    { $sort: { totalServed: -1 } },
  ]);

  return res.status(200).json({ success: true, counterStats });
};