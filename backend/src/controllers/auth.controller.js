import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.model.js";
import { isValidEmail, isStrongPassword } from "../utils/validators.js";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 1000 * 60 * 60 * 24 * 7,
};

const signToken = (user) =>
  jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  avatar: user.avatar,
  role: user.role,
  isActive: user.isActive,
  preferredLocation: user.preferredLocation,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export const register = async (req, res) => {
  const name = req.body.name?.trim();
  const email = req.body.email?.trim().toLowerCase();
  const { password, role } = req.body;

  if (!name || !email || !password)
    return res.status(400).json({ success: false, message: "Name, email and password are required." });
  if (name.length < 2)
    return res.status(400).json({ success: false, message: "Name should have at least 2 characters." });
  if (!isValidEmail(email))
    return res.status(400).json({ success: false, message: "Invalid email format." });

  const passwordError = isStrongPassword(password);
  if (passwordError)
    return res.status(400).json({ success: false, message: passwordError });

  const existing = await User.findOne({ email });
  if (existing)
    return res.status(409).json({ success: false, message: "User with the given email already exists." });

  const validRoles = ["user", "staff", "admin"];
  const userRole = validRoles.includes(role) ? role : "user";

  const hashedPassword = await bcrypt.hash(password, 12);
  const newUser = await User.create({
    name,
    email,
    password: hashedPassword,
    role: userRole,
    isActive: true,
  });

  const token = signToken(newUser);
  res.cookie("token", token, COOKIE_OPTIONS);

  return res.status(201).json({
    success: true,
    message: "Account created successfully.",
    user: sanitizeUser(newUser),
  });
};

export const login = async (req, res) => {
  const email = req.body.email?.trim().toLowerCase();
  const { password } = req.body;

  if (!email || !password)
    return res.status(400).json({ success: false, message: "Email and password are required." });

  const user = await User.findOne({ email });
  if (!user)
    return res.status(401).json({ success: false, message: "Invalid credentials." });
  if (!user.isActive)
    return res.status(403).json({ success: false, message: "Your account is inactive. Please contact admin." });

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid)
    return res.status(401).json({ success: false, message: "Invalid credentials." });

  const token = signToken(user);
  res.cookie("token", token, COOKIE_OPTIONS);

  return res.status(200).json({
    success: true,
    message: "User logged in successfully.",
    user: sanitizeUser(user),
  });
};

export const getMe = async (req, res) => {
  const user = await User.findById(req.user.id).select("-password").populate("preferredLocation", "name city");
  if (!user)
    return res.status(404).json({ success: false, message: "User not found." });
  return res.status(200).json({ success: true, user });
};

export const verify = async (req, res) => {
  const user = await User.findById(req.user.id).select("-password").populate("preferredLocation", "name city");
  if (!user)
    return res.status(404).json({ success: false, message: "User not found." });
  return res.status(200).json({ success: true, message: "User verified successfully.", user });
};

export const logout = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  });
  return res.status(200).json({ success: true, message: "Logged out successfully." });
};

export const updateProfile = async (req, res) => {
  const { name, phone, currentPassword, newPassword, avatar } = req.body;

  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: "User not found." });

  if (name) {
    if (name.trim().length < 2) return res.status(400).json({ success: false, message: "Name must be at least 2 characters." });
    user.name = name.trim();
  }

  if (phone !== undefined) {
    user.phone = phone.trim();
  }

  if (avatar !== undefined) {
    user.avatar = avatar;
  }

  if (currentPassword && newPassword) {
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.status(401).json({ success: false, message: "Incorrect current password." });

    const passwordError = isStrongPassword(newPassword);
    if (passwordError) return res.status(400).json({ success: false, message: passwordError });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
  } else if ((currentPassword && !newPassword) || (!currentPassword && newPassword)) {
    return res.status(400).json({ success: false, message: "Both current and new passwords are required to update password." });
  }

  await user.save();
  return res.status(200).json({ success: true, message: "Profile updated successfully.", user: sanitizeUser(user) });
};