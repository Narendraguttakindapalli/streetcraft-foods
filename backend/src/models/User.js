import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['owner', 'worker'],
      required: true,
    },
    stallId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Stall',
      default: null,
      validate: {
        validator: function (value) {
          if (this.role === 'worker') {
            return value !== null && value !== undefined;
          }
          return true;
        },
        message: 'A worker account must be assigned to a stall',
      },
    },
    paymentSettings: {
      payeeName: { type: String, trim: true, default: '' },
      upiId: { type: String, trim: true, lowercase: true, default: '' },
      bankName: { type: String, trim: true, default: '' },
      accountNumber: { type: String, trim: true, default: '', select: false },
      accountLast4: { type: String, trim: true, default: '' },
      ifscCode: { type: String, trim: true, uppercase: true, default: '' },
      razorpayKeyId: { type: String, trim: true, default: '' },
      razorpayKeySecret: { type: String, trim: true, default: '', select: false },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    resetOtpHash: {
      type: String,
      select: false,
      default: null,
    },
    resetOtpExpiresAt: {
      type: Date,
      select: false,
      default: null,
    },
    resetOtpAttempts: {
      type: Number,
      select: false,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', async function () {
  if (!this.isModified('passwordHash')) {
    return;
  }
  if (/^\$2[aby]\$\d{2}\$.{53}$/.test(this.passwordHash)) {
    return;
  }
  const salt = await bcrypt.genSalt(12);
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

const User = mongoose.model('User', userSchema);

export default User;