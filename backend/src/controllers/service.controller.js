import Service from "../models/Service.model.js";
import Branch from "../models/Branch.model.js";

const toBool = (value, fallback = undefined) => {
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (value.toLowerCase() === "true") return true;
    if (value.toLowerCase() === "false") return false;
  }
  return fallback;
};

export const listServices = async (req, res) => {
  const { branch, isVisible, page = 1, limit = 10 } = req.query;

  const query = {};
  if (branch) query.branch = branch;
  if (isVisible !== undefined) query.isVisible = isVisible === "true";

  const pageNumber = Math.max(Number(page) || 1, 1);
  const limitNumber = Math.min(Math.max(Number(limit) || 10, 1), 100);
  const skip = (pageNumber - 1) * limitNumber;

  const [services, total] = await Promise.all([
    Service.find(query).populate("branch", "name city").sort({ createdAt: -1 }).skip(skip).limit(limitNumber).lean(),
    Service.countDocuments(query),
  ]);

  return res.status(200).json({
    success: true,
    services,
    pagination: { total, page: pageNumber, limit: limitNumber, pages: Math.ceil(total / limitNumber) },
  });
};

export const getService = async (req, res) => {
  const service = await Service.findById(req.params.id).populate("branch", "name city state");
  if (!service) {
    return res.status(404).json({ success: false, message: "Service not found." });
  }
  return res.status(200).json({ success: true, service });
};

export const createService = async (req, res) => {
  const { name, description, estimatedDurationMins, isPhysical, isVisible, branch } = req.body;

  if (!name || !estimatedDurationMins || !branch) {
    return res.status(400).json({ success: false, message: "name, estimatedDurationMins and branch are required." });
  }

  if (Number(estimatedDurationMins) < 1) {
    return res.status(400).json({ success: false, message: "estimatedDurationMins must be at least 1." });
  }

  const branchExists = await Branch.findById(branch).select("_id");
  if (!branchExists) {
    return res.status(404).json({ success: false, message: "Branch not found." });
  }

  const service = await Service.create({
    name: String(name).trim(),
    description: description?.trim() || undefined,
    estimatedDurationMins: Number(estimatedDurationMins),
    isPhysical: toBool(isPhysical, true),
    isVisible: toBool(isVisible, true),
    branch,
  });

  const populated = await Service.findById(service._id).populate("branch", "name city");
  return res.status(201).json({ success: true, message: "Service created successfully.", service: populated });
};

export const updateService = async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    return res.status(404).json({ success: false, message: "Service not found." });
  }

  const { name, description, estimatedDurationMins, isPhysical, isVisible, branch } = req.body;

  if (name !== undefined) service.name = String(name).trim();
  if (description !== undefined) service.description = String(description).trim() || undefined;
  if (estimatedDurationMins !== undefined) {
    if (Number(estimatedDurationMins) < 1) {
      return res.status(400).json({ success: false, message: "estimatedDurationMins must be at least 1." });
    }
    service.estimatedDurationMins = Number(estimatedDurationMins);
  }
  if (isPhysical !== undefined) service.isPhysical = toBool(isPhysical, service.isPhysical);
  if (isVisible !== undefined) service.isVisible = toBool(isVisible, service.isVisible);
  if (branch !== undefined) {
    const exists = await Branch.findById(branch).select("_id");
    if (!exists) {
      return res.status(404).json({ success: false, message: "Branch not found." });
    }
    service.branch = branch;
  }

  await service.save();
  const updated = await Service.findById(service._id).populate("branch", "name city");
  return res.status(200).json({ success: true, message: "Service updated successfully.", service: updated });
};

export const deleteService = async (req, res) => {
  const service = await Service.findByIdAndDelete(req.params.id);
  if (!service) {
    return res.status(404).json({ success: false, message: "Service not found." });
  }
  return res.status(200).json({ success: true, message: "Service deleted successfully." });
};