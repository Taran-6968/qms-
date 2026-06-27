import { Router } from "express";
import {
  isLoggedIn,
  isAdmin,
  isManagerOrAdmin,
} from "../middlewares/auth.middleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  getMe, updateMe, updateMyPassword,
  listUsers, listStaff, getUser, createUser, updateUser, updateUserStatus, deleteUser,
} from "../controllers/users.controller.js";

const router = Router();

// ── Own profile ──────────────────────────────────────────────────────────────
router.get("/me", isLoggedIn, asyncHandler(getMe));
router.put("/me", isLoggedIn, asyncHandler(updateMe));
router.patch("/me/password", isLoggedIn, asyncHandler(updateMyPassword));

// ── Read (manager + admin) ───────────────────────────────────────────────────
router.get("/", isLoggedIn, isManagerOrAdmin, asyncHandler(listUsers));
router.get("/staff", isLoggedIn, isManagerOrAdmin, asyncHandler(listStaff));
router.get("/:id", isLoggedIn, isManagerOrAdmin, asyncHandler(getUser));

// ── Write (manager + admin, with role-escalation guard in controller) ────────
router.post("/", isLoggedIn, isManagerOrAdmin, asyncHandler(createUser));
router.put("/:id", isLoggedIn, isManagerOrAdmin, asyncHandler(updateUser));
router.patch("/:id/status", isLoggedIn, isManagerOrAdmin, asyncHandler(updateUserStatus));

// ── Delete (admin only) ──────────────────────────────────────────────────────
router.delete("/:id", isLoggedIn, isAdmin, asyncHandler(deleteUser));

export default router;