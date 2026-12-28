import crypto from 'crypto';
import mongoose from 'mongoose';
import Razorpay from 'razorpay';
import Order from '../models/Order.js';
import OrderItem from '../models/OrderItem.js';
import Payment from '../models/Payment.js';
import { generateNextStallToken } from '../utils/tokenGenerator.js';
import { getIO } from '../config/socket.js';

const hasValidRazorpayKeys = () => {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
  return keyId.startsWith('rzp_') && keySecret.length > 10;
};

const isDevSandboxAllowed = () => {
  return (
    process.env.NODE_ENV !== 'production' &&
    process.env.ALLOW_DEV_PAYMENT_SANDBOX === 'true' &&
    !hasValidRazorpayKeys()
  );
};

const getRazorpayClient = () => {
  if (!hasValidRazorpayKeys()) return null;
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID.trim(),
    key_secret: process.env.RAZORPAY_KEY_SECRET.trim(),
  });
};

const isValidHmac = (expectedHex, receivedHex) => {
  if (!expectedHex || !receivedHex) return false;
  const a = Buffer.from(expectedHex, 'utf8');
  const b = Buffer.from(receivedHex, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

const finalizeVerifiedPayment = async (
  payment,
  { razorpayPaymentId, razorpaySignature, method, eventId }
) => {
  const order = await Order.findById(payment.orderId);
  if (!order) {
    throw new Error('Linked order not found for payment.');
  }

  if (
    payment.status === 'captured' &&
    order.paymentStatus === 'paid' &&
    order.tokenNumber
  ) {
    if (eventId && !payment.webhookEventIds.includes(eventId)) {
      payment.webhookEventIds.push(eventId);
      await payment.save();
    }
    return { order, payment, alreadyVerified: true };
  }

  const tokenNumber = order.tokenNumber || (await generateNextStallToken(order.stallId));

  payment.razorpayPaymentId = razorpayPaymentId || payment.razorpayPaymentId;
  payment.razorpaySignature = razorpaySignature || payment.razorpaySignature;
  payment.method = method || payment.method || 'upi';
  payment.status = 'captured';
  payment.verifiedAt = payment.verifiedAt || new Date();
  if (eventId && !payment.webhookEventIds.includes(eventId)) {
    payment.webhookEventIds.push(eventId);
  }
  await payment.save();

  order.paymentStatus = 'paid';
  order.orderStatus = order.orderStatus === 'awaiting_payment' ? 'new' : order.orderStatus;
  order.tokenNumber = tokenNumber;
  await order.save();

  try {
    const io = getIO();
    if (io) {
      const items = await OrderItem.find({ orderId: order._id }).select(
        'productName unitPrice quantity lineTotal notes'
      );
      const payload = {
        ...order.toObject(),
        items,
      };
      const stallRoom = order.stallId.toString();
      io.to(`stall_${stallRoom}`).emit('order:new', payload);
      io.to(`order_${order.orderNumber}`).emit('order:updated', {
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        tokenNumber: order.tokenNumber,
      });
      io.to(`display_${stallRoom}`).emit('display:updated', {
        _id: order._id,
        tokenNumber: order.tokenNumber,
        orderStatus: order.orderStatus,
        customerName: order.customerName,
        estimatedPrepMinutes: order.estimatedPrepMinutes,
        createdAt: order.createdAt,
        readyAt: order.readyAt,
      });
    }
  } catch (socketErr) {
    console.error('Socket emit error (non-fatal):', socketErr.message);
  }

  return { order, payment, alreadyVerified: false };
};

export const createPaymentOrder = async (req, res, next) => {
  try {
    const { orderNumber } = req.body;
    if (!orderNumber) {
      return res.status(400).json({
        success: false,
        message: 'orderNumber is required.',
      });
    }

    const order = await Order.findOne({
      orderNumber: orderNumber.toUpperCase().trim(),
    }).populate('stallId', 'name stallCode slug location tokenPrefix');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (order.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'This order is already paid.',
      });
    }

    const amountInPaise = Math.round(Number(order.totalAmount) * 100);
    if (amountInPaise < 100) {
      return res.status(400).json({
        success: false,
        message: 'Minimum online payment amount is ₹1.00.',
      });
    }

    const razorpay = getRazorpayClient();

    if (razorpay) {
      const rzpOrder = await razorpay.orders.create({
        amount: amountInPaise,
        currency: 'INR',
        receipt: order.orderNumber,
        notes: {
          orderId: order._id.toString(),
          orderNumber: order.orderNumber,
          stallId: order.stallId._id.toString(),
          stallCode: order.stallId.stallCode,
        },
      });

      const payment = await Payment.create({
        orderId: order._id,
        stallId: order.stallId._id,
        gateway: 'razorpay',
        razorpayOrderId: rzpOrder.id,
        amountInPaise,
        amountInINR: Number(order.totalAmount),
        currency: 'INR',
        status: 'created',
      });

      return res.status(201).json({
        success: true,
        mode: 'razorpay',
        keyId: process.env.RAZORPAY_KEY_ID.trim(),
        razorpayOrderId: rzpOrder.id,
        amountInPaise,
        currency: 'INR',
        paymentId: payment._id,
        order: {
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          stallName: order.stallId.name,
        },
      });
    }

    if (isDevSandboxAllowed()) {
      const devOrderId = `order_dev_${crypto.randomBytes(6).toString('hex')}`;
      const payment = await Payment.create({
        orderId: order._id,
        stallId: order.stallId._id,
        gateway: 'razorpay',
        razorpayOrderId: devOrderId,
        amountInPaise,
        amountInINR: Number(order.totalAmount),
        currency: 'INR',
        method: 'upi',
        status: 'created',
      });

      return res.status(201).json({
        success: true,
        mode: 'dev_sandbox',
        razorpayOrderId: devOrderId,
        amountInPaise,
        currency: 'INR',
        paymentId: payment._id,
        order: {
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          stallName: order.stallId.name,
        },
      });
    }

    return res.status(503).json({
      success: false,
      message:
        'Razorpay Test API keys are not configured in backend/.env yet.',
    });
  } catch (error) {
    next(error);
  }
};

export const verifyPayment = async (req, res, next) => {
  try {
    const {
      orderNumber,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      method,
    } = req.body;

    if (!orderNumber || !razorpay_order_id) {
      return res.status(400).json({
        success: false,
        message: 'Order number and Razorpay order ID are required.',
      });
    }

    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment record not found.',
      });
    }

    const order = await Order.findById(payment.orderId);
    if (!order || order.orderNumber !== orderNumber.toUpperCase().trim()) {
      return res.status(400).json({
        success: false,
        message: 'Order mismatch detected during verification.',
      });
    }

    if (razorpay_order_id.startsWith('order_dev_')) {
      if (!isDevSandboxAllowed()) {
        return res.status(403).json({
          success: false,
          message: 'Development sandbox verification is disabled.',
        });
      }
      const devPayId = `pay_dev_${crypto.randomBytes(6).toString('hex')}`;
      const devSecret = process.env.RAZORPAY_WEBHOOK_SECRET || 'dev_secret';
      const generatedSig = crypto
        .createHmac('sha256', devSecret)
        .update(`${razorpay_order_id}|${devPayId}`)
        .digest('hex');

      const result = await finalizeVerifiedPayment(payment, {
        razorpayPaymentId: devPayId,
        razorpaySignature: generatedSig,
        method: method || 'upi',
      });

      return res.json({
        success: true,
        message: 'Development sandbox payment verified and token generated.',
        tokenNumber: result.order.tokenNumber,
        order: result.order,
        payment: result.payment,
      });
    }

    if (!razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Missing Razorpay payment ID or signature.',
      });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keySecret) {
      return res.status(503).json({
        success: false,
        message: 'Razorpay key secret is missing on server.',
      });
    }

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (!isValidHmac(expectedSignature, razorpay_signature)) {
      payment.status = 'failed';
      payment.failureReason = 'Invalid Razorpay signature verification';
      await payment.save();

      return res.status(400).json({
        success: false,
        message:
          'Payment verification failed! Invalid cryptographic signature. No token generated.',
      });
    }

    let detectedMethod = method || 'upi';
    const razorpay = getRazorpayClient();
    if (razorpay) {
      try {
        const rzpPay = await razorpay.payments.fetch(razorpay_payment_id);
        detectedMethod = rzpPay.method || detectedMethod;
      } catch {
        // Non-blocking fallback
      }
    }

    const result = await finalizeVerifiedPayment(payment, {
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      method: detectedMethod,
    });

    res.json({
      success: true,
      message: 'Payment verified securely! Order token generated.',
      tokenNumber: result.order.tokenNumber,
      order: result.order,
      payment: result.payment,
    });
  } catch (error) {
    next(error);
  }
};

export const markPaymentFailed = async (req, res, next) => {
  try {
    const { razorpay_order_id, reason } = req.body;
    if (!razorpay_order_id) {
      return res.status(400).json({
        success: false,
        message: 'razorpay_order_id is required.',
      });
    }

    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment record not found.',
      });
    }

    if (payment.status === 'captured') {
      return res.json({
        success: true,
        message: 'Payment was already captured.',
      });
    }

    payment.status = 'failed';
    payment.failureReason = reason || 'Payment cancelled or failed at gateway';
    await payment.save();

    await Order.findByIdAndUpdate(payment.orderId, {
      paymentStatus: 'failed',
    });

    res.json({
      success: true,
      message: 'Payment failure recorded. You may retry payment.',
    });
  } catch (error) {
    next(error);
  }
};

export const handleRazorpayWebhook = async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
    const signature = req.headers['x-razorpay-signature'];

    if (!webhookSecret || !signature) {
      return res.status(400).json({ message: 'Missing webhook signature or secret' });
    }

    const rawBody = Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(JSON.stringify(req.body));

    const expectedSig = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest('hex');

    if (!isValidHmac(expectedSig, signature)) {
      return res.status(400).json({ message: 'Invalid webhook signature' });
    }

    const payload = JSON.parse(rawBody.toString('utf8'));
    const eventType = payload.event;
    const payEntity = payload.payload?.payment?.entity;

    if (!payEntity || !payEntity.order_id) {
      return res.status(200).json({ status: 'ignored_no_order' });
    }

    const eventId =
      req.headers['x-razorpay-event-id'] || `${eventType}_${payEntity.id}`;

    const payment = await Payment.findOne({ razorpayOrderId: payEntity.order_id });
    if (!payment) {
      return res.status(200).json({ status: 'payment_not_found' });
    }

    if (payment.webhookEventIds.includes(eventId)) {
      return res.status(200).json({ status: 'duplicate_ignored' });
    }

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      await finalizeVerifiedPayment(payment, {
        razorpayPaymentId: payEntity.id,
        method: payEntity.method || 'upi',
        eventId,
      });
    } else if (eventType === 'payment.failed') {
      if (payment.status !== 'captured') {
        payment.status = 'failed';
        payment.failureReason =
          payEntity.error_description || 'Payment failed via Razorpay webhook';
        payment.webhookEventIds.push(eventId);
        await payment.save();

        await Order.findByIdAndUpdate(payment.orderId, {
          paymentStatus: 'failed',
        });
      }
    }

    res.status(200).json({ status: 'ok' });
  } catch (error) {
    console.error('Razorpay Webhook Error:', error);
    res.status(500).json({ message: 'Webhook processing error' });
  }
};

export const getPayments = async (req, res, next) => {
  try {
    const { stallId, status, search } = req.query;
    const filter = {};

    if (stallId && stallId !== 'all') {
      if (!mongoose.Types.ObjectId.isValid(stallId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid stallId.',
        });
      }
      filter.stallId = new mongoose.Types.ObjectId(stallId);
    }

    if (status && status !== 'all') {
      filter.status = status;
    }

    const payments = await Payment.find(filter)
      .populate('stallId', 'name stallCode')
      .populate(
        'orderId',
        'orderNumber tokenNumber customerName customerPhone orderSource orderStatus totalAmount'
      )
      .sort({ createdAt: -1 })
      .limit(200);

    const filtered =
      search && search.trim()
        ? payments.filter((p) => {
            const q = search.trim().toLowerCase();
            return (
              p.razorpayOrderId?.toLowerCase().includes(q) ||
              p.razorpayPaymentId?.toLowerCase().includes(q) ||
              p.orderId?.orderNumber?.toLowerCase().includes(q) ||
              p.orderId?.tokenNumber?.toLowerCase().includes(q)
            );
          })
        : payments;

    res.json({
      success: true,
      payments: filtered,
    });
  } catch (error) {
    next(error);
  }
};

export const refundPayment = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const payment = await Payment.findById(req.params.id);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment record not found.',
      });
    }

    if (payment.status !== 'captured') {
      return res.status(400).json({
        success: false,
        message: 'Only captured (paid) transactions can be refunded.',
      });
    }

    if (payment.razorpayOrderId.startsWith('order_dev_')) {
      if (!isDevSandboxAllowed()) {
        return res.status(403).json({
          success: false,
          message: 'Sandbox refunds disabled.',
        });
      }
      payment.refundId = `rfnd_dev_${crypto.randomBytes(5).toString('hex')}`;
    } else {
      const razorpay = getRazorpayClient();
      if (!razorpay) {
        return res.status(503).json({
          success: false,
          message: 'Razorpay API keys are required to process a refund.',
        });
      }
      const rzpRefund = await razorpay.payments.refund(payment.razorpayPaymentId, {
        amount: payment.amountInPaise,
        notes: {
          reason: reason || 'Owner initiated refund from StreetCraft Foods',
        },
      });
      payment.refundId = rzpRefund.id;
    }

    payment.status = 'refunded';
    payment.refundAmountINR = payment.amountInINR;
    payment.refundStatus = 'processed';
    payment.refundedAt = new Date();
    await payment.save();

    const updatedOrder = await Order.findByIdAndUpdate(
      payment.orderId,
      {
        paymentStatus: 'refunded',
        orderStatus: 'cancelled',
      },
      { new: true }
    );

    try {
      const io = getIO();
      if (io && updatedOrder) {
        const stallRoom = updatedOrder.stallId.toString();
        io.to(`stall_${stallRoom}`).emit('order:updated', {
          orderId: updatedOrder._id,
          orderNumber: updatedOrder.orderNumber,
          orderStatus: updatedOrder.orderStatus,
          paymentStatus: updatedOrder.paymentStatus,
        });
        io.to(`order_${updatedOrder.orderNumber}`).emit('order:updated', {
          orderNumber: updatedOrder.orderNumber,
          orderStatus: updatedOrder.orderStatus,
          paymentStatus: updatedOrder.paymentStatus,
        });
        io.to(`display_${stallRoom}`).emit('display:updated', {
          _id: updatedOrder._id,
          tokenNumber: updatedOrder.tokenNumber,
          orderStatus: updatedOrder.orderStatus,
        });
      }
    } catch {
      // Non-fatal
    }

    res.json({
      success: true,
      message: `Refund of ₹${payment.amountInINR} processed (${payment.refundId}).`,
      payment,
    });
  } catch (error) {
    next(error);
  }
};