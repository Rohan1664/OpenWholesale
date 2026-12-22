import express from 'express';
import {
  getInvoiceByOrder,
  getMyInvoices,
  getInvoicePdfByOrder,
  getAllInvoices
} from '../controllers/invoiceController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/my-invoices', authorize('customer'), getMyInvoices);
router.get('/order/:orderId/pdf', authorize('customer', 'admin', 'delivery'), getInvoicePdfByOrder);
router.get('/order/:orderId', authorize('customer', 'admin', 'delivery'), getInvoiceByOrder);
router.get('/', authorize('admin'), getAllInvoices);

export default router;