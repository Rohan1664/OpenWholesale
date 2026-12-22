import asyncHandler from 'express-async-handler';
import Feedback from '../models/Feedback.js';
import Order from '../models/Order.js';

export const submitOrderFeedback = asyncHandler(async (req, res) => {
  const { orderId, rating, feedback = '', suggestion = '' } = req.body;
  const order = await Order.findById(orderId);
  if (!order) { res.status(404); throw new Error('Order not found'); }
  if (String(order.customer) !== req.user.id) { res.status(403); throw new Error('Not authorized for this order'); }
  if (order.orderStatus !== 'delivered') { res.status(400); throw new Error('Feedback can be submitted after delivery'); }
  const numericRating = Number(rating);
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    res.status(400); throw new Error('Rating must be between 1 and 5');
  }
  const item = await Feedback.findOneAndUpdate(
    { order: order._id, customer: req.user.id },
    { $set: { rating: numericRating, feedback: String(feedback || '').trim(), suggestion: String(suggestion || '').trim(), status: 'new' } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.status(201).json({ success: true, data: item });
});

export const getMyOrderFeedback = asyncHandler(async (req, res) => {
  const items = await Feedback.find({ customer: req.user.id }).sort('-createdAt');
  res.json({ success: true, data: items });
});

export const getAllFeedback = asyncHandler(async (req, res) => {
  const items = await Feedback.find()
    .populate('customer', 'name ownerName shopName email phone')
    .populate('order', 'orderNumber totalAmount deliveredAt createdAt')
    .sort('-createdAt');
  res.json({ success: true, data: items });
});

export const updateFeedbackStatus = asyncHandler(async (req, res) => {
  const status = req.body.status;
  if (!['new', 'reviewed'].includes(status)) { res.status(400); throw new Error('Invalid status'); }
  const item = await Feedback.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true });
  if (!item) { res.status(404); throw new Error('Feedback not found'); }
  res.json({ success: true, data: item });
});
