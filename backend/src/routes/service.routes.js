import { Router } from "express";
import { isLoggedIn, isAdmin, isManagerOrAdmin } from "../middlewares/auth.middleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  listServices, getService, createService, updateService, deleteService,
} from "../controllers/service.controller.js";

const router = Router();

// GET /api/v1/services?branch=&isVisible=
router.get("/", isLoggedIn, asyncHandler(listServices));
router.get("/:id", isLoggedIn, asyncHandler(getService));
router.post("/", isLoggedIn, isManagerOrAdmin, asyncHandler(createService));
router.put("/:id", isLoggedIn, isManagerOrAdmin, asyncHandler(updateService));
router.delete("/:id", isLoggedIn, isAdmin, asyncHandler(deleteService));

export default router;
