import mongoose from 'mongoose';

const inventorySchema = new mongoose.Schema(
  {
    stallId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Stall',
      required: [true, 'Stall ID is required for inventory item'],
      index: true,
    },
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      maxlength: [80, 'Item name cannot exceed 80 characters'],
    },
    unit: {
      type: String,
      enum: ['kg', 'g', 'litre', 'ml', 'pcs', 'pack'],
      required: [true, 'Measurement unit is required'],
    },
    currentQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Stock quantity cannot be negative'],
    },
    minThreshold: {
      type: Number,
      default: 5,
      min: [0, 'Minimum threshold cannot be negative'],
    },
    avgUnitCost: {
      type: Number,
      default: 0,
      min: [0, 'Average unit cost cannot be negative'],
    },
    lastRestockedAt: {
      type: Date,
      default: null,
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

inventorySchema.index({ stallId: 1, itemName: 1 }, { unique: true });

const Inventory = mongoose.model('Inventory', inventorySchema);

export default Inventory;