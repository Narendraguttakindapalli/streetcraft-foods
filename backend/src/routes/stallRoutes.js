import express from 'express';
import {
  getStalls,
  getStallById,
  createStall,
  updateStall,
  toggleStallStatus,
  getOwnerDashboardSummary,
} from '../controllers/stallController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

// Must come BEFORE '/:id' so 'dashboard' is not treated as an id
router.get('/dashboard/summary', authorize('owner'), getOwnerDashboardSummary);

router.route('/').get(getStalls).post(authorize('owner'), createStall);

router
  .route('/:id')
  .get(getStallById)
  .put(authorize('owner'), updateStall);

router.patch('/:id/status', authorize('owner'), toggleStallStatus);

export default router;