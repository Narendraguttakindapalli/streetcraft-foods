import crypto from 'crypto';
import Stall from '../models/Stall.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import OrderItem from '../models/OrderItem.js';

const generateOrderNumber = (tokenPrefix) => {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${tokenPrefix}-${y}${m}${d}-${rand}`;
};

export const getPublicStallMenu = async (req, res, next) => {
  try {
    const slug = req.params.slug?.toLowerCase().trim();
    const stall = await Stall.findOne({ slug });

    if (!stall) {
      return res.status(404).json({
        success: false,
        message: 'Stall not found. Please scan a valid stall QR code.',
      });
    }

    if (!stall.isActive) {
      return res.status(403).json({
        success: false,
        message: `${stall.name} is currently closed or inactive.`,
      });
    }

    const categories = await Category.find({
      stallId: stall._id,
      isActive: true,
    })
      .select('name displayOrder')
      .sort({ displayOrder: 1, name: 1 });

    const activeCategoryIds = categories.map((c) => c._id);

    const products = await Product.find({
      stallId: stall._id,
      categoryId: { $in: activeCategoryIds },
      isActive: true,
    })
      .select('name description price imageUrl isVeg isAvailable prepTimeMinutes categoryId')
      .sort({ name: 1 });

    res.json({
      success: true,
      stall: {
        _id: stall._id,
        name: stall.name,
        stallCode: stall.stallCode,
        slug: stall.slug,
        location: stall.location,
        openingHours: stall.openingHours,
        taxPercent: stall.taxPercent || 0,
        tokenPrefix: stall.tokenPrefix,
      },
      categories,
      products,
    });
  } catch (error) {
    next(error);
  }
};

export const createDraftOrder = async (req, res, next) => {
  try {
    const slug = req.params.slug?.toLowerCase().trim();
    const { items, orderSource, customerName, customerPhone } = req.body;

    if (!['touchscreen', 'qr_mobile'].includes(orderSource)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order source.',
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Your cart is empty. Please add at least one item.',
      });
    }

    const stall = await Stall.findOne({ slug });
    if (!stall || !stall.isActive) {
      return res.status(404).json({
        success: false,
        message: 'This stall is unavailable for ordering right now.',
      });
    }

    const qtyMap = new Map();
    const notesMap = new Map();
    for (const entry of items) {
      if (!entry.productId) {
        return res.status(400).json({
          success: false,
          message: 'Invalid product in cart.',
        });
      }
      const qty = parseInt(entry.quantity, 10);
      if (Number.isNaN(qty) || qty < 1 || qty > 50) {
        return res.status(400).json({
          success: false,
          message: 'Each item quantity must be between 1 and 50.',
        });
      }
      qtyMap.set(entry.productId, (qtyMap.get(entry.productId) || 0) + qty);
      if (entry.notes) {
        notesMap.set(entry.productId, String(entry.notes).trim().slice(0, 150));
      }
    }

    const requestedProductIds = Array.from(qtyMap.keys());

    const dbProducts = await Product.find({
      _id: { $in: requestedProductIds },
      stallId: stall._id,
      isActive: true,
    });

    if (dbProducts.length !== requestedProductIds.length) {
      return res.status(400).json({
        success: false,
        message:
          'One or more items in your cart do not belong to this stall or are no longer available.',
      });
    }

    let subtotal = 0;
    let maxItemPrep = 3;
    let totalQty = 0;
    const orderItemDocs = [];

    for (const prod of dbProducts) {
      if (!prod.isAvailable) {
        return res.status(400).json({
          success: false,
          message: `"${prod.name}" is currently Sold Out. Please remove it from your cart.`,
        });
      }

      const quantity = qtyMap.get(prod._id.toString());
      totalQty += quantity;
      maxItemPrep = Math.max(maxItemPrep, prod.prepTimeMinutes || 5);

      const lineTotal = Number((prod.price * quantity).toFixed(2));
      subtotal += lineTotal;

      orderItemDocs.push({
        stallId: stall._id,
        productId: prod._id,
        productName: prod.name,
        unitPrice: prod.price,
        quantity,
        lineTotal,
        notes: notesMap.get(prod._id.toString()) || '',
      });
    }

    // Calculate realistic prep time from ordered items + small volume buffer
    const estimatedPrepMinutes = Math.min(
      60,
      maxItemPrep + Math.floor(Math.max(0, totalQty - 1) / 3) * 2
    );

    subtotal = Number(subtotal.toFixed(2));
    const taxPercent = Number(stall.taxPercent) || 0;
    const taxAmount = Number(((subtotal * taxPercent) / 100).toFixed(2));
    const totalAmount = Number((subtotal + taxAmount).toFixed(2));

    const order = await Order.create({
      stallId: stall._id,
      orderNumber: generateOrderNumber(stall.tokenPrefix),
      tokenNumber: null,
      orderSource,
      customerName: customerName?.trim() ? customerName.trim() : 'Guest',
      customerPhone: customerPhone?.trim() || '',
      subtotal,
      taxPercent,
      taxAmount,
      totalAmount,
      estimatedPrepMinutes,
      paymentStatus: 'pending',
      orderStatus: 'awaiting_payment',
    });

    const createdItems = await OrderItem.insertMany(
      orderItemDocs.map((item) => ({
        ...item,
        orderId: order._id,
      }))
    );

    res.status(201).json({
      success: true,
      message: 'Order created. Proceed to payment to receive your token.',
      order,
      items: createdItems,
    });
  } catch (error) {
    next(error);
  }
};

export const getPublicOrderByNumber = async (req, res, next) => {
  try {
    const orderNumber = req.params.orderNumber?.toUpperCase().trim();
    const order = await Order.findOne({ orderNumber }).populate(
      'stallId',
      'name stallCode slug location tokenPrefix'
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    const items = await OrderItem.find({ orderId: order._id }).select(
      'productName unitPrice quantity lineTotal notes'
    );

    res.json({
      success: true,
      order,
      items,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Public Customer Pickup Display Board (Preparing vs Ready Tokens for a single stall)
// @route   GET /api/public/stalls/:slug/display
// @access  Public
export const getPublicStallDisplayBoard = async (req, res, next) => {
  try {
    const slug = req.params.slug?.toLowerCase().trim();
    const stall = await Stall.findOne({ slug }).select(
      'name stallCode slug location tokenPrefix isActive'
    );

    if (!stall || !stall.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Stall display board is unavailable.',
      });
    }

    const orders = await Order.find({
      stallId: stall._id,
      paymentStatus: 'paid',
      orderStatus: { $in: ['new', 'preparing', 'ready'] },
    })
      .select('tokenNumber orderStatus customerName estimatedPrepMinutes createdAt readyAt')
      .sort({ createdAt: 1 });

    const preparingOrders = orders.filter((o) =>
      ['new', 'preparing'].includes(o.orderStatus)
    );
    const readyOrders = orders.filter((o) => o.orderStatus === 'ready');

    res.json({
      success: true,
      stall,
      preparingOrders,
      readyOrders,
    });
  } catch (error) {
    next(error);
  }
};