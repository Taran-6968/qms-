import { Router } from "express";
import { isLoggedIn, isAdmin, isStaff, isManagerOrAdmin } from "../middlewares/auth.middleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  listAppointments,
  getAppointment,
  createAppointment,
  updateAppointment,
  updateAppointmentStatus,
  deleteAppointment,
} from "../controllers/appointment.controller.js";

const router = Router();

router.get("/", isLoggedIn, asyncHandler(listAppointments));
router.get("/:id", isLoggedIn, asyncHandler(getAppointment));
router.post("/", isLoggedIn, asyncHandler(createAppointment));
router.put("/:id", isLoggedIn, asyncHandler(updateAppointment));
router.patch("/:id/status", isLoggedIn, isManagerOrAdmin, asyncHandler(updateAppointmentStatus));
router.delete("/:id", isLoggedIn, isAdmin, asyncHandler(deleteAppointment));

export default router;