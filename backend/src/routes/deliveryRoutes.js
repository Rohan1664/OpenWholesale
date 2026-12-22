import express from 'express';
import {
  getAssignedOrders,
  getPendingOrders,
  getCompletedOrders,
  getTodayCollection,
  acceptOrder,
  rejectOrder,
  startDelivery,
  completeDelivery,
  createWalkInOrder,
  getDeliveryProfile,
  updateLocation
} from '../controllers/deliveryController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('delivery'));

// Orders
router.get('/orders', getAssignedOrders);
router.get('/orders/pending', getPendingOrders);
router.get('/orders/completed', getCompletedOrders);
router.put('/orders/:id/accept', acceptOrder);
router.put('/orders/:id/reject', rejectOrder);
router.put('/orders/:id/start', startDelivery);
router.put('/orders/:id/complete', completeDelivery);

// Walk-in orders
router.post('/walk-in-order', createWalkInOrder);

// Collections
router.get('/collections/today', getTodayCollection);

// Profile
router.get('/profile', getDeliveryProfile);
router.put('/location', updateLocation);

export default router;