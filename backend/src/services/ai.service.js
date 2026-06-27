import QueueToken from "../models/QueueToken.model.js";
import Service from "../models/Service.model.js";

/**
 * Calculate dynamic wait time for a given service.
 * It looks at the average time taken per patient over the last N served tokens.
 */
export const calculateDynamicWaitTime = async (serviceId, queuePosition) => {
  try {
    const service = await Service.findById(serviceId);
    let avgTimeMins = service?.estimatedDuration || 15; // default fallback

    // Get the last 20 served tokens for this service
    const recentTokens = await QueueToken.find({
      service: serviceId,
      status: "served",
      servedAt: { $exists: true },
      calledAt: { $exists: true },
    })
      .sort({ servedAt: -1 })
      .limit(20);

    if (recentTokens.length > 0) {
      let totalTime = 0;
      let validCount = 0;

      for (const token of recentTokens) {
        const timeDiffMs = token.servedAt.getTime() - token.calledAt.getTime();
        const timeDiffMins = timeDiffMs / (1000 * 60);

        // Ignore unreasonable anomalies (e.g., forgot to mark as served for 5 hours)
        if (timeDiffMins > 0 && timeDiffMins < 120) {
          totalTime += timeDiffMins;
          validCount++;
        }
      }

      if (validCount > 0) {
        avgTimeMins = Math.max(1, Math.round(totalTime / validCount));
      }
    }

    // Determine how many people are currently waiting ahead of this position
    const patientsAhead = await QueueToken.countDocuments({
      service: serviceId,
      status: { $in: ["waiting", "called"] },
      isCheckedIn: true,
      queuePosition: { $lt: queuePosition },
    });

    return avgTimeMins * patientsAhead;
  } catch (error) {
    console.error("Error calculating AI wait time:", error);
    return 0; // Return 0 or fallback if error
  }
};

/**
 * Get Live AI Wait Metrics for a service
 */
export const getLiveAIWaitMetrics = async (serviceId, patientsAhead) => {
  try {
    const service = await Service.findById(serviceId);
    const defaultDuration = service?.estimatedDurationMins || 15;
    let avgTimeMins = defaultDuration;

    const recentTokens = await QueueToken.find({
      service: serviceId,
      status: "served",
      servedAt: { $exists: true },
      calledAt: { $exists: true },
    })
      .sort({ servedAt: -1 })
      .limit(20);

    if (recentTokens.length > 0) {
      let totalTime = 0;
      let validCount = 0;

      for (const token of recentTokens) {
        const timeDiffMs = token.servedAt.getTime() - token.calledAt.getTime();
        const timeDiffMins = timeDiffMs / (1000 * 60);

        if (timeDiffMins > 0 && timeDiffMins < 120) {
          totalTime += timeDiffMins;
          validCount++;
        }
      }

      if (validCount > 0) {
        avgTimeMins = Math.max(1, Math.round(totalTime / validCount));
      }
    }

    const estimatedWait = avgTimeMins * patientsAhead;
    let reason = "Queue is progressing normally.";
    let trend = "normal";

    if (avgTimeMins > defaultDuration + 2) {
      reason = "Doctor consultation is taking longer than usual.";
      trend = "slower";
    } else if (avgTimeMins < defaultDuration - 2) {
      reason = "Queue is moving faster than expected.";
      trend = "faster";
    }

    return {
      avgTimeMins,
      patientsAhead,
      estimatedWait,
      trend,
      reason,
      defaultDuration,
    };
  } catch (error) {
    console.error("Error calculating live AI wait metrics:", error);
    return {
      avgTimeMins: 15,
      patientsAhead,
      estimatedWait: 15 * patientsAhead,
      trend: "normal",
      reason: "Could not calculate dynamic wait time.",
      defaultDuration: 15,
    };
  }
};

/**
 * Get AI recommendations for least crowded branch/service.
 */
export const getRecommendations = async () => {
  try {
    // We can group tokens by branch and service to find current load
    const activeLoad = await QueueToken.aggregate([
      {
        $match: {
          status: { $in: ["waiting", "called", "serving"] },
          isCheckedIn: true,
        },
      },
      {
        $group: {
          _id: { branch: "$branch", service: "$service" },
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: "branches",
          localField: "_id.branch",
          foreignField: "_id",
          as: "branchDetails",
        },
      },
      {
        $lookup: {
          from: "services",
          localField: "_id.service",
          foreignField: "_id",
          as: "serviceDetails",
        },
      },
      {
        $unwind: "$branchDetails",
      },
      {
        $unwind: "$serviceDetails",
      },
      {
        $project: {
          branchId: "$_id.branch",
          branchName: "$branchDetails.name",
          serviceId: "$_id.service",
          serviceName: "$serviceDetails.name",
          activeWaiters: "$count",
        },
      },
      {
        $sort: { activeWaiters: 1 }, // Sort by least crowded
      },
      {
        $limit: 3,
      },
    ]);

    return {
      recommendations: activeLoad.map((item) => ({
        message: `Consider ${item.serviceName} at ${item.branchName}. Only ${item.activeWaiters} people waiting.`,
        branchId: item.branchId,
        serviceId: item.serviceId,
      })),
    };
  } catch (error) {
    console.error("Error generating AI recommendations:", error);
    return { recommendations: [] };
  }
};
