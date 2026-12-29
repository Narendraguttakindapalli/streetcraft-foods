import mongoose from 'mongoose';
import Stall from '../models/Stall.js';
import Worker from '../models/Worker.js';

const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is missing in backend/.env file');
    }
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host} (DB: ${conn.connection.name})`);

    await Promise.all([
      Stall.syncIndexes().catch((e) => console.warn('Stall index sync:', e.message)),
      Worker.syncIndexes().catch((e) => console.warn('Worker index sync:', e.message)),
    ]);
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;