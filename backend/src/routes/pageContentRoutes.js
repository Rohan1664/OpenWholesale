import express from 'express';
import {
  getAllPageContents,
  getPageContent,
  updatePageContent,
} from '../controllers/pageContentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes
router.get('/', getAllPageContents);
router.get('/:pageKey', getPageContent);

// Admin protected routes
router.put('/:pageKey', protect, authorize('admin'), updatePageContent);

export default router;
