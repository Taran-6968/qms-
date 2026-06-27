import mongoose from "mongoose";

const { Schema, model } = mongoose;

const serviceSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 800,
      default: undefined,
    },
    estimatedDurationMins: {
      type: Number,
      required: true,
      min: 1,
      max: 1440,
    },
    isPhysical: {
      type: Boolean,
      default: true,
    },
    isVisible: {
      type: Boolean,
      default: true,
      index: true,
    },
    branch: {
      type: Schema.Types.ObjectId,
      ref: "Branch",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

serviceSchema.index({ branch: 1, isVisible: 1 });

const Service = model("Service", serviceSchema);

export default Service;