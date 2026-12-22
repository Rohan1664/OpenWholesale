import asyncHandler from 'express-async-handler';
import Review from '../models/Review.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import cloudinary from '../config/cloudinary.js';
import { uploadImageToCloudinary } from '../services/imageUploadService.js';

// @desc    Get product reviews
// @route   GET /api/reviews/product/:productId
// @access  Public
export const getProductReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({
    product: req.params.productId,
    isActive: true
  })
    .populate('user', 'name avatar')
    .sort('-createdAt');

  res.json({
    success: true,
    data: reviews
  });
});

// @desc    Create review
// @route   POST /api/reviews
// @access  Customer
export const createReview = asyncHandler(async (req, res) => {
  const { productId, orderId, rating, title, comment } = req.body;

  // Check if order exists and is delivered
  const order = await Order.findById(orderId);

  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  if (order.customer.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Not authorized to review this order');
  }

  if (order.orderStatus !== 'delivered') {
    res.status(400);
    throw new Error('Can only review delivered orders');
  }

  // Check if product is in order
  const productInOrder = order.items.some(
    item => item.product.toString() === productId
  );

  if (!productInOrder) {
    res.status(400);
    throw new Error('Product not found in order');
  }

  // Check if review already exists
  const existingReview = await Review.findOne({
    product: productId,
    user: req.user.id,
    order: orderId
  });

  if (existingReview) {
    res.status(400);
    throw new Error('Review already exists for this product');
  }

  const reviewData = {
    product: productId,
    user: req.user.id,
    order: orderId,
    rating,
    title,
    comment
  };

  // Upload images if provided
  if (req.files && req.files.length > 0) {
    const images = [];
    for (const file of req.files) {
      const result = await uploadImageToCloudinary(file.buffer, 'OpenWholesale/reviews');
      images.push({
        url: result.url,
        public_id: result.public_id
      });
    }
    reviewData.images = images;
  }

  const review = await Review.create(reviewData);

  // Update product rating
  const product = await Product.findById(productId);
  const allReviews = await Review.find({ product: productId, isActive: true });
  
  product.numReviews = allReviews.length;
  product.rating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;
  await product.save();

  res.status(201).json({
    success: true,
    data: review
  });
});

// @desc    Update review
// @route   PUT /api/reviews/:id
// @access  Customer
export const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    res.status(404);
    throw new Error('Review not found');
  }

  if (review.user.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Not authorized to update this review');
  }

  review.rating = req.body.rating || review.rating;
  review.title = req.body.title || review.title;
  review.comment = req.body.comment || review.comment;

  await review.save();

  // Update product rating
  const product = await Product.findById(review.product);
  const allReviews = await Review.find({ product: review.product, isActive: true });
  
  product.numReviews = allReviews.length;
  product.rating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;
  await product.save();

  res.json({
    success: true,
    data: review
  });
});

// @desc    Delete review
// @route   DELETE /api/reviews/:id
// @access  Customer/Admin
export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    res.status(404);
    throw new Error('Review not found');
  }

  if (review.user.toString() !== req.user.id && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized to delete this review');
  }

  // Delete images from Cloudinary
  if (review.images && review.images.length > 0) {
    for (const image of review.images) {
      await cloudinary.uploader.destroy(image.public_id);
    }
  }

  await review.deleteOne();

  // Update product rating
  const product = await Product.findById(review.product);
  const allReviews = await Review.find({ product: review.product, isActive: true });
  
  product.numReviews = allReviews.length;
  product.rating = allReviews.length > 0 
    ? allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length 
    : 5;
  await product.save();

  res.json({
    success: true,
    message: 'Review deleted successfully'
  });
});