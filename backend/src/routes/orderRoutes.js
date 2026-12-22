import express from 'express';
import {
  createOrder,
  adminCreateOrder,
  getAllOrders,
  getMyOrders,
  getOrderById,
  updateOrderShippingAddress,
  updateOrderStatus,
  updateExpectedShipmentDate,
  assignDeliveryPartner,
  addOrderItems,
  uploadOrderDeliveryDocuments,
  deleteOrderDeliveryDocument,
  cancelOrder,
  uncancelOrder,
  getOrderQuotationPdf,
  requestOrderReturn,
  updateRefundDetails,
  assignReturnPartner,
  updateReturnStatus,
  payRefundOrder,
  cancelRefundOrder
} from '../controllers/orderController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadDeliveryDocuments } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.use(protect);

// Customer routes
router.post('/', authorize('customer'), createOrder);
router.post('/admin', authorize('admin', 'delivery'), adminCreateOrder);
router.get('/my-orders', authorize('customer'), getMyOrders);

// Admin and delivery routes
router.get('/', authorize('admin', 'delivery'), getAllOrders);

// Common routes
router.get('/:id/quotation/pdf', authorize('admin', 'delivery', 'customer'), getOrderQuotationPdf);
router.get('/:id', authorize('admin', 'delivery', 'customer'), getOrderById);
router.put('/:id/shipping-address', authorize('admin', 'customer'), updateOrderShippingAddress);
router.put('/:id/status', authorize('admin', 'delivery'), updateOrderStatus);
router.put('/:id/expected-shipment-date', authorize('admin'), updateExpectedShipmentDate);
router.put('/:id/assign', authorize('admin'), assignDeliveryPartner);
router.post('/:id/items', authorize('admin', 'delivery'), addOrderItems);
router.post('/:id/delivery-documents', authorize('admin', 'delivery'), uploadDeliveryDocuments, uploadOrderDeliveryDocuments);
router.delete('/:id/delivery-documents/:documentId', authorize('admin'), deleteOrderDeliveryDocument);
router.put('/:id/cancel', authorize('admin', 'customer'), cancelOrder);
router.put('/:id/uncancel', authorize('admin', 'customer'), uncancelOrder);
router.post('/:id/return', authorize('admin', 'delivery', 'customer'), requestOrderReturn);
router.put('/:id/refund-details', authorize('admin', 'delivery', 'customer'), updateRefundDetails);
router.put('/:id/return/assign', authorize('admin'), assignReturnPartner);
router.put('/:id/return/status', authorize('admin', 'delivery'), updateReturnStatus);
router.put('/:id/refund/payment', authorize('admin', 'delivery'), payRefundOrder);
router.put('/:id/refund/cancel', authorize('admin', 'delivery'), cancelRefundOrder);

export default router;