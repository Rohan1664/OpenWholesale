import express from 'express';
import {
  getProductReviews,
  createReview,
  updateReview,
  deleteReview
} from '../controllers/reviewController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadMultiple } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/product/:productId', getProductReviews);

router.use(protect);

router.post('/', authorize('customer'), uploadMultiple, createReview);
router.put('/:id', authorize('customer'), updateReview);
router.delete('/:id', authorize('customer', 'admin'), deleteReview);

export default router;