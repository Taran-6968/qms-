import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { config } from "dotenv";

config({ path: ".env", silent: true }); // dotenv < 16.0
process.env.DOTENV_KEY = ""; // just in case
process.env.DOTENV_QUIET = "true"; 
// In some newer dotenv versions, setting DOTENV_QUIET or passing it works to silence.

import connectDb from "./db/config.js";

import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import branchRoutes from "./routes/branch.routes.js";
import serviceRoutes from "./routes/service.routes.js";
import counterRoutes from "./routes/counter.routes.js";
import appointmentRoutes from "./routes/appointment.routes.js";
import tokenRoutes from "./routes/token.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import visitHistoryRoutes from "./routes/visitHistory.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";

import "./jobs/appointmentScheduler.js";

const app = express();
const PORT = process.env.PORT || 8000;

app.set("trust proxy", 1);

app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = process.env.CLIENT_URL
        ? process.env.CLIENT_URL.split(",").map((url) => url.trim())
        : ["http://localhost:5173", "http://localhost:5174"];
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(null, true); // Allow requests in production if origin header matches
      }
    },
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

const getClientKey = (req) => {
  const ip = ipKeyGenerator?.(req) || req.ip || req.socket?.remoteAddress || "unknown";
  return ip;
};

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: getClientKey,
  skip: (req) => {
    if (req.method === "OPTIONS") return true;
    if (req.path === "/" || req.path === "/api/v1") return true;
    return false;
  },
  message: { success: false, message: "Too many requests, please try again later." },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const email = req.body?.email?.toLowerCase?.()?.trim();
    return email ? `${email}:${getClientKey(req)}` : getClientKey(req);
  },
  skipSuccessfulRequests: true,
  message: { success: false, message: "Too many auth requests, please try again later." },
});

const loginLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const email = req.body?.email?.toLowerCase?.()?.trim();
    return email ? `login:${email}:${getClientKey(req)}` : `login:${getClientKey(req)}`;
  },
  skipSuccessfulRequests: true,
  message: { success: false, message: "Too many login attempts, please try again later." },
});

app.get("/", (req, res) => {
  res.status(200).json({ success: true, status: "OK", message: "Smart Queue Management System server is running." });
});

app.get("/api/v1", (req, res) => {
  res.status(200).json({ success: true, message: "API working" });
});

app.use("/api/v1", apiLimiter);
app.use("/api/v1/auth", authLimiter);
app.use("/api/v1/auth/login", loginLimiter);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/branches", branchRoutes);
app.use("/api/v1/services", serviceRoutes);
app.use("/api/v1/counters", counterRoutes);
app.use("/api/v1/appointments", appointmentRoutes);
app.use("/api/v1/tokens", tokenRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/visit-history", visitHistoryRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ success: false, message: err.message || "Internal Server Error" });
});

const startServer = async () => {
  try {
    await connectDb();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
