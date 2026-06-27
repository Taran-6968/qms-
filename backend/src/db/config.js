import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.model.js";
import { config } from "dotenv";

config();

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/queue_management";

const connectDb = async () => {
  try {
    const conn = await mongoose.connect(MONGO_URI);
    console.log("MongoDB Connected:", conn.connection.host);

    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPass = process.env.ADMIN_PASS;

    if (adminEmail && adminPass) {
      const existingAdmin = await User.findOne({ email: adminEmail });
      if (!existingAdmin) {
        const hashedPassword = await bcrypt.hash(adminPass, 12);
        await User.create({
          name: "Admin",
          email: adminEmail,
          password: hashedPassword,
          role: "admin",
          isActive: true,
        });
        console.log("Admin user created.");
      }
    } else {
      console.log("Admin seed skipped: ADMIN_EMAIL or ADMIN_PASS missing.");
    }
  } catch (err) {
    console.error("DB Connection Error:", err.message);
    process.exit(1);
  }
};

export default connectDb;
