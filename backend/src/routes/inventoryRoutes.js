import express from 'express';
import {
  getInventoryItems,
  createInventoryItem,
  updateInventoryItem,
  recordStockTransaction,
  getStockTransactions,
  toggleInventoryStatus,
} from '../controllers/inventoryController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('owner'));

router.get('/transactions', getStockTransactions);

router.route('/').get(getInventoryItems).post(createInventoryItem);
router.put('/:id', updateInventoryItem);
router.post('/:id/transaction', recordStockTransaction);
router.patch('/:id/status', toggleInventoryStatus);

export default router;