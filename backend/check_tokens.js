import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();
import QueueToken from './src/models/QueueToken.model.js';

mongoose.connect(process.env.MONGO_URI).then(async () => {
  const tokens = await QueueToken.find({status: { "$in": ['serving', 'called'] }}).lean();
  console.log(tokens.map(t => ({no: t.tokenNo, status: t.status, branch: t.branch, service: t.service})));
  process.exit();
});
