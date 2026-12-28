import express from 'express';
import {
  getWorkers,
  createWorker,
  updateWorker,
  toggleWorkerStatus,
} from '../controllers/workerController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Only the Owner can manage workers
router.use(protect, authorize('owner'));

router.route('/').get(getWorkers).post(createWorker);
router.route('/:id').put(updateWorker);
router.patch('/:id/status', toggleWorkerStatus);

export default router;