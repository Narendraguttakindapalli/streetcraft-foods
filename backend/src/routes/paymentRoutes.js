import express from 'express';
import {
  createPaymentOrder,
  submitDirectUpiUtr,
  verifyPayment,
  markPaymentFailed,
  getPayments,
  refundPayment,
  getOwnerPaymentSettings,
  updateOwnerPaymentSettings,
} from '../controllers/paymentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public checkout payment routes
router.post('/create-order', createPaymentOrder);
router.post('/submit-utr', submitDirectUpiUtr);
router.post('/verify', verifyPayment);
router.post('/mark-failed', markPaymentFailed);

// Owner-only Bank/UPI settings, ledger & refunds
router.get('/owner-settings', protect, authorize('owner'), getOwnerPaymentSettings);
router.put('/owner-settings', protect, authorize('owner'), updateOwnerPaymentSettings);
router.get('/', protect, authorize('owner'), getPayments);
router.post('/:id/refund', protect, authorize('owner'), refundPayment);

export default router;