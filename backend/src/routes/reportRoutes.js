import express from 'express';
import { getReport, downloadReport } from '../controllers/reportController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect, authorize('admin'));
router.get('/:section/:report/download', downloadReport);
router.get('/:section/:report', getReport);
export default router;
