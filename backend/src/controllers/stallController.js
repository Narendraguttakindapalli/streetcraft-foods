import mongoose from 'mongoose';
import Stall from '../models/Stall.js';
import Worker from '../models/Worker.js';
import Order from '../models/Order.js';
import Expense from '../models/Expense.js';
import Inventory from '../models/Inventory.js';

const buildSlug = (text) => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
};

const getStartOfTodayIST = () => {
  const now = new Date();
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const istNow = new Date(now.getTime() + istOffsetMs);
  return new Date(
    Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate()) -
      istOffsetMs
  );
};

export const getStalls = async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'worker') {
      filter = { _id: req.user.stallId._id };
    }

    const stalls = await Stall.find(filter).sort({ createdAt: 1 });

    const workerCounts = await Worker.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$stallId', count: { $sum: 1 } } },
    ]);

    const countMap = {};
    workerCounts.forEach((w) => {
      countMap[w._id.toString()] = w.count;
    });

    const enrichedStalls = stalls.map((stall) => ({
      ...stall.toObject(),
      activeWorkersCount: countMap[stall._id.toString()] || 0,
    }));

    res.json({
      success: true,
      stalls: enrichedStalls,
    });
  } catch (error) {
    next(error);
  }
};

export const getStallById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (
      req.user.role === 'worker' &&
      req.user.stallId._id.toString() !== id
    ) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You can only view your assigned stall.',
      });
    }

    const stall = await Stall.findById(id);
    if (!stall) {
      return res.status(404).json({
        success: false,
        message: 'Stall not found.',
      });
    }

    const activeWorkersCount = await Worker.countDocuments({
      stallId: stall._id,
      isActive: true,
    });

    res.json({
      success: true,
      stall: {
        ...stall.toObject(),
        activeWorkersCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createStall = async (req, res, next) => {
  try {
    const {
      name,
      stallCode,
      slug,
      location,
      address,
      contactPhone,
      description,
      openingHours,
      tokenPrefix,
      taxPercent,
    } = req.body;

    if (!name || !location || !tokenPrefix) {
      return res.status(400).json({
        success: false,
        message: 'Stall name, location, and token prefix are required.',
      });
    }

    const existingCount = await Stall.countDocuments();
    const generatedCode = stallCode
      ? stallCode.trim().toUpperCase()
      : `STALL-0${existingCount + 1}`;

    const generatedSlug = slug ? buildSlug(slug) : buildSlug(name);

    if (!generatedSlug) {
      return res.status(400).json({
        success: false,
        message: 'Could not generate a valid URL slug. Use alphanumeric characters.',
      });
    }

    const stall = await Stall.create({
      name: name.trim(),
      stallCode: generatedCode,
      slug: generatedSlug,
      location: location.trim(),
      address: address ? address.trim() : '',
      contactPhone: contactPhone ? contactPhone.trim() : '',
      description: description ? description.trim() : '',
      openingHours: {
        open: openingHours?.open || '07:00',
        close: openingHours?.close || '22:00',
      },
      tokenPrefix: tokenPrefix.trim().toUpperCase(),
      taxPercent: Number(taxPercent) || 0,
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: `Stall "${stall.name}" created successfully.`,
      stall,
    });
  } catch (error) {
    next(error);
  }
};

export const updateStall = async (req, res, next) => {
  try {
    const stall = await Stall.findById(req.params.id);
    if (!stall) {
      return res.status(404).json({
        success: false,
        message: 'Stall not found.',
      });
    }

    const {
      name,
      stallCode,
      slug,
      location,
      address,
      contactPhone,
      description,
      openingHours,
      tokenPrefix,
      taxPercent,
    } = req.body;

    if (name !== undefined) stall.name = name.trim();
    if (stallCode !== undefined) stall.stallCode = stallCode.trim().toUpperCase();
    if (slug !== undefined) stall.slug = buildSlug(slug);
    if (location !== undefined) stall.location = location.trim();
    if (address !== undefined) stall.address = address.trim();
    if (contactPhone !== undefined) stall.contactPhone = contactPhone.trim();
    if (description !== undefined) stall.description = description.trim();
    if (openingHours) {
      stall.openingHours = {
        open: openingHours.open || stall.openingHours.open,
        close: openingHours.close || stall.openingHours.close,
      };
    }
    if (tokenPrefix !== undefined) {
      stall.tokenPrefix = tokenPrefix.trim().toUpperCase();
    }
    if (taxPercent !== undefined) stall.taxPercent = Number(taxPercent) || 0;

    await stall.save();

    res.json({
      success: true,
      message: 'Stall updated successfully.',
      stall,
    });
  } catch (error) {
    next(error);
  }
};

export const toggleStallStatus = async (req, res, next) => {
  try {
    const stall = await Stall.findById(req.params.id);
    if (!stall) {
      return res.status(404).json({
        success: false,
        message: 'Stall not found.',
      });
    }

    stall.isActive = !stall.isActive;
    await stall.save();

    res.json({
      success: true,
      message: `Stall "${stall.name}" is now ${stall.isActive ? 'Active' : 'Inactive'}.`,
      stall,
    });
  } catch (error) {
    next(error);
  }
};

export const getOwnerDashboardSummary = async (req, res, next) => {
  try {
    const { stallId } = req.query;

    let stallFilter = {};
    let scopedMatch = {};

    if (stallId && stallId !== 'all') {
      if (!mongoose.Types.ObjectId.isValid(stallId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid stallId parameter.',
        });
      }
      const objId = new mongoose.Types.ObjectId(stallId);
      stallFilter = { _id: objId };
      scopedMatch = { stallId: objId };
    }

    const startOfToday = getStartOfTodayIST();

    const [
      stalls,
      activeWorkersCount,
      totalWorkersCount,
      todaySalesAgg,
      todayExpenseAgg,
      pendingOrders,
      lowStockItems,
    ] = await Promise.all([
      Stall.find(stallFilter).sort({ createdAt: 1 }),
      Worker.countDocuments({ ...scopedMatch, isActive: true }),
      Worker.countDocuments(scopedMatch),
      Order.aggregate([
        {
          $match: {
            ...scopedMatch,
            paymentStatus: 'paid',
            createdAt: { $gte: startOfToday },
          },
        },
        {
          $group: {
            _id: null,
            salesToday: { $sum: '$totalAmount' },
            ordersToday: { $sum: 1 },
          },
        },
      ]),
      Expense.aggregate([
        {
          $match: {
            ...scopedMatch,
            isActive: true,
            expenseDate: { $gte: startOfToday },
          },
        },
        {
          $group: {
            _id: null,
            expensesToday: { $sum: '$amount' },
          },
        },
      ]),
      Order.countDocuments({
        ...scopedMatch,
        paymentStatus: 'paid',
        orderStatus: { $in: ['new', 'preparing', 'ready'] },
      }),
      Inventory.countDocuments({
        ...scopedMatch,
        isActive: true,
        $expr: { $lte: ['$currentQuantity', '$minThreshold'] },
      }),
    ]);

    const salesToday = Number((todaySalesAgg[0]?.salesToday || 0).toFixed(2));
    const ordersToday = todaySalesAgg[0]?.ordersToday || 0;
    const expensesToday = Number((todayExpenseAgg[0]?.expensesToday || 0).toFixed(2));
    const netProfitToday = Number((salesToday - expensesToday).toFixed(2));

    res.json({
      success: true,
      scope: stallId && stallId !== 'all' ? stallId : 'all',
      metrics: {
        totalStalls: stalls.length,
        activeStalls: stalls.filter((s) => s.isActive).length,
        activeWorkers: activeWorkersCount,
        totalWorkers: totalWorkersCount,
        salesToday,
        ordersToday,
        expensesToday,
        netProfitToday,
        pendingOrders,
        lowStockAlerts: lowStockItems,
      },
      stalls,
    });
  } catch (error) {
    next(error);
  }
};