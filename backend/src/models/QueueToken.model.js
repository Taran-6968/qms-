import mongoose from "mongoose";

const { Schema, model } = mongoose;

const queueTokenSchema = new Schema(
  {
    tokenNo: {
      type: String,
      required: true,
      index: true,
    },
    appointment: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      index: true,
    },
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
    counter: {
      type: Schema.Types.ObjectId,
      ref: "Counter",
      default: undefined,
      index: true,
    },
    queuePosition: {
      type: Number,
      required: true,
      index: true,
    },
    estimatedWaitMins: {
      type: Number,
      default: 0,
      min: 0,
    },
    arrivalAt: {
      type: Date,
      default: undefined,
      index: true,
    },
    calledAt: {
      type: Date,
      default: undefined,
      index: true,
    },
    servedAt: {
      type: Date,
      default: undefined,
      index: true,
    },
    noShowDetectedAt: {
      type: Date,
      default: undefined,
      index: true,
    },
    status: {
      type: String,
      enum: ["waiting", "called", "serving", "served", "cancelled", "no_show", "paused"],
      default: "waiting",
      index: true,
    },
    priority: {
      type: String,
      enum: ["normal", "senior", "vip", "emergency"],
      default: "normal",
      index: true,
    },
    isTransferred: {
      type: Boolean,
      default: false,
    },
    transferFromToken: {
      type: Schema.Types.ObjectId,
      ref: "QueueToken",
      default: undefined,
    },
    issuedForDate: {
      type: Date,
      default: undefined,
      index: true,
    },
    isCheckedIn: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

queueTokenSchema.index({
  branch: 1,
  service: 1,
  status: 1,
  queuePosition: 1,
});
queueTokenSchema.index({ user: 1, status: 1 });
queueTokenSchema.index({ counter: 1, status: 1, servedAt: 1 });

const QueueToken = model("QueueToken", queueTokenSchema);

export default QueueToken;