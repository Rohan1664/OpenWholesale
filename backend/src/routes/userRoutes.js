import express from 'express';
import {
  getUserProfile,
  updateUserProfile,
  lookupIfsc,
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  createUser,
  getAllUsers,
  getUserById,
  getCustomerSummary,
  getCustomerStatement,
  getDeliveryPartnerSummary,
  updateUser,
  deleteUser
} from '../controllers/userController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadAdminUserFiles } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.use(protect);

// User profile routes
router.get('/profile', getUserProfile);
router.put('/profile', updateUserProfile);
router.get('/ifsc/:ifsc', lookupIfsc);

// Address routes
router.get('/addresses', getAddresses);
router.post('/addresses', addAddress);
router.put('/addresses/:id', updateAddress);
router.delete('/addresses/:id', deleteAddress);
router.put('/addresses/:id/default', setDefaultAddress);

// Admin routes
const adminUserUpload = (req, res, next) => {
  if (!req.headers['content-type']?.includes('multipart/form-data')) return next();
  return uploadAdminUserFiles(req, res, (err) => {
    if (err) return next(err);
    if (req.files?.image?.[0]) req.file = req.files.image[0];
    next();
  });
};

router.post('/', authorize('admin', 'delivery'), adminUserUpload, createUser);
router.get('/', authorize('admin', 'delivery'), getAllUsers);
router.get('/:id/customer-summary', authorize('admin', 'delivery'), getCustomerSummary);
router.get('/:id/statement', authorize('admin', 'delivery'), getCustomerStatement);
router.get('/:id/delivery-summary', authorize('admin'), getDeliveryPartnerSummary);
router.get('/:id', authorize('admin', 'delivery'), getUserById);
router.put('/:id', authorize('admin', 'delivery'), adminUserUpload, updateUser);
router.delete('/:id', authorize('admin'), deleteUser);

export default router;
