import bcrypt from "bcryptjs";
import User from "../models/User.model.js";
import Notification from "../models/Notification.model.js";

const notifyAdmins = async (payload, triggeredBy) => {
  try {
    const admins = await User.find({ role: "admin" }).select("_id");
    const notifications = admins.map(admin => ({
      user: admin._id,
      sentVia: "push",
      ...payload
    }));
    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }
  } catch (error) {
    console.error("Failed to notify admins:", error);
  }
};

const sanitize = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  isActive: user.isActive,
  isEmailVerified: user.isEmailVerified,
  preferredLocation: user.preferredLocation,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

// Only admins can create/update/delete users or change roles.
const canAssignRole = (requesterRole) => requesterRole === "admin";

export const getMe = async (req, res) => {
  const user = await User.findById(req.user.id).select("-password").populate("preferredLocation", "name city");
  if (!user) return res.status(404).json({ success: false, message: "User not found." });
  return res.status(200).json({ success: true, user });
};

export const updateMe = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: "User not found." });

  const { name, phone, preferredLocation } = req.body;
  if (name !== undefined) user.name = String(name).trim();
  if (phone !== undefined) user.phone = phone?.trim() || undefined;
  if (preferredLocation !== undefined) user.preferredLocation = preferredLocation || undefined;

  await user.save();
  const updated = await User.findById(user._id).select("-password").populate("preferredLocation", "name city");
  return res.status(200).json({ success: true, message: "Profile updated successfully.", user: updated });
};

export const updateMyPassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ success: false, message: "currentPassword and newPassword are required." });
  }

  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: "User not found." });

  const ok = await bcrypt.compare(currentPassword, user.password);
  if (!ok) return res.status(401).json({ success: false, message: "Current password is incorrect." });

  user.password = await bcrypt.hash(newPassword, 12);
  await user.save();

  return res.status(200).json({ success: true, message: "Password updated successfully." });
};

export const listUsers = async (req, res) => {
  const users = await User.find({ role: "user" }).select("-password").sort({ createdAt: -1 }).lean();
  return res.status(200).json({ success: true, users });
};

export const listStaff = async (req, res) => {
  const staff = await User.find({ role: { $in: ["staff", "admin"] } }).select("-password").sort({ createdAt: -1 }).lean();
  return res.status(200).json({ success: true, users: staff });
};

export const getUser = async (req, res) => {
  const user = await User.findById(req.params.id).select("-password").populate("preferredLocation", "name city");
  if (!user) return res.status(404).json({ success: false, message: "User not found." });
  return res.status(200).json({ success: true, user });
};

export const createUser = async (req, res) => {
  const {
    name, email, password, role,
    phone, preferredLocation, isActive, isEmailVerified,
  } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: "name, email and password are required." });
  }

  if (!canAssignRole(req.user.role)) {
    return res.status(403).json({ success: false, message: "Admin access only." });
  }

  const existing = await User.findOne({ email: String(email).trim().toLowerCase() });
  if (existing) {
    return res.status(409).json({ success: false, message: "A user with this email already exists." });
  }

  const hashed = await bcrypt.hash(password, 12);
  const user = await User.create({
    name: String(name).trim(),
    email: String(email).trim().toLowerCase(),
    password: hashed,
    role: role || "user",
    phone: phone?.trim() || undefined,
    preferredLocation: preferredLocation || undefined,
    isActive: typeof isActive === "boolean" ? isActive : true,
    isEmailVerified: typeof isEmailVerified === "boolean" ? isEmailVerified : false,
  });

  if (user.role === "staff" || user.role === "admin") {
    await notifyAdmins({
      title: "New Team Member",
      body: `${user.name} was added as a ${user.role}.`,
      type: "system_alert"
    });
  }

  return res.status(201).json({ success: true, message: "User created successfully.", user: sanitize(user) });
};

export const updateUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: "User not found." });

  if (!canAssignRole(req.user.role)) {
    return res.status(403).json({ success: false, message: "Admin access only." });
  }

  const { name, email, role, phone, preferredLocation, isActive, isEmailVerified } = req.body;

  if (email !== undefined) {
    const checkEmail = String(email).trim().toLowerCase();
    if (checkEmail !== user.email) {
      const existing = await User.findOne({ email: checkEmail });
      if (existing) {
        return res.status(409).json({ success: false, message: "A user with this email already exists." });
      }
      user.email = checkEmail;
    }
  }

  if (name !== undefined) user.name = String(name).trim();
  if (role !== undefined) user.role = role;
  if (phone !== undefined) user.phone = phone?.trim() || undefined;
  if (preferredLocation !== undefined) user.preferredLocation = preferredLocation || undefined;
  if (isActive !== undefined) user.isActive = Boolean(isActive);
  if (isEmailVerified !== undefined) user.isEmailVerified = Boolean(isEmailVerified);

  await user.save();
  const updated = await User.findById(user._id).select("-password").populate("preferredLocation", "name city");
  return res.status(200).json({ success: true, message: "User updated successfully.", user: updated });
};

export const updateUserStatus = async (req, res) => {
  const { isActive } = req.body;
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive: Boolean(isActive) },
    { new: true }
  ).select("-password");

  if (!user) return res.status(404).json({ success: false, message: "User not found." });
  return res.status(200).json({ success: true, message: "User status updated successfully.", user });
};

export const deleteUser = async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: "User not found." });

  if (user.role === "staff" || user.role === "admin") {
    await notifyAdmins({
      title: "Team Member Removed",
      body: `${user.name} (${user.role}) was removed from the system.`,
      type: "system_alert"
    });
  }

  return res.status(200).json({ success: true, message: "User deleted successfully." });
};