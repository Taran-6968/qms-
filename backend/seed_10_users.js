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

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/qms");
    console.log("✅ Connected to MongoDB...");

    // Clear old data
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
    console.log("🗑️  Cleared old data.\n");

    const pass = await bcrypt.hash("password123", 10);
    const adminPass = await bcrypt.hash("admin@qms", 10);

    // ── ADMIN ──
    await User.create({
      name: "System Admin",
      email: "admin@qms.com",
      password: adminPass,
      role: "admin",
      phone: "9876543210",
      isEmailVerified: true,
    });

    // ── STAFF / DOCTORS ──
    const drGurnoor = await User.create({
      name: "Dr. Gurnoor Singh",
      email: "dr.gurnoor@qms.com",
      password: pass,
      role: "staff",
      phone: "9811100001",
    });

    const drPreeti = await User.create({
      name: "Dr. Preeti Kaur",
      email: "dr.preeti@qms.com",
      password: pass,
      role: "staff",
      phone: "9811100002",
    });

    // ── 10 PATIENTS ──
    const patientData = [
      { name: "Karanveer Singh",   phone: "9901000001", age: 28, priority: "normal"    },
      { name: "Harpreet Kaur",     phone: "9901000002", age: 65, priority: "senior"    },
      { name: "Manpreet Sharma",   phone: "9901000003", age: 34, priority: "normal"    },
      { name: "Gurjot Singh",      phone: "9901000004", age: 45, priority: "normal"    },
      { name: "Simran Bhatia",     phone: "9901000005", age: 72, priority: "senior"    },
      { name: "Rajdeep Gill",      phone: "9901000006", age: 22, priority: "normal"    },
      { name: "Navneet Sandhu",    phone: "9901000007", age: 55, priority: "normal"    },
      { name: "Amandeep Dhaliwal", phone: "9901000008", age: 8,  priority: "emergency" },
      { name: "Prabhjot Bains",    phone: "9901000009", age: 38, priority: "normal"    },
      { name: "Kulwinder Randhawa",phone: "9901000010", age: 60, priority: "senior"    },
    ];

    const patients = [];
    for (let i = 0; i < patientData.length; i++) {
      const p = await User.create({
        name: patientData[i].name,
        email: `patient${i + 1}@example.com`,
        password: pass,
        role: "user",
        phone: patientData[i].phone,
        isEmailVerified: true,
      });
      patients.push({ ...p.toObject(), priority: patientData[i].priority, age: patientData[i].age });
    }
    console.log(`👥 Created 1 Admin, 2 Doctors, 10 Patients.`);

    // ── BRANCH ──
    const branch = await Branch.create({
      name: "Punjab Care Clinic",
      address: "Sector 22, GT Road",
      city: "Ludhiana",
      state: "Punjab",
      pincode: "141001",
      contactPhone: "0161-5001234",
      isActive: true,
    });

    // ── SERVICES ──
    const vaccination = await Service.create({
      name: "Vaccination",
      description: "Routine and emergency vaccination services",
      estimatedDurationMins: 10,
      branch: branch._id,
    });

    const opd = await Service.create({
      name: "General OPD",
      description: "General physician consultation",
      estimatedDurationMins: 15,
      branch: branch._id,
    });

    const dental = await Service.create({
      name: "Dental",
      description: "Dental checkup and treatment",
      estimatedDurationMins: 20,
      branch: branch._id,
    });

    // ── COUNTERS ──
    const counterA = await Counter.create({
      name: "Counter A",
      code: "A",
      branch: branch._id,
      service: vaccination._id,
      staff: drGurnoor._id,
      isOpen: true,
      isOccupied: false,
    });

    const counterB = await Counter.create({
      name: "Counter B",
      code: "B",
      branch: branch._id,
      service: opd._id,
      staff: drPreeti._id,
      isOpen: true,
      isOccupied: false,
    });

    console.log("🏥 Created 1 Branch, 3 Services, 2 Counters.\n");

    // ── PAST 7 DAYS VISIT HISTORY ──
    const comments = [
      "Bahut acha service mila, token system ne time bachaya!",
      "Doctor ne poora time diya, bahut satisfied hoon.",
      "Queue fast thi, 15 minute mein kaam ho gaya.",
      "Biometric check-in bahut convenient tha.",
      "Staff bahut cooperative tha.",
      "Thodi wait thi par service excellent thi.",
      "Digital token system is zabardast!",
    ];

    let historyCount = 0;
    for (let day = 7; day >= 1; day--) {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - day);
      pastDate.setHours(10, 0, 0, 0);

      // 3-5 visits per day from different patients
      const visitsToday = rand(3, 5);
      for (let v = 0; v < visitsToday; v++) {
        const patient = patients[(day * 3 + v) % patients.length];
        const service = v % 3 === 0 ? vaccination : v % 3 === 1 ? opd : dental;
        const waitMins = rand(5, 35);
        const serviceMins = rand(8, 25);

        const arrivalTime  = new Date(pastDate.getTime() + v * 20 * 60000);
        const calledTime   = new Date(arrivalTime.getTime() + waitMins * 60000);
        const endTime      = new Date(calledTime.getTime() + serviceMins * 60000);

        const tok = await QueueToken.create({
          tokenNo: `D${day}${String(v + 1).padStart(2, "0")}`,
          user: patient._id,
          branch: branch._id,
          service: service._id,
          queuePosition: v + 1,
          priority: patient.priority || "normal",
          status: "served",
          arrivalAt: arrivalTime,
          calledAt: calledTime,
          servedAt: endTime,
          issuedForDate: pastDate,
          isCheckedIn: true,
        });

        await VisitHistory.create({
          user: patient._id,
          branch: branch._id,
          service: service._id,
          token: tok._id,
          arrivedAt: arrivalTime,
          startedAt: calledTime,
          endedAt: endTime,
          totalWaitMins: waitMins,
          totalServiceMins: serviceMins,
          feedbackGiven: true,
          rating: rand(3, 5),
          comment: comments[(day + v) % comments.length],
        });
        historyCount++;
      }
    }
    console.log(`📅 Seeded ${historyCount} past visit records (7 days history).\n`);

    // ── TODAY'S LIVE QUEUE (10 tokens — realistic scenario) ──
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const liveQueue = [
      // position 1 — currently being served (Karanveer)
      { patient: 0, service: vaccination, status: "serving",  arrivedMinsAgo: 40, calledMinsAgo: 10, pos: 1 },
      // position 2 — called/next (Harpreet — senior, so priority)
      { patient: 1, service: vaccination, status: "called",   arrivedMinsAgo: 35, calledMinsAgo: 2,  pos: 2 },
      // position 3-6 — waiting for vaccination
      { patient: 2, service: vaccination, status: "waiting",  arrivedMinsAgo: 30, pos: 3 },
      { patient: 3, service: vaccination, status: "waiting",  arrivedMinsAgo: 25, pos: 4 },
      { patient: 4, service: vaccination, status: "waiting",  arrivedMinsAgo: 20, pos: 5 },
      // position 6 — emergency (Amandeep kid, will jump queue)
      { patient: 7, service: vaccination, status: "waiting",  arrivedMinsAgo: 5,  pos: 6, priorityOverride: "emergency" },
      // OPD counter — 4 patients
      { patient: 5, service: opd,         status: "serving",  arrivedMinsAgo: 45, calledMinsAgo: 15, pos: 1 },
      { patient: 6, service: opd,         status: "waiting",  arrivedMinsAgo: 25, pos: 2 },
      { patient: 8, service: opd,         status: "waiting",  arrivedMinsAgo: 15, pos: 3 },
      { patient: 9, service: opd,         status: "waiting",  arrivedMinsAgo: 10, pos: 4 },
    ];

    const liveTokens = [];
    for (const q of liveQueue) {
      const arrivalAt = new Date(Date.now() - q.arrivedMinsAgo * 60000);
      const calledAt  = q.calledMinsAgo ? new Date(Date.now() - q.calledMinsAgo * 60000) : undefined;
      const priority  = q.priorityOverride || patients[q.patient].priority || "normal";

      const tok = await QueueToken.create({
        tokenNo: `T${String(q.pos).padStart(3, "0")}`,
        user: patients[q.patient]._id,
        branch: branch._id,
        service: q.service._id,
        queuePosition: q.pos,
        priority,
        status: q.status,
        arrivalAt,
        calledAt,
        issuedForDate: today,
        isCheckedIn: true,
        estimatedWaitMins: q.pos * (q.service.estimatedDurationMins || 10),
      });
      liveTokens.push(tok);
    }
    console.log(`🔴 Seeded ${liveQueue.length} live tokens for today's queue.\n`);

    // ── APPOINTMENTS (Today + Upcoming) ──
    const slot1 = new Date(); slot1.setHours(17, 0, 0, 0);
    const slot2 = new Date(); slot2.setHours(18, 30, 0, 0);
    const slot3 = new Date(); slot3.setDate(slot3.getDate() + 1); slot3.setHours(10, 0, 0, 0);
    const slot4 = new Date(); slot4.setDate(slot4.getDate() + 2); slot4.setHours(11, 0, 0, 0);

    await Appointment.create({ user: patients[4]._id, branch: branch._id, service: opd._id,         requestedAt: slot1, preferredSlotStartTime: slot1, preferredSlotEndTime: new Date(slot1.getTime() + 30*60000), status: "confirmed", isConfirmed: true,  notes: "Follow-up checkup" });
    await Appointment.create({ user: patients[6]._id, branch: branch._id, service: dental._id,      requestedAt: slot2, preferredSlotStartTime: slot2, preferredSlotEndTime: new Date(slot2.getTime() + 30*60000), status: "pending",   isConfirmed: false, notes: "Tooth pain since 3 days" });
    await Appointment.create({ user: patients[8]._id, branch: branch._id, service: vaccination._id, requestedAt: slot3, preferredSlotStartTime: slot3, preferredSlotEndTime: new Date(slot3.getTime() + 30*60000), status: "confirmed", isConfirmed: true,  notes: "COVID booster dose" });
    await Appointment.create({ user: patients[9]._id, branch: branch._id, service: opd._id,         requestedAt: slot4, preferredSlotStartTime: slot4, preferredSlotEndTime: new Date(slot4.getTime() + 30*60000), status: "pending",   isConfirmed: false, notes: "Diabetes follow-up" });

    console.log(`📋 Seeded 4 appointments (2 today, 2 upcoming).\n`);

    // ── PRINT ANALYSIS SUMMARY ──
    console.log("=".repeat(60));
    console.log("📊  10-USER DATASET ANALYSIS SUMMARY");
    console.log("=".repeat(60));

    console.log("\n👥 USERS:");
    console.log("   • 1 Admin  |  2 Doctors  |  10 Patients");
    console.log("   • Normal priority : 6 patients");
    console.log("   • Senior priority : 3 patients (age 60+)");
    console.log("   • Emergency       : 1 patient  (child age 8)");

    console.log("\n🏥 SERVICES BREAKDOWN (Today's Queue):");
    console.log("   • Vaccination : 6 tokens  (Counter A — Dr. Gurnoor)");
    console.log("   • General OPD : 4 tokens  (Counter B — Dr. Preeti)");

    console.log("\n🔴 LIVE QUEUE STATUS:");
    console.log("   • Serving  : 2  (1 per counter)");
    console.log("   • Called   : 1  (Harpreet — next up)");
    console.log("   • Waiting  : 7");
    console.log("   • Emergency: 1  (Amandeep, age 8 — should be prioritized!)");

    console.log("\n📅 HISTORICAL DATA (7 days):");
    console.log(`   • ${historyCount} visits recorded`);
    console.log("   • Avg wait time range : 5 – 35 mins");
    console.log("   • Avg service time    : 8 – 25 mins");
    console.log("   • Ratings             : 3 – 5 stars");

    console.log("\n📋 APPOINTMENTS:");
    console.log("   • Today     : 2  (1 confirmed, 1 pending)");
    console.log("   • Upcoming  : 2  (1 confirmed, 1 pending)");

    console.log("\n🔑 LOGIN CREDENTIALS:");
    console.log("   Admin   → admin@qms.com       / admin@qms");
    console.log("   Doctor1 → dr.gurnoor@qms.com  / password123");
    console.log("   Doctor2 → dr.preeti@qms.com   / password123");
    console.log("   Patient → patient1@example.com/ password123");
    console.log("=".repeat(60));

    process.exit(0);
  } catch (err) {
    console.error("❌ Seeding failed:", err);
    process.exit(1);
  }
};

seed();
