import mongoose from 'mongoose';
import dotenv from 'dotenv';
import QueueToken from './src/models/QueueToken.model.js';

dotenv.config();

mongoose.connect(process.env.MONGO_URI).then(async () => {
  const res = await QueueToken.updateMany({ status: 'waiting' }, { $set: { isCheckedIn: true } });
  console.log('Updated tokens to isCheckedIn: true:', res.modifiedCount);
  process.exit(0);
}).catch(console.error);
