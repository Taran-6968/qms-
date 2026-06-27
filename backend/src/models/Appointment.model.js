import mongoose from "mongoose";

const { Schema, model } = mongoose;

const appointmentSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    branch: {
      type: Schema.Types.ObjectId,
      ref: "Branch",
      required: true,
      index: true,
    },
    service: {
      type: Schema.Types.ObjectId,
      ref: "Service",
      required: true,
      index: true,
    },
    requestedAt: {
      type: Date,
      required: true,
      index: true,
    },
    preferredSlotStartTime: {
      type: Date,
      required: true,
      index: true,
    },
    preferredSlotEndTime: {
      type: Date,
      required: true,
    },
    estimatedWaitMins: {
      type: Number,
      default: 0,
      min: 0,
    },
    isConfirmed: {
      type: Boolean,
      default: false,
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "confirmed", "visited", "cancelled", "no_show"],
      default: "pending",
      index: true,
    },
    isWalkIn: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      trim: true,
      default: undefined,
    },
    // AUTOMATION FIELDS
    token: {
      type: Schema.Types.ObjectId,
      ref: "QueueToken",
      default: undefined,
      index: true,
    },
    tokenIssuedAt: {
      type: Date,
      default: undefined,
    },
    tokenExpiredAt: {
      type: Date,
      default: undefined,
    },
    visitMarkedAt: {
      type: Date,
      default: undefined,
    },
    automationStatus: {
      type: String,
      enum: ["pending", "token_issued", "expired", "completed", "missed"],
      default: "pending",
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

appointmentSchema.index({
  user: 1,
  branch: 1,
  status: 1,
  preferredSlotStartTime: 1,
});
appointmentSchema.index({ branch: 1, status: 1, requestedAt: -1 });

const Appointment = model("Appointment", appointmentSchema);

export default Appointment;