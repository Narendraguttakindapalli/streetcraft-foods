import mongoose from 'mongoose';

const workerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    stallId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Stall',
      required: [true, 'Assigned stall is required'],
      index: true,
    },
    employeeCode: {
      type: String,
      required: [true, 'Employee code is required'],
      uppercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Worker phone number is required'],
      trim: true,
    },
    shift: {
      type: String,
      enum: ['morning', 'evening', 'full'],
      default: 'full',
    },
    dailyWage: {
      type: Number,
      default: 0,
      min: [0, 'Daily wage cannot be negative'],
    },
    joinedDate: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

workerSchema.index({ stallId: 1, employeeCode: 1 }, { unique: true });

const Worker = mongoose.model('Worker', workerSchema);

export default Worker;