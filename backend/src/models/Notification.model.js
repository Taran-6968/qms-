import mongoose from "mongoose";

const { Schema, model } = mongoose;

const notificationSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    body: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: [
        "token_assigned",
        "your_turn_near",
        "token_called",
        "service_started",
        "service_ended",
        "queue_delayed",
        "queue_cancelled",
        "appointment_token_issued",
        "appointment_missed",
        "appointment_reminder",
        "system_alert",
      ],
      required: true,
      index: true,
    },
    relatedToken: {
      type: Schema.Types.ObjectId,
      ref: "QueueToken",
      default: undefined,
      index: true,
    },
    relatedAppointment: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      default: undefined,
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
      index: true,
    },
    sentVia: {
      type: String,
      enum: ["email", "push", "both"],
      required: true,
      index: true,
    },
    payload: {
      type: Schema.Types.Mixed,
      default: undefined,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

notificationSchema.virtual("isRead").get(function () {
  return Boolean(this.readAt);
});

notificationSchema.index({ user: 1, readAt: 1 });
notificationSchema.index({ type: 1, createdAt: -1 });

const Notification = model("Notification", notificationSchema);

export default Notification;