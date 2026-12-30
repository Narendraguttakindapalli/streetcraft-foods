import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema(
  {
    stallId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Stall',
      required: [true, 'Stall ID is required for every order'],
      index: true,
    },
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    tokenNumber: {
      type: String,
      default: null,
      trim: true,
    },
    orderSource: {
      type: String,
      enum: ['touchscreen', 'qr_mobile'],
      required: true,
    },
    customerName: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'Guest',
    },
    customerPhone: {
      type: String,
      trim: true,
      maxlength: 20,
      default: '',
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    taxPercent: {
      type: Number,
      default: 0,
      min: 0,
    },
    taxAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    estimatedPrepMinutes: {
      type: Number,
      default: 5,
      min: 1,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'pending_verification', 'paid', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    orderStatus: {
      type: String,
      enum: ['awaiting_payment', 'new', 'preparing', 'ready', 'completed', 'cancelled'],
      default: 'awaiting_payment',
      index: true,
    },
    handledByWorkerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Worker',
      default: null,
    },
    tokenVerified: {
      type: Boolean,
      default: false,
    },
    readyAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ stallId: 1, createdAt: -1 });
orderSchema.index({ stallId: 1, orderStatus: 1 });

const Order = mongoose.model('Order', orderSchema);

export default Order;