import express from 'express';
import {
  getExpenses,
  createExpense,
  logDailyWorkerWages,
  updateExpense,
  toggleExpenseStatus,
} from '../controllers/expenseController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('owner'));

router.post('/log-wages', logDailyWorkerWages);

router.route('/').get(getExpenses).post(createExpense);
router.put('/:id', updateExpense);
router.patch('/:id/status', toggleExpenseStatus);

export default router;