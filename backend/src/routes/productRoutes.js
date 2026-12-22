import express from 'express';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getFeaturedProducts,
  getBestsellerProducts,
  getProductsByCategory,
  updateProductStock
} from '../controllers/productController.js';
import { protect, optionalProtect, authorize } from '../middleware/authMiddleware.js';
import { uploadMultiple } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/', optionalProtect, getProducts);
router.get('/featured', optionalProtect, getFeaturedProducts);
router.get('/bestsellers', optionalProtect, getBestsellerProducts);
router.get('/category/:categoryId', optionalProtect, getProductsByCategory);
router.get('/:id', optionalProtect, getProductById);

// Admin routes
router.post('/', protect, authorize('admin'), uploadMultiple, createProduct);
router.patch('/:id/stock', protect, authorize('admin'), updateProductStock);
router.put('/:id', protect, authorize('admin'), uploadMultiple, updateProduct);
router.delete('/:id', protect, authorize('admin'), deleteProduct);

export default router;