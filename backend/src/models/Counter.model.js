// src/models/Counter.model.js
import mongoose from "mongoose";

const { Schema, model } = mongoose;

const counterSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    code: {
      type: String,
      required: true,
      uppercase: true,
      index: true,
      unique: true,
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
      default: undefined,
      index: true,
    },
    currentToken: {
      type: Schema.Types.ObjectId,
      ref: "QueueToken",
      default: undefined,
      index: true,
    },
    isOccupied: {
      type: Boolean,
      default: false,
      index: true,
    },
    lastServedAt: {
      type: Date,
      default: undefined,
      index: true,
    },
    isOpen: {
      type: Boolean,
      default: true,
      index: true,
    },
    staff: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: undefined,
      index: true,
    },
    isOnBreak: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

counterSchema.index({ branch: 1, isOpen: 1, isOccupied: 1 });

const Counter = model("Counter", counterSchema);

export default Counter;