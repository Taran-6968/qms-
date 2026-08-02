import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config({ path: 'c:/Users/amand/Downloads/qms/backend/.env' });

async function check() {
  await mongoose.connect(process.env.MONGO_URI);
  const users = await mongoose.connection.collection('users').find({ email: 'noorsidhu.staff@gmail.com' }).toArray();
  console.log('Users found:', users);
  process.exit(0);
}
check();
