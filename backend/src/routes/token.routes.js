import { Router } from "express";
import { isLoggedIn, isAdmin, isStaff } from "../middlewares/auth.middleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  listTokens,
  getToken,
  issueToken,
  updateTokenStatus,
  cancelToken,
  transferToken,
  getQueueStatus,
  checkInToken,
  getAIPredictions,
} from "../controllers/token.controller.js";

const router = Router();

router.get("/ai/predictions", isLoggedIn, asyncHandler(getAIPredictions));
router.get("/queue-status", isLoggedIn, asyncHandler(getQueueStatus));
router.get("/", isLoggedIn, asyncHandler(listTokens));
router.get("/:id", isLoggedIn, asyncHandler(getToken));
router.post("/", isLoggedIn, asyncHandler(issueToken));
router.put("/:id/checkin", isLoggedIn, asyncHandler(checkInToken));
router.patch("/:id/status", isLoggedIn, isStaff, asyncHandler(updateTokenStatus));
router.patch("/:id/cancel", isLoggedIn, asyncHandler(cancelToken));
router.post("/:id/transfer", isLoggedIn, isStaff, asyncHandler(transferToken));

export default router;