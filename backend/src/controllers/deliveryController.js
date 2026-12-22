import asyncHandler from 'express-async-handler';
import Order from '../models/Order.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Payment from '../models/Payment.js';
import { createInvoice } from '../services/invoiceService.js';
import { generateOrderNumber } from '../utils/generateOrderNumber.js';

// @desc    Get assigned orders
// @route   GET /api/delivery/orders
// @access  Delivery
export const getAssignedOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({
    deliveryPartner: req.user.id,
    orderStatus: 'assigned'
  })
    .populate('customer', 'name phone email')
    .sort('-createdAt');

  res.json({
    success: true,
    data: orders
  });
});

// @desc    Get deliveries currently in progress for the logged-in partner
// @route   GET /api/delivery/orders/pending
// @access  Delivery
export const getPendingOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({
    deliveryPartner: req.user.id,
    orderStatus: { $in: ['picked_up', 'out_for_delivery'] }
  })
    .populate('customer', 'name ownerName shopName phone email')
    .populate('createdBy', 'name email phone role')
    .sort('-createdAt');

  res.json({
    success: true,
    data: orders
  });
});

// @desc    Get completed orders
// @route   GET /api/delivery/orders/completed
// @access  Delivery
export const getCompletedOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({
    deliveryPartner: req.user.id,
    orderStatus: 'delivered'
  })
    .populate('customer', 'name phone')
    .sort('-deliveredAt');

  res.json({
    success: true,
    data: orders
  });
});

// @desc    Get today's collection
// @route   GET /api/delivery/collections/today
// @access  Delivery
export const getTodayCollection = asyncHandler(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const partnerOrderIds = await Order.find({ deliveryPartner: req.user.id, orderType: { $ne: 'refund' } }).distinct('_id');
  const payments = await Payment.find({
    $or: [
      { order: { $in: partnerOrderIds } },
      { order: null, paymentType: 'credit', createdBy: req.user.id }
    ],
    collectionDate: { $gte: today, $lt: tomorrow }
  })
    .populate('order', 'orderNumber totalAmount')
    .populate('createdBy', 'name email phone role');

  const totalCollection = payments.reduce((sum, p) => sum + p.amount, 0);
  const cashCollection = payments
    .filter(p => p.paymentMethod === 'cash')
    .reduce((sum, p) => sum + p.amount, 0);
  const upiCollection = payments
    .filter(p => p.paymentMethod === 'upi')
    .reduce((sum, p) => sum + p.amount, 0);

  res.json({
    success: true,
    data: {
      totalCollection,
      cashCollection,
      upiCollection,
      totalTransactions: payments.length,
      payments
    }
  });
});

// @desc    Accept order
// @route   PUT /api/delivery/orders/:id/accept
// @access  Delivery
export const acceptOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  if (order.deliveryPartner.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Not authorized to accept this order');
  }

  if (order.orderStatus !== 'assigned') {
    res.status(400);
    throw new Error('Order cannot be accepted');
  }

  order.orderStatus = 'picked_up';
  order.statusHistory.push({
    status: 'picked_up',
    timestamp: new Date(),
    updatedBy: req.user.id,
    note: 'Order accepted and picked up by delivery partner'
  });

  await order.save();

  res.json({
    success: true,
    data: order
  });
});

// @desc    Reject order
// @route   PUT /api/delivery/orders/:id/reject
// @access  Delivery
export const rejectOrder = asyncHandler(async (req, res) => {
  const { reason } = req.body;

  const order = await Order.findById(req.params.id);

  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  if (order.deliveryPartner.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Not authorized to reject this order');
  }

  order.deliveryPartner = null;
  order.orderStatus = 'confirmed';
  order.statusHistory.push({
    status: 'confirmed',
    timestamp: new Date(),
    updatedBy: req.user.id,
    note: `Order rejected by delivery partner: ${reason || 'No reason provided'}`
  });

  await order.save();

  res.json({
    success: true,
    message: 'Order rejected successfully'
  });
});

// @desc    Start delivery
// @route   PUT /api/delivery/orders/:id/start
// @access  Delivery
export const startDelivery = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  if (order.deliveryPartner.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Not authorized');
  }

  if (!['picked_up'].includes(order.orderStatus)) {
    res.status(400);
    throw new Error('Order cannot be started for delivery');
  }

  order.orderStatus = 'out_for_delivery';
  order.statusHistory.push({
    status: 'out_for_delivery',
    timestamp: new Date(),
    updatedBy: req.user.id,
    note: 'Order is out for delivery'
  });

  await order.save();

  res.json({
    success: true,
    data: order
  });
});

// @desc    Complete delivery
// @route   PUT /api/delivery/orders/:id/complete
// @access  Delivery
export const completeDelivery = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  if (order.deliveryPartner.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Not authorized');
  }

  if (order.orderStatus !== 'out_for_delivery') {
    res.status(400);
    throw new Error('Order cannot be completed');
  }

  order.orderStatus = 'delivered';
  order.deliveredAt = new Date();
  order.deliveryDate = new Date();
  
  // Set payment due date if not fully paid
  if (order.paymentStatus !== 'fully_paid') {
    order.paymentDueDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);
  }

  order.statusHistory.push({
    status: 'delivered',
    timestamp: new Date(),
    updatedBy: req.user.id,
    note: 'Order delivered successfully'
  });

  await order.save();

  // Generate one invoice at delivery; payment updates keep it in sync.
  if (!order.invoiceGenerated) {
    const customer = await User.findById(order.customer);
    const invoice = await createInvoice(order, customer, req.user.id);
    order.invoiceGenerated = true;
    order.invoice = invoice._id;
    await order.save();
  }

  res.json({
    success: true,
    data: order
  });
});

// @desc    Create walk-in order
// @route   POST /api/delivery/walk-in-order
// @access  Delivery
export const createWalkInOrder = asyncHandler(async (req, res) => {
  const { customerId, customerData, items, shippingAddress, paymentMethod } = req.body;

  let customer;

  // Use existing customer or create new one
  if (customerId) {
    customer = await User.findById(customerId);
    if (!customer) {
      res.status(404);
      throw new Error('Customer not found');
    }
  } else if (customerData) {
    // Check if customer exists with same phone
    customer = await User.findOne({ phone: customerData.phone });
    
    if (!customer) {
      // Create new customer
      customer = await User.create({
        ...customerData,
        role: 'customer',
        password: `Tmp-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`
      });
    }
  } else {
    res.status(400);
    throw new Error('Customer information required');
  }

  // Process items
  const orderItems = [];
  let subtotal = 0;

  for (const item of items) {
    const product = await Product.findById(item.product);

    if (!product) {
      res.status(404);
      throw new Error(`Product not found: ${item.product}`);
    }

    if (product.stock < item.quantity) {
      res.status(400);
      throw new Error(`Insufficient stock for ${product.name}`);
    }

    const totalPrice = product.price * item.quantity;
    subtotal += totalPrice;

    orderItems.push({
      product: product._id,
      name: product.name,
      brand: product.brand,
      image: product.thumbnail?.url || null,
      price: product.price,
      originalPrice: product.originalPrice,
      quantity: item.quantity,
      unit: product.unit,
      discount: product.discount,
      totalPrice
    });

    // Reduce stock
    product.stock -= item.quantity;
    await product.save();
  }

  // Calculate totals
  const tax = 0;
  const deliveryCharge = 0; // No delivery charge for walk-in orders
  const totalAmount = subtotal;

  const order = await Order.create({
    orderNumber: await generateOrderNumber(),
    customer: customer._id,
    createdBy: req.user.id,
    items: orderItems,
    shippingAddress: shippingAddress || {
      fullName: customer.name,
      phone: customer.phone,
      addressLine1: 'Walk-in Customer',
      city: 'Walk-in',
      state: 'Walk-in',
      pincode: '000000'
    },
    subtotal,
    discount: 0,
    tax,
    deliveryCharge,
    totalAmount,
    paymentMethod: paymentMethod || 'cash',
    paymentStatus: 'pending',
    paidAmount: 0,
    remainingAmount: totalAmount,
    deliveryPartner: req.user.id,
    orderStatus: 'delivered',
    deliveredAt: new Date(),
    deliveryDate: new Date(),
    statusHistory: [{
      status: 'placed',
      timestamp: new Date(),
      updatedBy: req.user.id,
      note: 'Walk-in order created by delivery partner'
    }, {
      status: 'delivered',
      timestamp: new Date(),
      updatedBy: req.user.id,
      note: 'Walk-in order completed'
    }]
  });

  // Set payment due date
  order.paymentDueDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);
  await order.save();

  res.status(201).json({
    success: true,
    data: order
  });
});

// @desc    Get delivery partner profile
// @route   GET /api/delivery/profile
// @access  Delivery
export const getDeliveryProfile = asyncHandler(async (req, res) => {
  const profile = await User.findById(req.user.id)
    .select('-password');

  const stats = {
    totalDeliveries: await Order.countDocuments({ 
      deliveryPartner: req.user.id,
      orderType: { $ne: 'refund' },
      orderStatus: 'delivered' 
    }),
    pendingDeliveries: await Order.countDocuments({ 
      deliveryPartner: req.user.id,
      orderType: { $ne: 'refund' },
      orderStatus: { $in: ['assigned', 'picked_up', 'out_for_delivery'] } 
    }),
    totalCollections: await Payment.aggregate([
      { $match: { collectedBy: req.user._id, paymentType: { $ne: 'refund' }, ledgerSide: { $ne: 'debit' } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ])
  };

  res.json({
    success: true,
    data: {
      profile,
      stats: {
        totalDeliveries: stats.totalDeliveries,
        pendingDeliveries: stats.pendingDeliveries,
        totalCollections: stats.totalCollections[0]?.total || 0
      }
    }
  });
});

// @desc    Update delivery partner location
// @route   PUT /api/delivery/location
// @access  Delivery
export const updateLocation = asyncHandler(async (req, res) => {
  const { latitude, longitude, address } = req.body;

  // TODO: Store location in database or cache
  // For now, just acknowledge
  res.json({
    success: true,
    message: 'Location updated',
    data: { latitude, longitude, address, updatedAt: new Date() }
  });
});