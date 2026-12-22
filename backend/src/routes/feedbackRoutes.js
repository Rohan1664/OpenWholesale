import express from 'express';
import { submitOrderFeedback, getMyOrderFeedback, getAllFeedback, updateFeedbackStatus } from '../controllers/feedbackController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);
router.post('/', authorize('customer'), submitOrderFeedback);
router.get('/my', authorize('customer'), getMyOrderFeedback);
router.get('/', authorize('admin'), getAllFeedback);
router.put('/:id/status', authorize('admin'), updateFeedbackStatus);
export default router;
