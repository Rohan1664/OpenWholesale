import express from 'express';
import {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
} from '../controllers/categoryController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadSingle } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/', getCategories);
router.get('/:id', getCategoryById);

// Admin routes
router.post('/', protect, authorize('admin'), uploadSingle, createCategory);
router.put('/:id', protect, authorize('admin'), uploadSingle, updateCategory);
router.delete('/:id', protect, authorize('admin'), deleteCategory);

export default router;