import jwt from "jsonwebtoken";

const isLoggedIn = (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ success: false, message: "JWT secret is not configured." });
    }

    if (!token) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.id, email: decoded.email, role: decoded.role };
    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ success: false, message: "Session expired. Please login again." });
    }
    return res.status(401).json({ success: false, message: "Invalid token." });
  }
};

const isAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ success: false, message: "Authentication required." });
  if (req.user.role !== "admin") return res.status(403).json({ success: false, message: "Admin access only." });
  return next();
};

// Both admin and staff can access management features (list users, etc.)
const isManagerOrAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ success: false, message: "Authentication required." });
  if (req.user.role !== "admin" && req.user.role !== "staff") {
    return res.status(403).json({ success: false, message: "Admin or staff access only." });
  }
  return next();
};

const isStaffOrAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ success: false, message: "Authentication required." });
  if (req.user.role !== "admin" && req.user.role !== "staff") {
    return res.status(403).json({ success: false, message: "Staff or admin access only." });
  }
  return next();
};

// Keep legacy alias
const isStaff = isStaffOrAdmin;

export { isLoggedIn, isAdmin, isManagerOrAdmin, isStaff, isStaffOrAdmin };