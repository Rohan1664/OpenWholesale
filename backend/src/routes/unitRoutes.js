import express from 'express';
import { getUnits, createUnit, updateUnit, deleteUnit } from '../controllers/unitController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
const router=express.Router(); router.get('/',getUnits); router.post('/',protect,authorize('admin'),createUnit); router.put('/:id',protect,authorize('admin'),updateUnit); router.delete('/:id',protect,authorize('admin'),deleteUnit); export default router;
