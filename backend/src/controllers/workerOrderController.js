import mongoose from 'mongoose';
import Order from '../models/Order.js';
import OrderItem from '../models/OrderItem.js';
import Payment from '../models/Payment.js';
import Worker from '../models/Worker.js';
import Stall from '../models/Stall.js';
import { getIO } from '../config/socket.js';
import { finalizeVerifiedPayment } from './paymentController.js';
import {
  resolveOwnerStallScope,
  verifyStallOwnership,
} from '../utils/ownerScope.js';

const attachItemsToOrders = async (orders) => {
  if (!orders.length) return [];
  const orderIds = orders.map((o) => o._id);
  const allItems = await OrderItem.find({ orderId: { $in: orderIds } }).select(
    'orderId productName unitPrice quantity lineTotal notes'
  );

  const itemsMap = {};
  for (const item of allItems) {
    const key = item.orderId.toString();
    if (!itemsMap[key]) itemsMap[key] = [];
    itemsMap[key].push(item);
  }

  return orders.map((order) => ({
    ...order.toObject(),
    items: itemsMap[order._id.toString()] || [],
  }));
};

export const getWorkerOrders = async (req, res, next) => {
  try {
    const { tab = 'active', search = '', stallId } = req.query;

    let stallMatch = {};
    if (req.user.role === 'owner') {
      const { scopedMatch } = await resolveOwnerStallScope(req.user._id, stallId);
      stallMatch = scopedMatch;
    } else if (req.scopedStallId) {
      stallMatch = { stallId: new mongoose.Types.ObjectId(req.scopedStallId) };
    }

    const filter = { ...stallMatch };

    if (tab === 'history') {
      filter.paymentStatus = { $in: ['paid', 'refunded'] };
      filter.orderStatus = { $in: ['completed', 'cancelled'] };
    } else {
      filter.paymentStatus = 'paid';
      filter.orderStatus = { $in: ['new', 'preparing', 'ready'] };
    }

    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { tokenNumber: { $regex: q, $options: 'i' } },
        { orderNumber: { $regex: q, $options: 'i' } },
        { customerName: { $regex: q, $options: 'i' } },
      ];
    }

    const sortOrder = tab === 'history' ? { createdAt: -1 } : { createdAt: 1 };
    const limitCount = tab === 'history' ? 100 : 150;

    const [orders, pendingUpiRaw] = await Promise.all([
      Order.find(filter)
        .populate('stallId', 'name stallCode tokenPrefix')
        .sort(sortOrder)
        .limit(limitCount),
      tab === 'active'
        ? Order.find({ ...stallMatch, paymentStatus: 'pending_verification' })
            .populate('stallId', 'name stallCode tokenPrefix')
            .sort({ createdAt: 1 })
        : Promise.resolve([]),
    ]);

    const enriched = await attachItemsToOrders(orders);

    // Attach UTR details for pending direct-UPI confirmations
    let pendingUpiOrders = [];
    if (pendingUpiRaw.length > 0) {
      const enrichedPending = await attachItemsToOrders(pendingUpiRaw);
      const pendingPayments = await Payment.find({
        orderId: { $in: pendingUpiRaw.map((o) => o._id) },
      }).select('orderId utrNumber upiIdUsed');
      const payMap = Object.fromEntries(
        pendingPayments.map((p) => [p.orderId.toString(), p])
      );
      pendingUpiOrders = enrichedPending.map((o) => ({
        ...o,
        utrNumber: payMap[o._id.toString()]?.utrNumber || '',
        upiIdUsed: payMap[o._id.toString()]?.upiIdUsed || '',
      }));
    }

    res.json({
      success: true,
      orders: enriched,
      pendingUpiOrders,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Staff verifies Direct Owner UPI payment received & issues order token
// @route   POST /api/worker/orders/:id/confirm-upi
// @access  Private (Worker for assigned stall, Owner for own stall)
export const confirmDirectUpiByStaff = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (
      req.user.role === 'worker' &&
      order.stallId.toString() !== req.scopedStallId
    ) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Cannot confirm payments for another stall.',
      });
    }

    if (req.user.role === 'owner') {
      await verifyStallOwnership(req.user._id, order.stallId);
    }

    const payment = await Payment.findOne({ orderId: order._id }).sort({
      createdAt: -1,
    });
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment record not found for this order.',
      });
    }

    const result = await finalizeVerifiedPayment(payment, {
      razorpayPaymentId: payment.utrNumber
        ? `UTR-${payment.utrNumber}`
        : `UPI-${Date.now()}`,
      method: 'upi',
    });

    res.json({
      success: true,
      message: `UPI payment confirmed! Token ${result.order.tokenNumber} issued.`,
      order: result.order,
    });
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowedTargets = ['preparing', 'ready', 'completed'];

    if (!allowedTargets.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Allowed: preparing, ready, completed.',
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (
      req.user.role === 'worker' &&
      order.stallId.toString() !== req.scopedStallId
    ) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You cannot update orders from another stall.',
      });
    }

    if (req.user.role === 'owner') {
      await verifyStallOwnership(req.user._id, order.stallId);
    }

    if (order.paymentStatus !== 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Cannot process an unpaid order.',
      });
    }

    const validTransitions = {
      new: ['preparing', 'ready'],
      preparing: ['ready', 'completed'],
      ready: ['completed'],
    };

    if (!validTransitions[order.orderStatus]?.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot move order from "${order.orderStatus}" to "${status}".`,
      });
    }

    if (req.user.role === 'worker') {
      const workerProfile = await Worker.findOne({ userId: req.user._id });
      if (workerProfile) {
        order.handledByWorkerId = workerProfile._id;
      }
    }

    order.orderStatus = status;
    if (status === 'ready') order.readyAt = new Date();
    if (status === 'completed') {
      order.completedAt = new Date();
      order.tokenVerified = true;
    }

    await order.save();

    const populated = await Order.findById(order._id).populate(
      'stallId',
      'name stallCode tokenPrefix'
    );
    const items = await OrderItem.find({ orderId: order._id }).select(
      'orderId productName unitPrice quantity lineTotal notes'
    );

    const updatedPayload = {
      ...populated.toObject(),
      items,
    };

    try {
      const io = getIO();
      if (io) {
        const stallRoom = order.stallId.toString();
        io.to(`stall_${stallRoom}`).emit('order:updated', updatedPayload);
        io.to(`order_${order.orderNumber}`).emit('order:updated', {
          orderNumber: order.orderNumber,
          orderStatus: order.orderStatus,
          paymentStatus: order.paymentStatus,
          tokenNumber: order.tokenNumber,
          readyAt: order.readyAt,
          completedAt: order.completedAt,
        });
        io.to(`display_${stallRoom}`).emit('display:updated', {
          _id: order._id,
          tokenNumber: order.tokenNumber,
          orderStatus: order.orderStatus,
          customerName: order.customerName,
          estimatedPrepMinutes: order.estimatedPrepMinutes,
          createdAt: order.createdAt,
          readyAt: order.readyAt,
          completedAt: order.completedAt,
        });
      }
    } catch {
      // Non-fatal
    }

    res.json({
      success: true,
      message: `Token ${order.tokenNumber} marked as ${status.toUpperCase()}.`,
      order: updatedPayload,
    });
  } catch (error) {
    next(error);
  }
};

export const verifyCustomerToken = async (req, res, next) => {
  try {
    const { tokenNumber, stallId } = req.body;
    const targetStallId = req.scopedStallId || stallId;

    if (!targetStallId) {
      return res.status(400).json({
        success: false,
        message: 'Please select a stall to verify token.',
      });
    }

    if (!tokenNumber || !tokenNumber.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a token number (e.g., S1-001).',
      });
    }

    const stall =
      req.user.role === 'owner'
        ? await verifyStallOwnership(req.user._id, targetStallId)
        : await Stall.findById(targetStallId);

    if (!stall) {
      return res.status(404).json({
        success: false,
        message: 'Stall not found.',
      });
    }

    let normalizedToken = tokenNumber.trim().toUpperCase();
    if (/^\d{1,4}$/.test(normalizedToken)) {
      normalizedToken = `${stall.tokenPrefix}-${normalizedToken.padStart(3, '0')}`;
    }

    const order = await Order.findOne({
      stallId: stall._id,
      tokenNumber: normalizedToken,
      paymentStatus: 'paid',
    })
      .populate('stallId', 'name stallCode tokenPrefix')
      .sort({ createdAt: -1 });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: `No paid order found for token "${normalizedToken}" at ${stall.name}.`,
      });
    }

    if (!order.tokenVerified) {
      order.tokenVerified = true;
      await order.save();
    }

    const items = await OrderItem.find({ orderId: order._id }).select(
      'productName unitPrice quantity lineTotal notes'
    );

    res.json({
      success: true,
      message: `Token ${order.tokenNumber} verified!`,
      order: {
        ...order.toObject(),
        items,
      },
    });
  } catch (error) {
    next(error);
  }
};