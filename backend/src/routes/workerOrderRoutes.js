import express from 'express';
import {
  getWorkerOrders,
  updateOrderStatus,
  verifyCustomerToken,
  confirmDirectUpiByStaff,
} from '../controllers/workerOrderController.js';
import {
  protect,
  authorize,
  enforceStallAccess,
} from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('worker', 'owner'), enforceStallAccess);

router.get('/', getWorkerOrders);
router.post('/verify-token', verifyCustomerToken);
router.post('/:id/confirm-upi', confirmDirectUpiByStaff);
router.patch('/:id/status', updateOrderStatus);

export default router;