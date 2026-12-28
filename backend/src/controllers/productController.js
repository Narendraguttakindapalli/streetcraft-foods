import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Stall from '../models/Stall.js';

// @desc    Get products (scoped by stallId for Owner, locked to assigned stall for Worker)
// @route   GET /api/products?stallId=all|<id>&categoryId=<id>&search=...&includeInactive=true
// @access  Private (Owner, Worker)
export const getProducts = async (req, res, next) => {
  try {
    const { categoryId, search, availability, includeInactive } = req.query;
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

    if (categoryId && categoryId !== 'all') {
      if (!mongoose.Types.ObjectId.isValid(categoryId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid categoryId parameter.',
        });
      }
      filter.categoryId = new mongoose.Types.ObjectId(categoryId);
    }

    if (req.user.role === 'worker' || includeInactive !== 'true') {
      filter.isActive = true;
    }

    if (availability === 'available') {
      filter.isAvailable = true;
    } else if (availability === 'unavailable') {
      filter.isAvailable = false;
    }

    if (search && search.trim()) {
      filter.name = { $regex: search.trim(), $options: 'i' };
    }

    const products = await Product.find(filter)
      .populate('stallId', 'name stallCode slug isActive')
      .populate('categoryId', 'name displayOrder isActive')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      products,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new product for a specific stall & category
// @route   POST /api/products
// @access  Private (Owner only)
export const createProduct = async (req, res, next) => {
  try {
    const {
      stallId,
      categoryId,
      name,
      description,
      price,
      costPrice,
      imageUrl,
      isVeg,
      isAvailable,
      prepTimeMinutes,
    } = req.body;

    if (!stallId || !categoryId || !name || price === undefined || price === '') {
      return res.status(400).json({
        success: false,
        message: 'Stall, category, product name, and price are required.',
      });
    }

    const stall = await Stall.findById(stallId);
    if (!stall) {
      return res.status(404).json({
        success: false,
        message: 'Selected stall does not exist.',
      });
    }

    const category = await Category.findById(categoryId);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Selected category does not exist.',
      });
    }

    // Critical Stall Isolation Check: category must belong to the same stall
    if (category.stallId.toString() !== stall._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Selected category does not belong to the selected stall.',
      });
    }

    const parsedPrice = Number(price);
    const parsedCostPrice = Number(costPrice) || 0;

    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({
        success: false,
        message: 'Selling price must be a valid non-negative number.',
      });
    }

    const product = await Product.create({
      stallId: stall._id,
      categoryId: category._id,
      name: name.trim(),
      description: description ? description.trim() : '',
      price: parsedPrice,
      costPrice: parsedCostPrice < 0 ? 0 : parsedCostPrice,
      imageUrl: imageUrl ? imageUrl.trim() : '',
      isVeg: isVeg !== undefined ? Boolean(isVeg) : true,
      isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
      prepTimeMinutes: Number(prepTimeMinutes) || 5,
    });

    const populated = await Product.findById(product._id)
      .populate('stallId', 'name stallCode slug isActive')
      .populate('categoryId', 'name displayOrder isActive');

    res.status(201).json({
      success: true,
      message: `Product "${product.name}" added to ${stall.name}.`,
      product: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update product details (keeps product strictly inside its stall)
// @route   PUT /api/products/:id
// @access  Private (Owner only)
export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    const {
      categoryId,
      name,
      description,
      price,
      costPrice,
      imageUrl,
      isVeg,
      isAvailable,
      prepTimeMinutes,
    } = req.body;

    if (categoryId && categoryId !== product.categoryId.toString()) {
      const category = await Category.findById(categoryId);
      if (!category) {
        return res.status(404).json({
          success: false,
          message: 'Target category not found.',
        });
      }
      if (category.stallId.toString() !== product.stallId.toString()) {
        return res.status(400).json({
          success: false,
          message: 'Cannot assign a category from a different stall.',
        });
      }
      product.categoryId = category._id;
    }

    if (name !== undefined && name.trim()) product.name = name.trim();
    if (description !== undefined) product.description = description.trim();
    if (price !== undefined) {
      const parsedPrice = Number(price);
      if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
        return res.status(400).json({
          success: false,
          message: 'Price must be a valid non-negative number.',
        });
      }
      product.price = parsedPrice;
    }
    if (costPrice !== undefined) {
      const parsedCost = Number(costPrice) || 0;
      product.costPrice = parsedCost < 0 ? 0 : parsedCost;
    }
    if (imageUrl !== undefined) product.imageUrl = imageUrl.trim();
    if (isVeg !== undefined) product.isVeg = Boolean(isVeg);
    if (isAvailable !== undefined) product.isAvailable = Boolean(isAvailable);
    if (prepTimeMinutes !== undefined) {
      product.prepTimeMinutes = Math.max(1, Number(prepTimeMinutes) || 5);
    }

    await product.save();

    const populated = await Product.findById(product._id)
      .populate('stallId', 'name stallCode slug isActive')
      .populate('categoryId', 'name displayOrder isActive');

    res.json({
      success: true,
      message: 'Product updated successfully.',
      product: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Quick toggle product availability (Available <-> Sold Out)
// @route   PATCH /api/products/:id/availability
// @access  Private (Owner only)
export const toggleProductAvailability = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    product.isAvailable = !product.isAvailable;
    await product.save();

    res.json({
      success: true,
      message: `"${product.name}" marked as ${
        product.isAvailable ? 'Available' : 'Sold Out'
      }.`,
      isAvailable: product.isAvailable,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Soft archive or restore a product
// @route   PATCH /api/products/:id/status
// @access  Private (Owner only)
export const toggleProductStatus = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    product.isActive = !product.isActive;
    await product.save();

    res.json({
      success: true,
      message: `Product "${product.name}" is now ${
        product.isActive ? 'Active' : 'Archived'
      }.`,
      isActive: product.isActive,
    });
  } catch (error) {
    next(error);
  }
};