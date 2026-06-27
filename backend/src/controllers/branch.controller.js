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

export const listBranches = async (req, res) => {
  const { search = "", city, state, isActive, page = 1, limit = 10 } = req.query;

  const query = {};
  if (search?.trim()) {
    query.$or = [
      { name: { $regex: search.trim(), $options: "i" } },
      { city: { $regex: search.trim(), $options: "i" } },
      { address: { $regex: search.trim(), $options: "i" } },
    ];
  }
  if (city) query.city = { $regex: city.trim(), $options: "i" };
  if (state) query.state = { $regex: state.trim(), $options: "i" };
  if (isActive !== undefined) query.isActive = isActive === "true";

  const pageNumber = Math.max(Number(page) || 1, 1);
  const limitNumber = Math.min(Math.max(Number(limit) || 10, 1), 100);
  const skip = (pageNumber - 1) * limitNumber;

  const [branches, total] = await Promise.all([
    Branch.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNumber).lean(),
    Branch.countDocuments(query),
  ]);

  return res.status(200).json({
    success: true,
    branches,
    pagination: { total, page: pageNumber, limit: limitNumber, pages: Math.ceil(total / limitNumber) },
  });
};

export const getBranch = async (req, res) => {
  const branch = await Branch.findById(req.params.id);
  if (!branch) {
    return res.status(404).json({ success: false, message: "Branch not found." });
  }
  return res.status(200).json({ success: true, branch });
};

export const createBranch = async (req, res) => {
  const { name, address, city, state, pincode, contactPhone, contactEmail, maxCapacity, isActive } = req.body;

  if (!name || !address || !city || !state || !pincode) {
    return res.status(400).json({ success: false, message: "name, address, city, state and pincode are required." });
  }

  const branch = await Branch.create({
    name: String(name).trim(),
    address: String(address).trim(),
    city: String(city).trim(),
    state: String(state).trim(),
    pincode: String(pincode).trim(),
    contactPhone: contactPhone?.trim() || undefined,
    contactEmail: contactEmail?.trim().toLowerCase() || undefined,
    maxCapacity: maxCapacity !== undefined ? Number(maxCapacity) : 50,
    isActive: toBool(isActive, true),
  });

  return res.status(201).json({ success: true, message: "Branch created successfully.", branch });
};

export const updateBranch = async (req, res) => {
  const branch = await Branch.findById(req.params.id);
  if (!branch) {
    return res.status(404).json({ success: false, message: "Branch not found." });
  }

  const { name, address, city, state, pincode, contactPhone, contactEmail, maxCapacity, isActive } = req.body;

  if (name !== undefined) branch.name = String(name).trim();
  if (address !== undefined) branch.address = String(address).trim();
  if (city !== undefined) branch.city = String(city).trim();
  if (state !== undefined) branch.state = String(state).trim();
  if (pincode !== undefined) branch.pincode = String(pincode).trim();
  if (contactPhone !== undefined) branch.contactPhone = String(contactPhone).trim() || undefined;
  if (contactEmail !== undefined) branch.contactEmail = String(contactEmail).trim().toLowerCase() || undefined;
  if (maxCapacity !== undefined) {
    if (Number(maxCapacity) < 1) {
      return res.status(400).json({ success: false, message: "maxCapacity must be at least 1." });
    }
    branch.maxCapacity = Number(maxCapacity);
  }
  if (isActive !== undefined) branch.isActive = toBool(isActive, branch.isActive);

  await branch.save();
  return res.status(200).json({ success: true, message: "Branch updated successfully.", branch });
};

export const updateBranchStatus = async (req, res) => {
  const { isActive } = req.body;
  if (typeof isActive !== "boolean" && typeof isActive !== "string") {
    return res.status(400).json({ success: false, message: "isActive must be boolean." });
  }

  const branch = await Branch.findByIdAndUpdate(
    req.params.id,
    { isActive: toBool(isActive, true) },
    { new: true }
  );

  if (!branch) {
    return res.status(404).json({ success: false, message: "Branch not found." });
  }

  return res.status(200).json({
    success: true,
    message: `Branch ${branch.isActive ? "activated" : "deactivated"} successfully.`,
    branch,
  });
};

export const deleteBranch = async (req, res) => {
  const branch = await Branch.findByIdAndDelete(req.params.id);
  if (!branch) {
    return res.status(404).json({ success: false, message: "Branch not found." });
  }
  return res.status(200).json({ success: true, message: "Branch deleted successfully." });
};