import { Router } from "express";
import { isLoggedIn, isAdmin, isStaff } from "../middlewares/auth.middleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  listNotifications,
  getNotification,
  createNotification,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  bulkDeleteNotifications,
} from "../controllers/notification.controller.js";

const router = Router();

router.get("/", isLoggedIn, asyncHandler(listNotifications));
router.get("/:id", isLoggedIn, asyncHandler(getNotification));
router.post("/", isLoggedIn, isStaff, asyncHandler(createNotification));
router.patch("/read-all", isLoggedIn, asyncHandler(markAllAsRead));
router.patch("/:id/read", isLoggedIn, asyncHandler(markAsRead));
router.post("/bulk-delete", isLoggedIn, asyncHandler(bulkDeleteNotifications));
router.delete("/:id", isLoggedIn, asyncHandler(deleteNotification));

export default router;