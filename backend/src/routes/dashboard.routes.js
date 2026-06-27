import { Router } from "express";
import { isLoggedIn, isManagerOrAdmin } from "../middlewares/auth.middleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getSummary, getBranchStats, getStaffPerformance } from "../controllers/dashboard.controller.js";

const router = Router();

// GET /api/v1/dashboard/summary
router.get("/summary", isLoggedIn, isManagerOrAdmin, asyncHandler(getSummary));

// GET /api/v1/dashboard/branch/:branchId
router.get("/branch/:branchId", isLoggedIn, isManagerOrAdmin, asyncHandler(getBranchStats));

// GET /api/v1/dashboard/staff-performance
router.get("/staff-performance", isLoggedIn, isManagerOrAdmin, asyncHandler(getStaffPerformance));

export default router;
