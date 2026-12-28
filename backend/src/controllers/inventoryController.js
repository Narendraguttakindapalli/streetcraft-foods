import mongoose from 'mongoose';
import Inventory from '../models/Inventory.js';
import StockTransaction from '../models/StockTransaction.js';
import Expense from '../models/Expense.js';
import Stall from '../models/Stall.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    Get inventory items (Owner only, scoped by stallId)
// @route   GET /api/inventory?stallId=all|<id>&lowStockOnly=true|false&search=...&includeInactive=true|false
// @access  Private (Owner only)
export const getInventoryItems = async (req, res, next) => {
  try {
    const { stallId, lowStockOnly, search, includeInactive } = req.query;
    const filter = {};

    if (stallId && stallId !== 'all') {
      if (!mongoose.Types.ObjectId.isValid(stallId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid stallId parameter.',
        });
      }
      filter.stallId = new mongoose.Types.ObjectId(stallId);
    }

    if (includeInactive !== 'true') {
      filter.isActive = true;
    }

    if (search && search.trim()) {
      filter.itemName = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    const items = await Inventory.find(filter)
      .populate('stallId', 'name stallCode')
      .sort({ itemName: 1 });

    const enriched = items.map((item) => ({
      ...item.toObject(),
      isLowStock: item.isActive && item.currentQuantity <= item.minThreshold,
    }));

    const lowStockCount = enriched.filter((i) => i.isLowStock).length;
    const finalItems =
      lowStockOnly === 'true' ? enriched.filter((i) => i.isLowStock) : enriched;

    res.json({
      success: true,
      lowStockCount,
      items: finalItems,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new inventory stock item for a stall
// @route   POST /api/inventory
// @access  Private (Owner only)
export const createInventoryItem = async (req, res, next) => {
  try {
    const {
      stallId,
      itemName,
      unit,
      currentQuantity,
      minThreshold,
      avgUnitCost,
      recordAsExpense,
      expenseCategory,
      paymentMode,
    } = req.body;

    if (!stallId || !itemName || !itemName.trim() || !unit) {
      return res.status(400).json({
        success: false,
        message: 'Stall, item name, and unit are required.',
      });
    }

    const stall = await Stall.findById(stallId);
    if (!stall) {
      return res.status(404).json({
        success: false,
        message: 'Selected stall does not exist.',
      });
    }

    const trimmedName = itemName.trim();
    const duplicate = await Inventory.findOne({
      stallId: stall._id,
      itemName: { $regex: new RegExp(`^${escapeRegex(trimmedName)}$`, 'i') },
    });

    if (duplicate) {
      return res.status(400).json({
        success: false,
        message: `"${duplicate.itemName}" already exists in ${stall.name} inventory.`,
      });
    }

    const qty = Math.max(0, Number(currentQuantity) || 0);
    const unitCost = Math.max(0, Number(avgUnitCost) || 0);
    const threshold = Math.max(0, Number(minThreshold) || 0);

    const item = await Inventory.create({
      stallId: stall._id,
      itemName: trimmedName,
      unit,
      currentQuantity: qty,
      minThreshold: threshold,
      avgUnitCost: unitCost,
      lastRestockedAt: qty > 0 ? new Date() : null,
    });

    if (qty > 0) {
      const totalCost = Number((qty * unitCost).toFixed(2));
      const tx = await StockTransaction.create({
        inventoryId: item._id,
        stallId: stall._id,
        type: 'purchase',
        quantityChange: qty,
        previousQuantity: 0,
        newQuantity: qty,
        unitCost,
        totalCost,
        reason: 'Opening stock added',
        recordedBy: req.user._id,
      });

      if (recordAsExpense && totalCost > 0) {
        await Expense.create({
          stallId: stall._id,
          category: expenseCategory || 'raw_materials',
          title: `Stock Purchase: ${item.itemName} (${qty} ${item.unit})`,
          amount: totalCost,
          expenseDate: new Date(),
          paymentMode: paymentMode || 'cash',
          linkedStockTransactionId: tx._id,
          notes: 'Auto-logged from opening inventory stock',
          recordedBy: req.user._id,
        });
      }
    }

    const populated = await Inventory.findById(item._id).populate(
      'stallId',
      'name stallCode'
    );

    res.status(201).json({
      success: true,
      message: `"${item.itemName}" added to ${stall.name} inventory.`,
      item: {
        ...populated.toObject(),
        isLowStock: populated.currentQuantity <= populated.minThreshold,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update inventory item metadata (name, unit, threshold, cost)
// @route   PUT /api/inventory/:id
// @access  Private (Owner only)
export const updateInventoryItem = async (req, res, next) => {
  try {
    const item = await Inventory.findById(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Inventory item not found.',
      });
    }

    const { itemName, unit, minThreshold, avgUnitCost } = req.body;

    if (itemName !== undefined && itemName.trim()) {
      const trimmed = itemName.trim();
      const duplicate = await Inventory.findOne({
        _id: { $ne: item._id },
        stallId: item.stallId,
        itemName: { $regex: new RegExp(`^${escapeRegex(trimmed)}$`, 'i') },
      });
      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: `"${duplicate.itemName}" already exists in this stall.`,
        });
      }
      item.itemName = trimmed;
    }

    if (unit !== undefined) item.unit = unit;
    if (minThreshold !== undefined) item.minThreshold = Math.max(0, Number(minThreshold) || 0);
    if (avgUnitCost !== undefined) item.avgUnitCost = Math.max(0, Number(avgUnitCost) || 0);

    await item.save();

    const populated = await Inventory.findById(item._id).populate(
      'stallId',
      'name stallCode'
    );

    res.json({
      success: true,
      message: 'Inventory item updated.',
      item: {
        ...populated.toObject(),
        isLowStock: populated.isActive && populated.currentQuantity <= populated.minThreshold,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Record a stock transaction (purchase, usage, wastage, adjustment)
// @route   POST /api/inventory/:id/transaction
// @access  Private (Owner only)
export const recordStockTransaction = async (req, res, next) => {
  try {
    const {
      type,
      quantity,
      unitCost,
      newQuantity,
      reason,
      recordAsExpense,
      expenseCategory,
      paymentMode,
    } = req.body;

    if (!['purchase', 'usage', 'wastage', 'adjustment'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid transaction type.',
      });
    }

    const item = await Inventory.findById(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Inventory item not found.',
      });
    }

    const prevQty = item.currentQuantity;
    let updatedQty = prevQty;
    let qtyChange = 0;
    let txUnitCost = item.avgUnitCost || 0;
    let totalCost = 0;

    if (type === 'purchase') {
      const qty = Number(quantity);
      if (Number.isNaN(qty) || qty <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Purchase quantity must be greater than 0.',
        });
      }
      const parsedUnitCost =
        unitCost !== undefined && unitCost !== '' ? Math.max(0, Number(unitCost)) : txUnitCost;

      updatedQty = Number((prevQty + qty).toFixed(3));
      qtyChange = qty;
      txUnitCost = parsedUnitCost;
      totalCost = Number((qty * parsedUnitCost).toFixed(2));

      // Weighted average cost calculation
      if (updatedQty > 0 && parsedUnitCost > 0) {
        const prevValue = prevQty * (item.avgUnitCost || 0);
        const newValue = qty * parsedUnitCost;
        item.avgUnitCost = Number(((prevValue + newValue) / updatedQty).toFixed(2));
      }
      item.lastRestockedAt = new Date();
    } else if (type === 'usage' || type === 'wastage') {
      const qty = Number(quantity);
      if (Number.isNaN(qty) || qty <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Quantity must be greater than 0.',
        });
      }
      if (qty > prevQty) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock: only ${prevQty} ${item.unit} available.`,
        });
      }
      updatedQty = Number((prevQty - qty).toFixed(3));
      qtyChange = -qty;
      totalCost = Number((qty * (item.avgUnitCost || 0)).toFixed(2));
    } else if (type === 'adjustment') {
      const targetQty = Number(newQuantity);
      if (Number.isNaN(targetQty) || targetQty < 0) {
        return res.status(400).json({
          success: false,
          message: 'Adjusted stock quantity must be 0 or greater.',
        });
      }
      updatedQty = Number(targetQty.toFixed(3));
      qtyChange = Number((updatedQty - prevQty).toFixed(3));
      totalCost = 0;
    }

    item.currentQuantity = updatedQty;
    await item.save();

    const tx = await StockTransaction.create({
      inventoryId: item._id,
      stallId: item.stallId,
      type,
      quantityChange: qtyChange,
      previousQuantity: prevQty,
      newQuantity: updatedQty,
      unitCost: txUnitCost,
      totalCost,
      reason: reason?.trim() || '',
      recordedBy: req.user._id,
    });

    if (type === 'purchase' && recordAsExpense && totalCost > 0) {
      await Expense.create({
        stallId: item.stallId,
        category: expenseCategory || 'raw_materials',
        title: `Stock Purchase: ${item.itemName} (${qtyChange} ${item.unit})`,
        amount: totalCost,
        expenseDate: new Date(),
        paymentMode: paymentMode || 'cash',
        linkedStockTransactionId: tx._id,
        notes: reason?.trim() || 'Auto-logged from inventory purchase',
        recordedBy: req.user._id,
      });
    }

    const populated = await Inventory.findById(item._id).populate(
      'stallId',
      'name stallCode'
    );

    res.json({
      success: true,
      message: `Stock ${type} recorded. New balance: ${updatedQty} ${item.unit}.`,
      item: {
        ...populated.toObject(),
        isLowStock: populated.isActive && populated.currentQuantity <= populated.minThreshold,
      },
      transaction: tx,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get stock transaction audit history
// @route   GET /api/inventory/transactions?stallId=all|<id>&type=all|<type>
// @access  Private (Owner only)
export const getStockTransactions = async (req, res, next) => {
  try {
    const { stallId, type } = req.query;
    const filter = {};

    if (stallId && stallId !== 'all') {
      if (!mongoose.Types.ObjectId.isValid(stallId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid stallId parameter.',
        });
      }
      filter.stallId = new mongoose.Types.ObjectId(stallId);
    }

    if (type && type !== 'all') {
      filter.type = type;
    }

    const transactions = await StockTransaction.find(filter)
      .populate('inventoryId', 'itemName unit')
      .populate('stallId', 'name stallCode')
      .populate('recordedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(200);

    res.json({
      success: true,
      transactions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Archive or restore inventory item
// @route   PATCH /api/inventory/:id/status
// @access  Private (Owner only)
export const toggleInventoryStatus = async (req, res, next) => {
  try {
    const item = await Inventory.findById(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Inventory item not found.',
      });
    }

    item.isActive = !item.isActive;
    await item.save();

    res.json({
      success: true,
      message: `Inventory item "${item.itemName}" is now ${
        item.isActive ? 'Active' : 'Archived'
      }.`,
      isActive: item.isActive,
    });
  } catch (error) {
    next(error);
  }
};