import express from 'express';
import {
  getProducts,
  createProduct,
  updateProduct,
  toggleProductAvailability,
  toggleProductStatus,
} from '../controllers/productController.js';
import {
  protect,
  authorize,
  enforceStallAccess,
} from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(enforceStallAccess, getProducts)
  .post(authorize('owner'), createProduct);

router.put('/:id', authorize('owner'), updateProduct);
router.patch('/:id/availability', authorize('owner'), toggleProductAvailability);
router.patch('/:id/status', authorize('owner'), toggleProductStatus);

export default router;