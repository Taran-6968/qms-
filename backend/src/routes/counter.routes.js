import { Router } from "express";
import { isLoggedIn, isAdmin, isManagerOrAdmin, isStaff } from "../middlewares/auth.middleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  listCounters,
  getCounter,
  createCounter,
  updateCounter,
  updateCounterStatus,
  deleteCounter,
  openCounter,
  closeCounter,
  assignTokenToCounter,
  callNextToken,
} from "../controllers/counter.controller.js";

const router = Router();

router.get("/", isLoggedIn, asyncHandler(listCounters));
router.get("/:id", isLoggedIn, asyncHandler(getCounter));

router.post("/", isLoggedIn, isManagerOrAdmin, asyncHandler(createCounter));
router.put("/:id", isLoggedIn, isManagerOrAdmin, asyncHandler(updateCounter));

router.patch("/:id/status", isLoggedIn, isManagerOrAdmin, asyncHandler(updateCounterStatus));
router.patch("/:id/open", isLoggedIn, isManagerOrAdmin, asyncHandler(openCounter));
router.patch("/:id/close", isLoggedIn, isManagerOrAdmin, asyncHandler(closeCounter));
router.post("/:id/assign-token", isLoggedIn, isStaff, asyncHandler(assignTokenToCounter));
router.post("/:id/call-next", isLoggedIn, isStaff, asyncHandler(callNextToken));

router.delete("/:id", isLoggedIn, isAdmin, asyncHandler(deleteCounter));

export default router;