import express from 'express';
import { getCart, addToCart, updateCartItem, removeFromCart, clearCart, getCartQuotationPdf } from '../controllers/cartController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect, authorize('customer'));
router.get('/', getCart);
router.get('/quotation/pdf', getCartQuotationPdf);
router.post('/add', addToCart);
router.put('/:productId', updateCartItem);
router.delete('/:productId', removeFromCart);
router.delete('/', clearCart);
export default router;
