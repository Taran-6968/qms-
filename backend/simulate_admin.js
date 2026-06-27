import mongoose from 'mongoose';
import dotenv from 'dotenv';
import QueueToken from './src/models/QueueToken.model.js';

dotenv.config();

const simulateAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    
    // Find waiting tokens
    const tokens = await QueueToken.find({ status: 'waiting' }).sort({ queuePosition: 1 }).limit(2);
    
    for (const token of tokens) {
      console.log(`Processing Token: ${token.tokenNo}`);
      
      const now = new Date();
      token.status = 'called';
      token.calledAt = now;
      await token.save();
      console.log(`${token.tokenNo} is Called`);
      
      await new Promise(r => setTimeout(r, 1000));
      
      token.status = 'serving';
      await token.save();
      console.log(`${token.tokenNo} is Serving`);
      
      await new Promise(r => setTimeout(r, 1000));
      
      const VisitHistory = (await import('./src/models/VisitHistory.model.js')).default;

      token.status = 'served';
      token.servedAt = new Date();
      await token.save();
      
      const arrivedAt = token.arrivalAt || token.createdAt;
      const startedAt = token.calledAt || token.arrivalAt || token.createdAt;
      const endedAt = new Date();
      
      await VisitHistory.create({
        user: token.user,
        branch: token.branch,
        service: token.service,
        appointment: token.appointment || undefined,
        token: token._id,
        arrivedAt,
        startedAt,
        endedAt,
        totalWaitMins: Math.max(0, Math.round((startedAt - arrivedAt) / 60000)),
        totalServiceMins: Math.max(0, Math.round((endedAt - startedAt) / 60000)),
        feedbackGiven: false,
      });
      console.log(`${token.tokenNo} is Completed and VisitHistory created!`);
    }

    console.log('Simulation complete!');
    process.exit(0);

  } catch (error) {
    console.error('Simulation failed:', error);
    process.exit(1);
  }
};

simulateAdmin();
