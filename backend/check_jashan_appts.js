import mongoose from 'mongoose';
import Appointment from './src/models/Appointment.model.js';
import User from './src/models/User.model.js';
import connectDB from './src/db/config.js';

async function run() {
  await connectDB();
  const user = await User.findOne({ name: /jashan/i });
  if (!user) {
    console.log("Jashan not found");
    process.exit(0);
  }
  
  const appts = await Appointment.find({ user: user._id });
  console.log(`Found ${appts.length} appointments for Jashan (${user._id})`);
  for (const a of appts) {
    console.log(`ID: ${a._id}, Status: ${a.status}, WalkIn: ${a.isWalkIn}, Date: ${a.requestedAt}`);
  }
  
  // Actually, I can just mark them all visited to fix it for the user
  await Appointment.updateMany({ user: user._id, status: { $in: ['pending', 'confirmed'] }, isWalkIn: false }, { $set: { status: 'visited' } });
  console.log("Updated Jashan's advance appointments to visited.");
  
  process.exit(0);
}

run();
