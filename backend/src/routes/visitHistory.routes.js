import { Router } from "express";
import { isLoggedIn, isAdmin, isStaff } from "../middlewares/auth.middleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  listVisitHistory,
  getVisitHistory,
  createVisitHistory,
  updateFeedback,
} from "../controllers/visitHistory.controller.js";

const router = Router();

router.get("/", isLoggedIn, asyncHandler(listVisitHistory));
router.get("/:id", isLoggedIn, asyncHandler(getVisitHistory));
router.post("/", isLoggedIn, asyncHandler(createVisitHistory));
router.patch("/:id/feedback", isLoggedIn, asyncHandler(updateFeedback));

export default router;