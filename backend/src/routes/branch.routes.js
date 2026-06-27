import { Router } from "express";
import { isLoggedIn, isAdmin, isManagerOrAdmin } from "../middlewares/auth.middleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  listBranches, getBranch, createBranch, updateBranch, updateBranchStatus, deleteBranch,
} from "../controllers/branch.controller.js";

const router = Router();

// GET /api/v1/branches — list all branches (any logged-in user)
router.get("/", isLoggedIn, asyncHandler(listBranches));

// GET /api/v1/branches/:id
router.get("/:id", isLoggedIn, asyncHandler(getBranch));

// POST /api/v1/branches — admin only
router.post("/", isLoggedIn, isAdmin, asyncHandler(createBranch));

// PUT /api/v1/branches/:id — manager or admin
router.put("/:id", isLoggedIn, isManagerOrAdmin, asyncHandler(updateBranch));

// PATCH /api/v1/branches/:id/status
router.patch("/:id/status", isLoggedIn, isManagerOrAdmin, asyncHandler(updateBranchStatus));

// DELETE /api/v1/branches/:id — admin only
router.delete("/:id", isLoggedIn, isAdmin, asyncHandler(deleteBranch));

export default router;
