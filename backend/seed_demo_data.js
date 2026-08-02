import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import User from "./src/models/User.model.js";
import Branch from "./src/models/Branch.model.js";
import Service from "./src/models/Service.model.js";
import Counter from "./src/models/Counter.model.js";
import QueueToken from "./src/models/QueueToken.model.js";
import Appointment from "./src/models/Appointment.model.js";
import VisitHistory from "./src/models/VisitHistory.model.js";
import Notification from "./src/models/Notification.model.js";

dotenv.config();

const seedDemoData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/qms");
    console.log("Connected to MongoDB...");

    // Clear existing data for fresh demo
    await Promise.all([
      User.deleteMany({}),
      Branch.deleteMany({}),
      Service.deleteMany({}),
      Counter.deleteMany({}),
      QueueToken.deleteMany({}),
      Appointment.deleteMany({}),
      VisitHistory.deleteMany({}),
      Notification.deleteMany({}),
    ]);
    console.log("Cleared old collections.");

    const hashedPassword = await bcrypt.hash("password123", 10);
    const adminPassword = await bcrypt.hash("admin@qms", 10);

    // 1. Create Admin
    const admin = await User.create({
      name: "System Admin",
      email: "admin@qms.com",
      password: adminPassword,
      role: "admin",
      phone: "9876543210",
      isEmailVerified: true,
    });

    // 2. Create Staff Users
    const staff1 = await User.create({
      name: "Dr. Rajesh Sharma",
      email: "dr.rajesh@qms.com",
      password: hashedPassword,
      role: "staff",
      phone: "9811122233",
    });

    const staff2 = await User.create({
      name: "Dr. Priya Patel",
      email: "dr.priya@qms.com",
      password: hashedPassword,
      role: "staff",
      phone: "9822233344",
    });

    // 3. Create Sample Patients
    const patients = [];
    const patientNames = [
      "Aarav Mehta", "Ananya Singh", "Rohan Verma", "Isha Gupta",
      "Kabir Sharma", "Diya Kapoor", "Vihaan Joshi", "Sanya Malhotra"
    ];

    for (let i = 0; i < patientNames.length; i++) {
      const patient = await User.create({
        name: patientNames[i],
        email: `patient${i + 1}@example.com`,
        password: hashedPassword,
        role: "user",
        phone: `99000${10000 + i}`,
      });
      patients.push(patient);
    }
    console.log(`Created 1 Admin, 2 Staff, and ${patients.length} Patients.`);

    // 4. Create Branches
    const branch1 = await Branch.create({
      name: "City Care Central Hospital",
      address: "Sector 17, Main Road",
      city: "Chandigarh",
      state: "Punjab",
      pincode: "160017",
      contactPhone: "0172-2345678",
      isActive: true,
    });

    const branch2 = await Branch.create({
      name: "Metro Wellness Center",
      address: "Model Town",
      city: "Jalandhar",
      state: "Punjab",
      pincode: "144001",
      contactPhone: "0181-8765432",
      isActive: true,
    });

    // 5. Create Services
    const service1 = await Service.create({
      name: "General Physician OPD",
      code: "OPD",
      description: "General health checkup and consultation",
      estimatedDurationMins: 15,
      branch: branch1._id,
      isActive: true,
    });

    const service2 = await Service.create({
      name: "Cardiology Consultation",
      code: "CARD",
      description: "Heart checkup and ECG analysis",
      estimatedDurationMins: 25,
      branch: branch1._id,
      isActive: true,
    });

    const service3 = await Service.create({
      name: "Dental Care & Cleaning",
      code: "DENT",
      description: "Dental checkup, scaling & extractions",
      estimatedDurationMins: 20,
      branch: branch2._id,
      isActive: true,
    });

    // 6. Create Counters
    await Counter.create({
      name: "OPD Cabin 101",
      code: "C-101",
      branch: branch1._id,
      service: service1._id,
      staff: staff1._id,
      isOpen: true,
      isOccupied: false,
    });

    await Counter.create({
      name: "Cardio Counter 202",
      code: "C-202",
      branch: branch1._id,
      service: service2._id,
      staff: staff2._id,
      isOpen: true,
      isOccupied: false,
    });

    // 7. Seed Past 7 Days Visit History & Feedback (for Analytics & Feedback page)
    const commentsList = [
      "Very fast service and helpful doctor!",
      "Queue moved smoothly. Doctor gave enough time.",
      "Clean facility and polite staff at the counter.",
      "Slight waiting time, but consultation was great.",
      "Excellent experience, token system saved a lot of time!"
    ];

    for (let day = 7; day >= 1; day--) {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - day);

      for (let j = 0; j < 3; j++) {
        const patient = patients[(day + j) % patients.length];
        const serv = j % 2 === 0 ? service1 : service2;
        
        const tokenNo = `OPD00${day}${j + 1}`;
        const dummyToken = await QueueToken.create({
          tokenNo,
          user: patient._id,
          branch: branch1._id,
          service: serv._id,
          queuePosition: j + 1,
          status: "served",
          arrivalAt: new Date(pastDate.getTime() - 40 * 60000),
          calledAt: new Date(pastDate.getTime() - 20 * 60000),
          servedAt: pastDate,
          issuedForDate: pastDate,
          isCheckedIn: true,
        });

        await VisitHistory.create({
          user: patient._id,
          branch: branch1._id,
          service: serv._id,
          token: dummyToken._id,
          arrivedAt: new Date(pastDate.getTime() - 40 * 60000),
          startedAt: new Date(pastDate.getTime() - 20 * 60000),
          endedAt: pastDate,
          totalWaitMins: 20,
          totalServiceMins: 20,
          feedbackGiven: true,
          rating: 4 + (j % 2),
          comment: commentsList[(day + j) % commentsList.length],
        });
      }
    }
    console.log("Seeded 21 past visit records with customer feedback.");

    // 8. Seed Today's Live Tokens (Active Queue)
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const liveToken1 = await QueueToken.create({
      tokenNo: "OPD001",
      user: patients[0]._id,
      branch: branch1._id,
      service: service1._id,
      queuePosition: 1,
      priority: "normal",
      status: "serving",
      arrivalAt: new Date(Date.now() - 30 * 60000),
      calledAt: new Date(Date.now() - 10 * 60000),
      issuedForDate: today,
      isCheckedIn: true,
    });

    const liveToken2 = await QueueToken.create({
      tokenNo: "OPD002",
      user: patients[1]._id,
      branch: branch1._id,
      service: service1._id,
      queuePosition: 2,
      priority: "vip",
      status: "called",
      arrivalAt: new Date(Date.now() - 20 * 60000),
      calledAt: new Date(Date.now() - 2 * 60000),
      issuedForDate: today,
      isCheckedIn: true,
    });

    const liveToken3 = await QueueToken.create({
      tokenNo: "OPD003",
      user: patients[2]._id,
      branch: branch1._id,
      service: service1._id,
      queuePosition: 3,
      priority: "normal",
      status: "waiting",
      arrivalAt: new Date(Date.now() - 10 * 60000),
      issuedForDate: today,
      isCheckedIn: true,
    });

    const liveToken4 = await QueueToken.create({
      tokenNo: "OPD004",
      user: patients[3]._id,
      branch: branch1._id,
      service: service1._id,
      queuePosition: 4,
      priority: "normal",
      status: "waiting",
      arrivalAt: new Date(Date.now() - 5 * 60000),
      issuedForDate: today,
      isCheckedIn: true,
    });

    console.log("Seeded Live Queue (1 Serving, 1 Called, 2 Waiting).");

    // 9. Seed Appointments (Today & Upcoming)
    const apptDate1 = new Date();
    apptDate1.setHours(18, 0, 0, 0);

    const apptDate2 = new Date();
    apptDate2.setDate(apptDate2.getDate() + 1);
    apptDate2.setHours(10, 0, 0, 0);

    await Appointment.create({
      user: patients[4]._id,
      branch: branch1._id,
      service: service1._id,
      requestedAt: apptDate1,
      preferredSlotStartTime: apptDate1,
      preferredSlotEndTime: new Date(apptDate1.getTime() + 30 * 60000),
      status: "confirmed",
      isConfirmed: true,
      notes: "Routine evening checkup",
    });

    await Appointment.create({
      user: patients[5]._id,
      branch: branch1._id,
      service: service2._id,
      requestedAt: apptDate2,
      preferredSlotStartTime: apptDate2,
      preferredSlotEndTime: new Date(apptDate2.getTime() + 30 * 60000),
      status: "pending",
      notes: "ECG checkup requested",
    });

    console.log("Seeded Upcoming Appointments.");
    console.log("\n==============================================");
    console.log("🎉 DEMO DATA SEEDED SUCCESSFULLY!");
    console.log("==============================================");
    console.log("Admin Login:    admin@qms.com  /  admin@qms");
    console.log("Staff 1 Login:  dr.rajesh@qms.com  /  password123");
    console.log("Patient Login:  patient1@example.com / password123");
    console.log("==============================================");

    process.exit(0);
  } catch (err) {
    console.error("Seeding failed:", err);
    process.exit(1);
  }
};

seedDemoData();
