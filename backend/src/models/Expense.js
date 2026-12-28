import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema(
  {
    stallId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Stall',
      required: [true, 'Stall ID is required for expense'],
      index: true,
    },
    category: {
      type: String,
      enum: [
        'raw_materials',
        'snacks_icecream',
        'rent',
        'electricity',
        'wages',
        'maintenance',
        'other',
      ],
      required: [true, 'Expense category is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Expense title is required'],
      trim: true,
      maxlength: [120, 'Expense title cannot exceed 120 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Expense amount is required'],
      min: [0.01, 'Expense amount must be greater than 0'],
    },
    expenseDate: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    paymentMode: {
      type: String,
      enum: ['cash', 'upi', 'bank'],
      default: 'cash',
    },
    linkedStockTransactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StockTransaction',
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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

expenseSchema.index({ stallId: 1, expenseDate: -1 });

const Expense = mongoose.model('Expense', expenseSchema);

export default Expense;