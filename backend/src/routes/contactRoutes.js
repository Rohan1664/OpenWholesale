// backend/src/routes/contactRoutes.js
import express from 'express'
import {
  submitContact,
  getContacts,
  getContactById,
  updateContactStatus,
  deleteContact,
  bulkUpdateContactStatus,
  replyToContact, // Add this import
} from '../controllers/contactController.js'
import { protect, authorize } from '../middleware/authMiddleware.js'

const router = express.Router()

// Public route - Submit contact message
router.post('/', submitContact)

// Admin routes - using authorize(['admin'])
router.get('/', protect, authorize('admin'), getContacts)
router.get('/:id', protect, authorize('admin'), getContactById)
router.put('/:id', protect, authorize('admin'), updateContactStatus)
router.delete('/:id', protect, authorize('admin'), deleteContact)
router.post('/bulk-update', protect, authorize('admin'), bulkUpdateContactStatus)
router.post('/:id/reply', protect, authorize('admin'), replyToContact)
export default router