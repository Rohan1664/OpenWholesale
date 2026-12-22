import express from 'express';

import {
  getDashboardStats,
  getSalesReport,
  getInventoryReport,
  getCustomerReport,
  createCoupon,
  getCoupons,
  updateCoupon,
  deleteCoupon,
  createBanner,
  getBanners,
  getPublicBanners,
  updateBanner,
  deleteBanner,
  updateSettings,
  getSettings
} from '../controllers/adminController.js';

import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadSingle } from '../middleware/uploadMiddleware.js';

const router = express.Router();


// ============================================================
// PUBLIC BANNER ROUTE
// IMPORTANT: This MUST be before router.use(protect, authorize)
// ============================================================

router.get('/public/banners', getPublicBanners);
router.get('/public/settings', getSettings);


// ============================================================
// ADMIN PROTECTED ROUTES
// ============================================================

router.use(protect, authorize('admin'));


// Dashboard

router.get('/dashboard', getDashboardStats);


// Reports

router.get('/reports/sales', getSalesReport);

router.get('/reports/inventory', getInventoryReport);

router.get('/reports/customers', getCustomerReport);


// Coupons

router.post('/coupons', createCoupon);

router.get('/coupons', getCoupons);

router.put('/coupons/:id', updateCoupon);

router.delete('/coupons/:id', deleteCoupon);


// Banners

router.post('/banners', uploadSingle, createBanner);

router.get('/banners', getBanners);

router.put('/banners/:id', uploadSingle, updateBanner);

router.delete('/banners/:id', deleteBanner);


// Settings

router.get('/settings', getSettings);

router.put('/settings', uploadSingle, updateSettings);


export default router;