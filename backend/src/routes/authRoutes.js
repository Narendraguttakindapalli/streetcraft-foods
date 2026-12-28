import express from 'express';
import {
  getSetupStatus,
  setupOwner,
  loginUser,
  getMe,
  changePassword,
  forgotPassword,
  resetPasswordWithOtp,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/setup-status', getSetupStatus);
router.post('/setup-owner', setupOwner);
router.post('/login', loginUser);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPasswordWithOtp);
router.get('/me', protect, getMe);
router.put('/change-password', protect, changePassword);

export default router;