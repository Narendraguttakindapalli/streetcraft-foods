import express from 'express';
import {
  getWorkerOrders,
  updateOrderStatus,
  verifyCustomerToken,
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
router.patch('/:id/status', updateOrderStatus);

export default router;