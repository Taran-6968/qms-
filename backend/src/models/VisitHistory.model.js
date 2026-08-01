import mongoose from "mongoose";

const { Schema, model } = mongoose;

const visitHistorySchema = new Schema(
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
    appointment: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      default: undefined,
      index: true,
    },
    token: {
      type: Schema.Types.ObjectId,
      ref: "QueueToken",
      required: true,
      index: true,
    },
    arrivedAt: {
      type: Date,
      required: true,
    },
    startedAt: {
      type: Date,
      required: true,
    },
    endedAt: {
      type: Date,
      required: true,
    },
    totalWaitMins: {
      type: Number,
      required: true,
      min: 0,
    },
    totalServiceMins: {
      type: Number,
      required: true,
      min: 0,
    },
    feedbackGiven: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

visitHistorySchema.index({ user: 1, arrivedAt: -1 });
visitHistorySchema.index({ branch: 1, service: 1, arrivedAt: 1 });

const VisitHistory = model("VisitHistory", visitHistorySchema);

export default VisitHistory;