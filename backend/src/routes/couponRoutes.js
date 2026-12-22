import express from 'express';
import {
  validateCoupon,
  applyCoupon
} from '../controllers/couponController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('customer', 'admin', 'delivery'));

router.post('/validate', validateCoupon);
router.put('/:code/apply', applyCoupon);

export default router;