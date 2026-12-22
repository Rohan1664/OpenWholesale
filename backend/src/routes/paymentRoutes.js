import express from 'express';
import {
  recordPayment,
  recordCreditPayment,
  getCreditPaymentEligibility,
  getMyPayments,
  getAllPayments,
  getPaymentById,
  getPaymentStats,
  getPaymentSettings
} from '../controllers/paymentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

// Customer routes
router.get('/my-payments', authorize('customer'), getMyPayments);

// Admin and delivery routes
router.post('/', authorize('admin', 'delivery'), recordPayment);
router.post('/credit', authorize('admin', 'delivery'), recordCreditPayment);
router.get('/credit/eligibility/:customerId', authorize('admin', 'delivery'), getCreditPaymentEligibility);
router.get('/stats', authorize('admin', 'delivery'), getPaymentStats);
router.get('/settings', authorize('admin', 'delivery'), getPaymentSettings);
router.get('/:id', authorize('admin', 'delivery', 'customer'), getPaymentById);
router.get('/', authorize('admin', 'delivery'), getAllPayments);

export default router;