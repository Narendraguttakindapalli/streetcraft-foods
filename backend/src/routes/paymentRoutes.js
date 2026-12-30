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
  clearOwnerPaymentSettings,
} from '../controllers/paymentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public checkout payment routes
router.post('/create-order', createPaymentOrder);
router.post('/submit-utr', submitDirectUpiUtr);
router.post('/verify', verifyPayment);
router.post('/mark-failed', markPaymentFailed);

// Owner-only Bank/UPI settings, ledger & refunds
router
  .route('/owner-settings')
  .get(protect, authorize('owner'), getOwnerPaymentSettings)
  .put(protect, authorize('owner'), updateOwnerPaymentSettings)
  .delete(protect, authorize('owner'), clearOwnerPaymentSettings);

router.get('/', protect, authorize('owner'), getPayments);
router.post('/:id/refund', protect, authorize('owner'), refundPayment);

export default router;