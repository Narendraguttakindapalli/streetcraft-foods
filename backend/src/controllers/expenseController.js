import Expense from '../models/Expense.js';
import Worker from '../models/Worker.js';
import {
  resolveOwnerStallScope,
  verifyStallOwnership,
} from '../utils/ownerScope.js';

const parseISTDate = (dateInput) => {
  if (!dateInput) return new Date();
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    return new Date(`${dateInput}T12:00:00.000+05:30`);
  }
  return new Date(dateInput);
};

export const getExpenses = async (req, res, next) => {
  try {
    const { stallId, category, startDate, endDate, includeArchived } = req.query;
    const { scopedMatch } = await resolveOwnerStallScope(req.user._id, stallId);
    const filter = { ...scopedMatch };

    if (includeArchived !== 'true') {
      filter.isActive = true;
    }

    if (category && category !== 'all') {
      filter.category = category;
    }

    if (startDate || endDate) {
      filter.expenseDate = {};
      if (startDate) {
        filter.expenseDate.$gte = new Date(`${startDate}T00:00:00.000+05:30`);
      }
      if (endDate) {
        filter.expenseDate.$lte = new Date(`${endDate}T23:59:59.999+05:30`);
      }
    }

    const expenses = await Expense.find(filter)
      .populate('stallId', 'name stallCode')
      .populate('recordedBy', 'name')
      .sort({ expenseDate: -1, createdAt: -1 })
      .limit(300);

    const activeExpenses = expenses.filter((e) => e.isActive);
    const totalAmount = Number(
      activeExpenses.reduce((sum, e) => sum + (e.amount || 0), 0).toFixed(2)
    );

    const categoryTotals = {};
    for (const e of activeExpenses) {
      categoryTotals[e.category] = Number(
        ((categoryTotals[e.category] || 0) + e.amount).toFixed(2)
      );
    }

    res.json({
      success: true,
      totalAmount,
      categoryTotals,
      expenses,
    });
  } catch (error) {
    next(error);
  }
};

export const createExpense = async (req, res, next) => {
  try {
    const {
      stallId,
      category,
      title,
      amount,
      expenseDate,
      paymentMode,
      notes,
    } = req.body;

    if (!stallId || !category || !title || !title.trim() || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Stall, category, title, and amount are required.',
      });
    }

    const stall = await verifyStallOwnership(req.user._id, stallId);

    const parsedAmount = Number(amount);
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Amount must be greater than 0.',
      });
    }

    const expense = await Expense.create({
      stallId: stall._id,
      category,
      title: title.trim(),
      amount: Number(parsedAmount.toFixed(2)),
      expenseDate: parseISTDate(expenseDate),
      paymentMode: paymentMode || 'cash',
      notes: notes?.trim() || '',
      recordedBy: req.user._id,
    });

    const populated = await Expense.findById(expense._id)
      .populate('stallId', 'name stallCode')
      .populate('recordedBy', 'name');

    res.status(201).json({
      success: true,
      message: `Expense "${expense.title}" (₹${expense.amount}) recorded.`,
      expense: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const logDailyWorkerWages = async (req, res, next) => {
  try {
    const { stallId, expenseDate, paymentMode } = req.body;
    if (!stallId) {
      return res.status(400).json({
        success: false,
        message: 'Please select a specific stall to log worker wages.',
      });
    }

    const stall = await verifyStallOwnership(req.user._id, stallId);

    const workers = await Worker.find({
      stallId: stall._id,
      isActive: true,
      dailyWage: { $gt: 0 },
    }).populate('userId', 'name');

    if (workers.length === 0) {
      return res.status(400).json({
        success: false,
        message: `No active workers with a daily wage > ₹0 found for ${stall.name}.`,
      });
    }

    const totalWage = Number(
      workers.reduce((sum, w) => sum + (w.dailyWage || 0), 0).toFixed(2)
    );
    const workerNames = workers
      .map((w) => `${w.userId?.name || w.employeeCode} (₹${w.dailyWage})`)
      .join(', ');

    const expense = await Expense.create({
      stallId: stall._id,
      category: 'wages',
      title: `Daily Staff Wages — ${stall.stallCode} (${workers.length} staff)`,
      amount: totalWage,
      expenseDate: parseISTDate(expenseDate),
      paymentMode: paymentMode || 'cash',
      notes: `Staff: ${workerNames}`,
      recordedBy: req.user._id,
    });

    const populated = await Expense.findById(expense._id)
      .populate('stallId', 'name stallCode')
      .populate('recordedBy', 'name');

    res.status(201).json({
      success: true,
      message: `Logged ₹${totalWage} daily wages for ${workers.length} worker(s) at ${stall.name}.`,
      expense: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const updateExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({
        success: false,
        message: 'Expense not found.',
      });
    }

    await verifyStallOwnership(req.user._id, expense.stallId);

    const { category, title, amount, expenseDate, paymentMode, notes } = req.body;

    if (category !== undefined) expense.category = category;
    if (title !== undefined && title.trim()) expense.title = title.trim();
    if (amount !== undefined) {
      const parsed = Number(amount);
      if (Number.isNaN(parsed) || parsed <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Amount must be greater than 0.',
        });
      }
      expense.amount = Number(parsed.toFixed(2));
    }
    if (expenseDate !== undefined) expense.expenseDate = parseISTDate(expenseDate);
    if (paymentMode !== undefined) expense.paymentMode = paymentMode;
    if (notes !== undefined) expense.notes = notes.trim();

    await expense.save();

    const populated = await Expense.findById(expense._id)
      .populate('stallId', 'name stallCode')
      .populate('recordedBy', 'name');

    res.json({
      success: true,
      message: 'Expense updated successfully.',
      expense: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const toggleExpenseStatus = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({
        success: false,
        message: 'Expense not found.',
      });
    }

    await verifyStallOwnership(req.user._id, expense.stallId);

    expense.isActive = !expense.isActive;
    await expense.save();

    res.json({
      success: true,
      message: `Expense "${expense.title}" is now ${
        expense.isActive ? 'Active' : 'Archived'
      }.`,
      isActive: expense.isActive,
    });
  } catch (error) {
    next(error);
  }
};