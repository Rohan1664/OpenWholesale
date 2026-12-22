import express from 'express';
import {
  register,
  login,
  getMe,
  logout,
  forgotPassword,
  resetPassword,
  sendResetOtp,
  resetPasswordWithOtp,
  verifyEmail,
  changePassword
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', protect, logout);
router.post('/forgotpassword', forgotPassword);
router.put('/resetpassword/:resettoken', resetPassword);
router.post('/reset-otp/send', sendResetOtp);
router.post('/reset-otp/verify', resetPasswordWithOtp);
router.get('/verify/:token', verifyEmail);
router.get('/me', protect, getMe);
router.put('/change-password', protect, changePassword);

export default router;