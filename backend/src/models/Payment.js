import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    stallId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Stall',
      required: true,
      index: true,
    },
    gateway: {
      type: String,
      enum: ['razorpay', 'direct_upi'],
      default: 'razorpay',
    },
    razorpayOrderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    razorpayPaymentId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    razorpaySignature: {
      type: String,
      default: '',
    },
    upiIdUsed: {
      type: String,
      default: '',
      trim: true,
    },
    utrNumber: {
      type: String,
      default: '',
      trim: true,
    },
    amountInPaise: {
      type: Number,
      required: true,
      min: 100,
    },
    amountInINR: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    method: {
      type: String,
      default: 'unknown',
    },
    status: {
      type: String,
      enum: ['created', 'pending_verification', 'authorized', 'captured', 'failed', 'refunded'],
      default: 'created',
      index: true,
    },
    webhookEventIds: {
      type: [String],
      default: [],
    },
    refundId: {
      type: String,
      default: '',
    },
    refundAmountINR: {
      type: Number,
      default: 0,
    },
    refundStatus: {
      type: String,
      enum: ['', 'processed', 'failed'],
      default: '',
    },
    refundedAt: {
      type: Date,
      default: null,
    },
    failureReason: {
      type: String,
      default: '',
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index({ stallId: 1, createdAt: -1 });

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;