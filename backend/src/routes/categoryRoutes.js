import express from 'express';
import {
  getCategories,
  createCategory,
  updateCategory,
  toggleCategoryStatus,
} from '../controllers/categoryController.js';
import {
  protect,
  authorize,
  enforceStallAccess,
} from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(enforceStallAccess, getCategories)
  .post(authorize('owner'), createCategory);

router.put('/:id', authorize('owner'), updateCategory);
router.patch('/:id/status', authorize('owner'), toggleCategoryStatus);

export default router;