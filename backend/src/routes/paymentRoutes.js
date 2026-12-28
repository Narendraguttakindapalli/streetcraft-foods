import express from 'express';
import {
  createPaymentOrder,
  verifyPayment,
  markPaymentFailed,
  getPayments,
  refundPayment,
} from '../controllers/paymentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public checkout payment routes
router.post('/create-order', createPaymentOrder);
router.post('/verify', verifyPayment);
router.post('/mark-failed', markPaymentFailed);

// Owner-only financial ledger & refund routes
router.get('/', protect, authorize('owner'), getPayments);
router.post('/:id/refund', protect, authorize('owner'), refundPayment);

export default router;