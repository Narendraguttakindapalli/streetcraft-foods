import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Stall from '../models/Stall.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    Get categories (scoped by stallId for Owner, locked to assigned stall for Worker)
// @route   GET /api/categories?stallId=all|<id>&includeInactive=true|false
// @access  Private (Owner, Worker)
export const getCategories = async (req, res, next) => {
  try {
    const { includeInactive } = req.query;
    const filter = {};

    if (req.scopedStallId) {
      if (!mongoose.Types.ObjectId.isValid(req.scopedStallId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid stallId parameter.',
        });
      }
      filter.stallId = new mongoose.Types.ObjectId(req.scopedStallId);
    }

    // Workers only see active categories; Owner can request inactive too
    if (req.user.role === 'worker' || includeInactive !== 'true') {
      filter.isActive = true;
    }

    const categories = await Category.find(filter)
      .populate('stallId', 'name stallCode isActive')
      .sort({ displayOrder: 1, name: 1 });

    // Count active products per category from real DB
    const productCounts = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
    ]);

    const countMap = {};
    productCounts.forEach((p) => {
      countMap[p._id.toString()] = p.count;
    });

    const enriched = categories.map((cat) => ({
      ...cat.toObject(),
      productCount: countMap[cat._id.toString()] || 0,
    }));

    res.json({
      success: true,
      categories: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a category for a specific stall
// @route   POST /api/categories
// @access  Private (Owner only)
export const createCategory = async (req, res, next) => {
  try {
    const { stallId, name, displayOrder } = req.body;

    if (!stallId || !name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Stall and category name are required.',
      });
    }

    const stall = await Stall.findById(stallId);
    if (!stall) {
      return res.status(404).json({
        success: false,
        message: 'Selected stall does not exist.',
      });
    }

    const trimmedName = name.trim();
    const duplicate = await Category.findOne({
      stallId: stall._id,
      name: { $regex: new RegExp(`^${escapeRegex(trimmedName)}$`, 'i') },
    });

    if (duplicate) {
      return res.status(400).json({
        success: false,
        message: `Category "${duplicate.name}" already exists for ${stall.name}.`,
      });
    }

    const category = await Category.create({
      stallId: stall._id,
      name: trimmedName,
      displayOrder: Number(displayOrder) || 0,
    });

    const populated = await Category.findById(category._id).populate(
      'stallId',
      'name stallCode isActive'
    );

    res.status(201).json({
      success: true,
      message: `Category "${category.name}" created for ${stall.name}.`,
      category: { ...populated.toObject(), productCount: 0 },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update category name or displayOrder
// @route   PUT /api/categories/:id
// @access  Private (Owner only)
export const updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found.',
      });
    }

    const { name, displayOrder } = req.body;

    if (name !== undefined && name.trim()) {
      const trimmedName = name.trim();
      const duplicate = await Category.findOne({
        _id: { $ne: category._id },
        stallId: category.stallId,
        name: { $regex: new RegExp(`^${escapeRegex(trimmedName)}$`, 'i') },
      });

      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: `Category "${duplicate.name}" already exists in this stall.`,
        });
      }
      category.name = trimmedName;
    }

    if (displayOrder !== undefined) {
      category.displayOrder = Number(displayOrder) || 0;
    }

    await category.save();

    const populated = await Category.findById(category._id).populate(
      'stallId',
      'name stallCode isActive'
    );

    res.json({
      success: true,
      message: 'Category updated successfully.',
      category: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Archive or restore category (soft toggle)
// @route   PATCH /api/categories/:id/status
// @access  Private (Owner only)
export const toggleCategoryStatus = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found.',
      });
    }

    category.isActive = !category.isActive;
    await category.save();

    res.json({
      success: true,
      message: `Category "${category.name}" is now ${
        category.isActive ? 'Active' : 'Archived'
      }.`,
      category,
    });
  } catch (error) {
    next(error);
  }
};