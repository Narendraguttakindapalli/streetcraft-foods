import crypto from 'crypto';
import Razorpay from 'razorpay';
import Order from '../models/Order.js';
import OrderItem from '../models/OrderItem.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';
import { generateNextStallToken } from '../utils/tokenGenerator.js';
import { getIO } from '../config/socket.js';
import {
  resolveOwnerStallScope,
  verifyStallOwnership,
} from '../utils/ownerScope.js';

const hasEnvRazorpayKeys = () => {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
  return keyId.startsWith('rzp_') && keySecret.length > 10;
};

const isDevSandboxAllowed = () => {
  return (
    process.env.NODE_ENV !== 'production' &&
    process.env.ALLOW_DEV_PAYMENT_SANDBOX === 'true'
  );
};

const getRazorpayKeysForOwner = (owner) => {
  const oKey = owner?.paymentSettings?.razorpayKeyId?.trim() || '';
  const oSecret = owner?.paymentSettings?.razorpayKeySecret?.trim() || '';
  if (oKey.startsWith('rzp_') && oSecret.length > 10) {
    return { keyId: oKey, keySecret: oSecret, source: 'owner' };
  }
  if (hasEnvRazorpayKeys()) {
    return {
      keyId: process.env.RAZORPAY_KEY_ID.trim(),
      keySecret: process.env.RAZORPAY_KEY_SECRET.trim(),
      source: 'platform',
    };
  }
  return null;
};

const isValidHmac = (expectedHex, receivedHex) => {
  if (!expectedHex || !receivedHex) return false;
  const a = Buffer.from(expectedHex, 'utf8');
  const b = Buffer.from(receivedHex, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

export const finalizeVerifiedPayment = async (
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
      const payload = { ...order.toObject(), items };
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

// @desc    Get current Owner's Bank & UPI Payment Settings
// @route   GET /api/payments/owner-settings
// @access  Private (Owner only)
export const getOwnerPaymentSettings = async (req, res, next) => {
  try {
    const owner = await User.findById(req.user._id).select(
      '+paymentSettings.razorpayKeySecret'
    );
    const ps = owner?.paymentSettings || {};

    res.json({
      success: true,
      settings: {
        payeeName: ps.payeeName || owner?.name || '',
        upiId: ps.upiId || '',
        bankName: ps.bankName || '',
        accountLast4: ps.accountLast4 || '',
        ifscCode: ps.ifscCode || '',
        razorpayKeyId: ps.razorpayKeyId || '',
        hasRazorpaySecret: Boolean(ps.razorpayKeySecret),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Save current Owner's Bank & UPI Payment Settings
// @route   PUT /api/payments/owner-settings
// @access  Private (Owner only)
export const updateOwnerPaymentSettings = async (req, res, next) => {
  try {
    const {
      payeeName,
      upiId,
      bankName,
      accountNumber,
      ifscCode,
      razorpayKeyId,
      razorpayKeySecret,
    } = req.body;

    if (upiId && !/^[\w.-]+@[\w.-]+$/.test(upiId.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid UPI ID (e.g., name@okicici, 9876543210@ybl).',
      });
    }

    const owner = await User.findById(req.user._id).select(
      '+paymentSettings.accountNumber +paymentSettings.razorpayKeySecret'
    );

    const existing = owner.paymentSettings || {};
    const cleanAccount = accountNumber?.trim();

    owner.paymentSettings = {
      payeeName: payeeName !== undefined ? payeeName.trim() : existing.payeeName || '',
      upiId: upiId !== undefined ? upiId.trim().toLowerCase() : existing.upiId || '',
      bankName: bankName !== undefined ? bankName.trim() : existing.bankName || '',
      accountNumber: cleanAccount || existing.accountNumber || '',
      accountLast4: cleanAccount
        ? cleanAccount.slice(-4)
        : existing.accountLast4 || '',
      ifscCode:
        ifscCode !== undefined ? ifscCode.trim().toUpperCase() : existing.ifscCode || '',
      razorpayKeyId:
        razorpayKeyId !== undefined ? razorpayKeyId.trim() : existing.razorpayKeyId || '',
      razorpayKeySecret:
        razorpayKeySecret && razorpayKeySecret.trim()
          ? razorpayKeySecret.trim()
          : existing.razorpayKeySecret || '',
    };

    await owner.save({ validateBeforeSave: false });

    res.json({
      success: true,
      message: 'Your Bank & UPI Payment Details have been saved!',
      settings: {
        payeeName: owner.paymentSettings.payeeName,
        upiId: owner.paymentSettings.upiId,
        bankName: owner.paymentSettings.bankName,
        accountLast4: owner.paymentSettings.accountLast4,
        ifscCode: owner.paymentSettings.ifscCode,
        razorpayKeyId: owner.paymentSettings.razorpayKeyId,
        hasRazorpaySecret: Boolean(owner.paymentSettings.razorpayKeySecret),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create payment order using THAT stall Owner's Bank/UPI/Razorpay details
// @route   POST /api/payments/create-order
// @access  Public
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
    }).populate('stallId', 'name stallCode slug location tokenPrefix createdBy');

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

    // Load THIS stall's Owner payment configuration
    const owner = await User.findById(order.stallId.createdBy).select(
      'name paymentSettings +paymentSettings.razorpayKeySecret'
    );
    const ps = owner?.paymentSettings || {};
    const ownerUpiInfo = {
      upiId: ps.upiId || '',
      payeeName: ps.payeeName || owner?.name || order.stallId.name,
      bankName: ps.bankName || '',
      configured: Boolean(ps.upiId),
    };

    const rzpKeys = getRazorpayKeysForOwner(owner);

    // 1. Real Razorpay Checkout (Owner's own Razorpay keys or Platform Razorpay)
    if (rzpKeys) {
      const razorpay = new Razorpay({
        key_id: rzpKeys.keyId,
        key_secret: rzpKeys.keySecret,
      });

      const rzpOrder = await razorpay.orders.create({
        amount: amountInPaise,
        currency: 'INR',
        receipt: order.orderNumber,
        notes: {
          orderId: order._id.toString(),
          orderNumber: order.orderNumber,
          stallId: order.stallId._id.toString(),
          stallCode: order.stallId.stallCode,
          ownerId: order.stallId.createdBy.toString(),
        },
      });

      const payment = await Payment.create({
        orderId: order._id,
        stallId: order.stallId._id,
        gateway: 'razorpay',
        razorpayOrderId: rzpOrder.id,
        upiIdUsed: ownerUpiInfo.upiId,
        amountInPaise,
        amountInINR: Number(order.totalAmount),
        currency: 'INR',
        status: 'created',
      });

      return res.status(201).json({
        success: true,
        mode: 'razorpay',
        keyId: rzpKeys.keyId,
        razorpayOrderId: rzpOrder.id,
        amountInPaise,
        currency: 'INR',
        paymentId: payment._id,
        ownerUpi: ownerUpiInfo,
        order: {
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          stallName: order.stallId.name,
        },
      });
    }

    // 2. Direct Owner UPI QR (Customer scans Owner's real UPI QR -> Worker verifies UTR)
    // OR 3. Dev Sandbox Mode (shows Owner's real UPI ID in QR + allows Simulate Success)
    const isSandbox = isDevSandboxAllowed();
    if (ownerUpiInfo.configured || isSandbox) {
      const refOrderId = isSandbox
        ? `order_dev_${crypto.randomBytes(6).toString('hex')}`
        : `order_upi_${crypto.randomBytes(6).toString('hex')}`;

      const fallbackUpi =
        ownerUpiInfo.upiId ||
        `${order.stallId.slug.replace(/[^a-z0-9]/g, '').slice(0, 14) || 'stall'}@upi`;

      const payment = await Payment.create({
        orderId: order._id,
        stallId: order.stallId._id,
        gateway: isSandbox ? 'razorpay' : 'direct_upi',
        razorpayOrderId: refOrderId,
        upiIdUsed: fallbackUpi,
        amountInPaise,
        amountInINR: Number(order.totalAmount),
        currency: 'INR',
        method: 'upi',
        status: 'created',
      });

      return res.status(201).json({
        success: true,
        mode: isSandbox ? 'dev_sandbox' : 'direct_upi',
        razorpayOrderId: refOrderId,
        amountInPaise,
        currency: 'INR',
        paymentId: payment._id,
        ownerUpi: {
          ...ownerUpiInfo,
          upiId: fallbackUpi,
        },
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
        'This stall owner has not configured their UPI / Razorpay payment details yet.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Customer submits 12-digit UPI Ref/UTR after paying Owner's Direct UPI QR
// @route   POST /api/payments/submit-utr
// @access  Public
export const submitDirectUpiUtr = async (req, res, next) => {
  try {
    const { orderNumber, razorpay_order_id, utrNumber } = req.body;
    if (!orderNumber || !razorpay_order_id || !utrNumber || utrNumber.trim().length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid UPI Reference / UTR number (minimum 6 characters).',
      });
    }

    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment session not found.',
      });
    }

    const order = await Order.findById(payment.orderId);
    if (!order || order.orderNumber !== orderNumber.toUpperCase().trim()) {
      return res.status(400).json({
        success: false,
        message: 'Order mismatch.',
      });
    }

    if (order.paymentStatus === 'paid') {
      return res.json({
        success: true,
        message: 'Order is already verified and paid.',
        order,
      });
    }

    payment.utrNumber = utrNumber.trim().toUpperCase();
    payment.status = 'pending_verification';
    await payment.save();

    order.paymentStatus = 'pending_verification';
    await order.save();

    // Notify Stall Worker Terminal to verify UTR against their UPI app / Soundbox
    try {
      const io = getIO();
      if (io) {
        io.to(`stall_${order.stallId.toString()}`).emit('payment:pending_utr', {
          orderId: order._id,
          orderNumber: order.orderNumber,
          amountInINR: payment.amountInINR,
          utrNumber: payment.utrNumber,
          customerName: order.customerName,
        });
      }
    } catch {
      // Non-fatal
    }

    res.json({
      success: true,
      message:
        'UPI Reference submitted! Stall staff is confirming payment to issue your token.',
      order,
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

    const order = await Order.findById(payment.orderId).populate(
      'stallId',
      'createdBy'
    );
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

    const owner = await User.findById(order.stallId.createdBy).select(
      '+paymentSettings.razorpayKeySecret'
    );
    const rzpKeys = getRazorpayKeysForOwner(owner);
    if (!rzpKeys) {
      return res.status(503).json({
        success: false,
        message: 'Razorpay key secret is missing on server.',
      });
    }

    const expectedSignature = crypto
      .createHmac('sha256', rzpKeys.keySecret)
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
    try {
      const razorpay = new Razorpay({
        key_id: rzpKeys.keyId,
        key_secret: rzpKeys.keySecret,
      });
      const rzpPay = await razorpay.payments.fetch(razorpay_payment_id);
      detectedMethod = rzpPay.method || detectedMethod;
    } catch {
      // Non-blocking fallback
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
    const { scopedMatch } = await resolveOwnerStallScope(req.user._id, stallId);
    const filter = { ...scopedMatch };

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
              p.utrNumber?.toLowerCase().includes(q) ||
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

    await verifyStallOwnership(req.user._id, payment.stallId);

    if (payment.status !== 'captured') {
      return res.status(400).json({
        success: false,
        message: 'Only captured (paid) transactions can be refunded.',
      });
    }

    if (
      payment.razorpayOrderId.startsWith('order_dev_') ||
      payment.gateway === 'direct_upi'
    ) {
      payment.refundId = `rfnd_manual_${crypto.randomBytes(5).toString('hex')}`;
    } else {
      const owner = await User.findById(req.user._id).select(
        '+paymentSettings.razorpayKeySecret'
      );
      const rzpKeys = getRazorpayKeysForOwner(owner);
      if (!rzpKeys) {
        return res.status(503).json({
          success: false,
          message: 'Razorpay API keys are required to process a refund.',
        });
      }
      const razorpay = new Razorpay({
        key_id: rzpKeys.keyId,
        key_secret: rzpKeys.keySecret,
      });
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