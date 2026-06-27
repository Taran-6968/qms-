import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import User from './src/models/User.model.js';
import Branch from './src/models/Branch.model.js';
import Service from './src/models/Service.model.js';
import QueueToken from './src/models/QueueToken.model.js';
import Counter from './src/models/Counter.model.js';

dotenv.config();

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to DB');

    // Get an active branch and service
    const branch = await Branch.findOne();
    const service = await Service.findOne();

    if (!branch || !service) {
      console.log('No active branch or service found. Run basic seed first.');
      process.exit(1);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const users = [];
    for (let i = 1; i <= 10; i++) {
      const email = `patient${i}@example.com`;
      let user = await User.findOne({ email });
      if (!user) {
        user = await User.create({
          name: `Patient ${i}`,
          email,
          password: await bcrypt.hash('password123', 10),
          phone: `123456789${i%10}`,
          role: 'user',
        });
      }
      users.push(user);
    }

    console.log('Generated 10 users.');

    // Add them to the queue
    for (let i = 0; i < users.length; i++) {
      const user = users[i];

      const last = await QueueToken.findOne({ branch: branch._id, issuedForDate: today }).sort({ queuePosition: -1 });
      const nextPosition = (last?.queuePosition || 0) + 1;
      
      // make token logic
      const prefix = service.code || "A";
      const tokenNo = `${prefix}${(nextPosition).toString().padStart(3, "0")}`;

      const token = await QueueToken.create({
        tokenNo,
        user: user._id,
        branch: branch._id,
        service: service._id,
        queuePosition: nextPosition,
        priority: 'normal',
        status: 'waiting',
        arrivalAt: new Date(),
        estimatedWaitMins: service.estimatedDurationMins || 15,
        issuedForDate: today,
        isCheckedIn: true
      });
      console.log(`Created Token ${token.tokenNo} for ${user.name}`);
    }

    console.log('Seeding complete!');
    process.exit(0);

  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
};

seed();
