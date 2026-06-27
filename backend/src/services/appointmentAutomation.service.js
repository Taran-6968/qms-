import mongoose from "mongoose";
import Appointment from "../models/Appointment.model.js";
import QueueToken from "../models/QueueToken.model.js";
import Notification from "../models/Notification.model.js";
import Counter from "../models/Counter.model.js";

const makeTokenNo = (n) => String(n).padStart(3, "0");

async function notify(user, title, body, type, relatedAppointment, relatedToken, payload) {
  return Notification.create({
    user,
    title,
    body,
    type,
    relatedAppointment,
    relatedToken,
    sentVia: "push",
    payload,
  });
}

export async function generateTokenForAppointment(appointmentId, session = null) {
  const appointment = await Appointment.findById(appointmentId)
    .populate("branch", "name")
    .populate("service", "name")
    .session(session);
  if (!appointment) throw new Error("Appointment not found");
  if (appointment.token) return appointment.token;

  if (appointment.status === "cancelled" || appointment.status === "no_show") {
    throw new Error("Cannot generate token for cancelled/no-show appointment");
  }

  const appDate = new Date(appointment.requestedAt);
  const startOfDay = new Date(appDate);
  startOfDay.setHours(0, 0, 0, 0);

  const lastToken = await QueueToken.findOne({
    branch: appointment.branch._id,
    issuedForDate: startOfDay,
  })
    .sort({ queuePosition: -1 })
    .session(session);
  const nextPosition = (lastToken?.queuePosition || 0) + 1;
  const tokenNo = makeTokenNo(nextPosition);

  const tokenDocs = await QueueToken.create(
    [
      {
        tokenNo,
        appointment: appointment._id,
        user: appointment.user,
        branch: appointment.branch._id,
        service: appointment.service._id,
        queuePosition: nextPosition,
        priority: "normal",
        status: "waiting",
        arrivalAt: appDate,
        estimatedWaitMins: appointment.estimatedWaitMins || 0,
        issuedForDate: startOfDay,
        isCheckedIn: appointment.isWalkIn === true,
      },
    ],
    { session }
  );

  const createdToken = tokenDocs[0];

  appointment.token = createdToken._id;
  appointment.tokenIssuedAt = new Date();
  appointment.automationStatus = "token_issued";
  await appointment.save({ session });

  const openCounter = await Counter.findOne({
    branch: appointment.branch._id,
    service: appointment.service._id,
    isOpen: true,
    isOccupied: false,
  }).session(session);
  if (openCounter) {
    openCounter.currentToken = createdToken._id;
    openCounter.isOccupied = true;
    await openCounter.save({ session });
    createdToken.counter = openCounter._id;
    createdToken.status = "called";
    createdToken.calledAt = new Date();
    await createdToken.save({ session });
  }

  const slotTime = appointment.preferredSlotStartTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  await notify(
    appointment.user,
    "Your token is ready",
    `Token ${createdToken.tokenNo} for "${appointment.service.name}" at ${appointment.branch.name} is ready. Please arrive near your slot (${slotTime}).`,
    "appointment_token_issued",
    appointment._id,
    createdToken._id,
    { tokenNo: createdToken.tokenNo, branch: appointment.branch.name, service: appointment.service.name }
  );

  return createdToken;
}

export async function processTodaysAppointments() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const appointments = await Appointment.find({
    requestedAt: { $gte: today, $lt: tomorrow },
    status: { $in: ["pending", "confirmed"] },
    token: { $exists: false },
    automationStatus: { $ne: "token_issued" },
  });

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    for (const app of appointments) {
      await generateTokenForAppointment(app._id, session);
    }
    await session.commitTransaction();
  } catch (err) {
    await session.abortTransaction();
    console.error("Error processing today's appointments:", err);
  } finally {
    session.endSession();
  }
}

export async function expireStaleAppointmentTokens() {
  const graceMinutes = 30;
  const now = new Date();

  const staleAppointments = await Appointment.find({
    token: { $exists: true },
    automationStatus: "token_issued",
    preferredSlotEndTime: { $lt: new Date(now.getTime() - graceMinutes * 60000) },
  }).populate("token");

  for (const app of staleAppointments) {
    const token = app.token;
    if (token && token.status !== "served" && token.status !== "cancelled") {
      token.status = "no_show";
      token.noShowDetectedAt = now;
      await token.save();

      app.status = "no_show";
      app.automationStatus = "missed";
      app.tokenExpiredAt = now;
      await app.save();

      await notify(
        app.user,
        "Appointment window ended",
        `Your appointment for ${app.service.name} at ${app.branch.name} has ended. The token ${token.tokenNo} is no longer active.`,
        "appointment_missed",
        app._id,
        token._id,
        {}
      );
    }
  }
}