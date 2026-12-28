import express from 'express';
import {
  getAnalyticsOverview,
  exportBusinessReportCSV,
} from '../controllers/analyticsController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('owner'));

router.get('/overview', getAnalyticsOverview);
router.get('/export-csv', exportBusinessReportCSV);

export default router;