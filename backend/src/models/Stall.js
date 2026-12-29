import mongoose from 'mongoose';

const stallSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Stall name is required'],
      trim: true,
      maxlength: [100, 'Stall name cannot exceed 100 characters'],
    },
    stallCode: {
      type: String,
      required: [true, 'Stall code is required'],
      uppercase: true,
      trim: true,
    },
    slug: {
      type: String,
      required: [true, 'Stall URL slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Location / landmark is required'],
      trim: true,
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    contactPhone: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    openingHours: {
      open: { type: String, default: '07:00' },
      close: { type: String, default: '22:00' },
    },
    tokenPrefix: {
      type: String,
      required: [true, 'Token prefix is required (e.g., S1, S2)'],
      uppercase: true,
      trim: true,
      maxlength: [5, 'Token prefix max 5 characters'],
    },
    currentTokenSeq: {
      type: Number,
      default: 0,
    },
    lastTokenDate: {
      type: String,
      default: '',
    },
    taxPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 28,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

stallSchema.index({ createdBy: 1, stallCode: 1 }, { unique: true });

const Stall = mongoose.model('Stall', stallSchema);

export default Stall;