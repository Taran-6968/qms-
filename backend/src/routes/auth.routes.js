import { Router } from "express";
import { isLoggedIn } from "../middlewares/auth.middleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import { register, login, getMe, verify, logout, updateProfile } from "../controllers/auth.controller.js";

const router = Router();

router.post("/register", asyncHandler(register));
router.post("/login", asyncHandler(login));
router.get("/me", isLoggedIn, asyncHandler(getMe));
router.get("/verify", isLoggedIn, asyncHandler(verify));
router.post("/logout", isLoggedIn, logout);
router.put("/profile", isLoggedIn, asyncHandler(updateProfile));

export default router;
