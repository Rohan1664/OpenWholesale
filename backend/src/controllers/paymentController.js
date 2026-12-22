import asyncHandler from 'express-async-handler';
import Payment from '../models/Payment.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import Invoice from '../models/Invoice.js';
import Settings from '../models/Settings.js';
import { createInvoice } from '../services/invoiceService.js';
import { syncCustomerReceivable, calculateOpeningCreditRemaining } from '../services/receivableService.js';

const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const syncCustomerOutstanding = syncCustomerReceivable;


export const getPaymentSettings = asyncHandler(async (req, res) => {
  const settings = await Settings.findOne({ key: 'store' }).select(
    'upiId qrCode accountHolderName bankName accountNumber ifscCode branchName storeName'
  );
  res.json({
    success: true,
    data: settings || {
      upiId: '',
      qrCode: { url: '', public_id: '' },
      accountHolderName: '',
      bankName: '',
      accountNumber: '',
      ifscCode: '',
      branchName: '',
      storeName: ''
    }
  });
});

export const recordPayment = asyncHandler(async (req, res) => {
  const { orderId, customerId, amount, paymentMethod, transactionId, upiReference, notes } = req.body;
  const numericAmount = roundMoney(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) { res.status(400); throw new Error('Payment amount must be greater than zero'); }
  if (!['cash', 'upi', 'bank_transfer', 'cheque'].includes(paymentMethod)) { res.status(400); throw new Error('Invalid payment method'); }
  if (paymentMethod === 'upi' && !upiReference) { res.status(400); throw new Error('UPI reference is required'); }

  const order = await Order.findById(orderId).populate('customer');
  if (!order) { res.status(404); throw new Error('Order not found'); }
  if (order.orderType === 'refund') { res.status(400); throw new Error('Use the refund order payment action to pay a refund'); }
  if (req.user.role === 'delivery' && order.deliveryPartner?.toString() !== req.user.id) {
    res.status(403); throw new Error('You can only record payment for orders assigned to you');
  }
  if (customerId && String(order.customer?._id || order.customer) !== String(customerId)) { res.status(400); throw new Error('Selected order does not belong to the selected customer'); }
  if (['cancelled', 'refunded'].includes(order.orderStatus)) { res.status(400); throw new Error('Cannot collect payment for this order'); }
  if (order.remainingAmount <= 0 || order.paymentStatus === 'fully_paid') { res.status(400); throw new Error('Order is already fully paid'); }
  if (numericAmount > order.remainingAmount) { res.status(400); throw new Error(`Payment amount cannot exceed remaining balance of ₹${order.remainingAmount}`); }

  const nextPaidAmount = roundMoney(order.paidAmount + numericAmount);
  const nextRemainingAmount = roundMoney(order.totalAmount - nextPaidAmount);
  const nextPaymentStatus = nextRemainingAmount <= 0 ? 'fully_paid' : 'partially_paid';

  const updatedOrder = await Order.findOneAndUpdate(
    { _id: orderId, remainingAmount: { $gte: numericAmount }, paymentStatus: { $ne: 'fully_paid' } },
    {
      $set: {
        paidAmount: nextPaidAmount,
        remainingAmount: nextRemainingAmount,
        paymentStatus: nextPaymentStatus,
        ...(nextPaymentStatus === 'fully_paid' ? { paymentDueDate: null } : {})
      }
    },
    { new: true }
  );

  if (!updatedOrder) {
    res.status(409);
    throw new Error('Payment could not be recorded because the order balance changed. Please refresh and try again.');
  }

  let payment;
  try {
    payment = await Payment.create({
      order: orderId,
      customer: order.customer._id,
      paymentType: 'order',
      ledgerSide: 'credit',
      amount: numericAmount,
      paymentMethod,
      paymentStatus: 'completed',
      transactionId,
      upiReference,
      collectedBy: req.user.id,
      createdBy: req.user.id,
      collectionDate: new Date(),
      notes
    });
    payment.receiptNumber = `RP-${payment._id.toString().slice(-6).toUpperCase()}`;
    await payment.save();
    await payment.populate([
      { path: 'customer', select: 'name ownerName shopName email phone registeredLocation openingCredit creditLimit outstandingBalance' },
      { path: 'order', select: 'orderNumber totalAmount paidAmount remainingAmount paymentStatus orderStatus createdAt' },
      { path: 'collectedBy', select: 'name email phone role' },
      { path: 'createdBy', select: 'name email phone role' }
    ]);
  } catch (error) {
    await Order.findByIdAndUpdate(orderId, {
      $set: {
        paidAmount: order.paidAmount,
        remainingAmount: order.remainingAmount,
        paymentStatus: order.paymentStatus,
        paymentDueDate: order.paymentDueDate || null
      }
    });
    throw error;
  }

  order.paidAmount = updatedOrder.paidAmount;
  order.remainingAmount = updatedOrder.remainingAmount;
  order.paymentStatus = updatedOrder.paymentStatus;
  order.paymentDueDate = updatedOrder.paymentDueDate;

  if (order.orderStatus === 'delivered' && !order.invoiceGenerated) {
    const invoice = await createInvoice(order, order.customer, req.user.id);
    order.invoiceGenerated = true;
    order.invoice = invoice._id;
  } else if (order.invoiceGenerated && order.invoice) {
    await Invoice.findByIdAndUpdate(order.invoice, {
      paidAmount: order.paidAmount,
      remainingAmount: order.remainingAmount,
      paymentStatus: order.paymentStatus,
      dueDate: order.paymentDueDate
    });
  }

  await order.save();
  await syncCustomerOutstanding(order.customer._id);

  if (order.invoiceGenerated && order.invoice) {
    await Invoice.findByIdAndUpdate(order.invoice, {
      paidAmount: order.paidAmount,
      remainingAmount: order.remainingAmount,
      paymentStatus: order.paymentStatus,
      dueDate: order.paymentDueDate
    });
  }

  res.status(201).json({
    success: true,
    data: {
      payment,
      order: {
        totalAmount: order.totalAmount,
        paidAmount: order.paidAmount,
        remainingAmount: order.remainingAmount,
        paymentStatus: order.paymentStatus
      }
    }
  });
});

export const getCreditPaymentEligibility = asyncHandler(async (req, res) => {
  const customer = await User.findOne({ _id: req.params.customerId, role: 'customer', isActive: true })
    .select('name ownerName shopName openingCredit creditLimit outstandingBalance');
  if (!customer) { res.status(404); throw new Error('Active customer not found'); }

  const [unpaidOrders, openingCreditRemaining, currentCredit] = await Promise.all([
    Order.find({
      customer: customer._id,
      orderType: { $ne: 'refund' },
      orderStatus: { $nin: ['cancelled', 'refunded'] },
      remainingAmount: { $gt: 0 }
    }).select('orderNumber remainingAmount orderStatus paymentStatus').sort('-createdAt').limit(20).lean(),
    calculateOpeningCreditRemaining(customer._id),
    syncCustomerOutstanding(customer._id)
  ]);

  res.json({
    success: true,
    data: {
      customer,
      eligible: unpaidOrders.length === 0 && openingCreditRemaining > 0,
      unpaidOrders,
      unpaidOrderCount: unpaidOrders.length,
      openingCreditRemaining,
      currentCredit,
      creditLimit: Number(customer.creditLimit || 0),
      unlimitedCredit: Number(customer.creditLimit || 0) <= 0
    }
  });
});

export const recordCreditPayment = asyncHandler(async (req, res) => {
  const { customerId, amount, paymentMethod, transactionId, upiReference, notes } = req.body;
  const numericAmount = roundMoney(amount);
  if (!customerId) { res.status(400); throw new Error('Customer is required'); }
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) { res.status(400); throw new Error('Credit payment amount must be greater than zero'); }
  if (!['cash', 'upi', 'bank_transfer', 'cheque'].includes(paymentMethod)) { res.status(400); throw new Error('Invalid payment method'); }
  if (paymentMethod === 'upi' && !upiReference) { res.status(400); throw new Error('UPI reference is required'); }

  const customer = await User.findOne({ _id: customerId, role: 'customer', isActive: true });
  if (!customer) { res.status(404); throw new Error('Active customer not found'); }

  // Opening-credit payments are allowed only after every normal order is paid.
  // This keeps order collection and old/opening credit collection separate.
  const unpaidOrder = await Order.findOne({
    customer: customer._id,
    orderType: { $ne: 'refund' },
    orderStatus: { $nin: ['cancelled', 'refunded'] },
    remainingAmount: { $gt: 0 }
  }).select('orderNumber remainingAmount');
  if (unpaidOrder) {
    res.status(409);
    throw new Error(`All orders must be fully paid before paying credits. ${unpaidOrder.orderNumber} still has ₹${roundMoney(unpaidOrder.remainingAmount)} due.`);
  }

  const openingCreditRemaining = await calculateOpeningCreditRemaining(customer._id);
  if (openingCreditRemaining <= 0) { res.status(400); throw new Error('This customer has no opening credit remaining to pay'); }
  if (numericAmount > openingCreditRemaining) {
    res.status(400);
    throw new Error(`Credit payment cannot exceed remaining opening credit of ₹${openingCreditRemaining}`);
  }

  const payment = await Payment.create({
    order: null,
    customer: customer._id,
    paymentType: 'credit',
    ledgerSide: 'credit',
    amount: numericAmount,
    paymentMethod,
    paymentStatus: 'completed',
    transactionId,
    upiReference,
    collectedBy: req.user.id,
    createdBy: req.user.id,
    collectionDate: new Date(),
    notes: notes || 'Opening credit payment'
  });
  payment.receiptNumber = `CR-${payment._id.toString().slice(-6).toUpperCase()}`;
  await payment.save();
  const currentCredit = await syncCustomerOutstanding(customer._id);
  await payment.populate([
    { path: 'customer', select: 'name ownerName shopName email phone registeredLocation openingCredit creditLimit outstandingBalance' },
    { path: 'collectedBy', select: 'name email phone role' },
    { path: 'createdBy', select: 'name email phone role' }
  ]);

  res.status(201).json({
    success: true,
    data: {
      payment,
      credit: {
        openingCredit: Number(customer.openingCredit || 0),
        openingCreditRemaining: roundMoney(openingCreditRemaining - numericAmount),
        currentCredit
      }
    }
  });
});

export const getMyPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ customer: req.user.id }).populate('order', 'orderNumber totalAmount paidAmount remainingAmount paymentStatus orderStatus createdAt').sort('-createdAt');
  const orders = await Order.find({ customer: req.user.id, orderType: { $ne: 'refund' } })
    .select('orderNumber totalAmount paidAmount remainingAmount paymentStatus paymentDueDate createdAt')
    .sort('-createdAt');
  res.json({ success: true, data: { payments, orders } });
});

export const getAllPayments = asyncHandler(async (req, res) => {
  const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 20, 1), 100);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const filters = {};
  const andConditions = [];

  // Partner payment history is limited to orders assigned to the logged-in partner.
  if (req.user.role === 'delivery') {
    const partnerOrderIds = await Order.find({ deliveryPartner: req.user.id }).distinct('_id');
    if (req.query.orderId) {
      const allowed = partnerOrderIds.some((id) => id.toString() === String(req.query.orderId));
      if (!allowed) { res.status(403); throw new Error('You can only view payments for orders assigned to you'); }
      filters.order = req.query.orderId;
    } else {
      andConditions.push({
        $or: [
          { order: { $in: partnerOrderIds } },
          { paymentType: 'credit', createdBy: req.user.id }
        ]
      });
    }
  }

  if (req.query.status) filters.paymentStatus = req.query.status;
  if (req.query.method) filters.paymentMethod = req.query.method;
  if (req.query.type === 'order') {
    andConditions.push({ $or: [
      { paymentType: 'order' },
      { paymentType: { $exists: false }, amount: { $gte: 0 } }
    ] });
  } else if (req.query.type === 'refund') {
    andConditions.push({ $or: [
      { paymentType: 'refund' },
      { paymentType: { $exists: false }, amount: { $lt: 0 } }
    ] });
  } else if (req.query.type === 'credit') filters.paymentType = 'credit';
  if (req.query.customerId) filters.customer = req.query.customerId;
  if (req.query.orderId && req.user.role !== 'delivery') filters.order = req.query.orderId;
  if (req.query.deliveryPartnerId && req.user.role === 'admin') {
    const partnerOrderIds = await Order.find({ deliveryPartner: req.query.deliveryPartnerId }).distinct('_id');
    if (req.query.orderId) filters.order = req.query.orderId;
    else andConditions.push({
      $or: [
        { order: { $in: partnerOrderIds } },
        { order: null, paymentType: 'credit', createdBy: req.query.deliveryPartnerId }
      ]
    });
  }

  if (req.query.dateFrom || req.query.dateTo) {
    filters.collectionDate = {};
    if (req.query.dateFrom) filters.collectionDate.$gte = new Date(req.query.dateFrom);
    if (req.query.dateTo) {
      const end = new Date(req.query.dateTo);
      end.setHours(23, 59, 59, 999);
      filters.collectionDate.$lte = end;
    }
  }

  const q = String(req.query.search || '').trim();
  if (q) {
    const ids = await User.find({
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { ownerName: { $regex: q, $options: 'i' } },
        { shopName: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } }
      ]
    }).distinct('_id');
    const orders = await Order.find({ orderNumber: { $regex: q, $options: 'i' } }).distinct('_id');
    andConditions.push({ $or: [
      { customer: { $in: ids } },
      { order: { $in: orders } },
      { transactionId: { $regex: q, $options: 'i' } },
      { upiReference: { $regex: q, $options: 'i' } }
    ] });
  }

  if (andConditions.length) filters.$and = andConditions;

  const allowed = new Set(['createdAt', 'collectionDate', 'amount', 'paymentMethod', 'paymentStatus']);
  const sortField = allowed.has(req.query.sortBy) ? req.query.sortBy : 'collectionDate';
  const direction = String(req.query.sortOrder || 'desc').toLowerCase() === 'asc' ? 1 : -1;
  const count = await Payment.countDocuments(filters);
  const payments = await Payment.find(filters)
    .populate('customer', 'name ownerName shopName email phone openingCredit creditLimit outstandingBalance')
    .populate('order', 'orderNumber totalAmount paidAmount remainingAmount paymentStatus orderStatus createdAt')
    .populate('collectedBy', 'name email phone role')
    .populate('createdBy', 'name email phone role')
    .sort({ [sortField]: direction })
    .limit(pageSize)
    .skip(pageSize * (page - 1));

  res.json({
    success: true,
    data: { payments, page, pageSize, pages: Math.max(1, Math.ceil(count / pageSize)), total: count }
  });
});

export const getPaymentById = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id)
    .populate('customer', 'name ownerName shopName email phone registeredLocation openingCredit creditLimit outstandingBalance')
    .populate('order', 'orderNumber totalAmount paidAmount remainingAmount paymentStatus orderStatus createdAt invoice deliveryPartner')
    .populate('collectedBy', 'name email phone role')
    .populate('createdBy', 'name email phone role');
  if (!payment) { res.status(404); throw new Error('Payment not found'); }

  if (req.user.role === 'customer' && payment.customer?._id?.toString() !== req.user.id) {
    res.status(403); throw new Error('Not authorized to view this payment');
  }
  if (req.user.role === 'delivery' && payment.order?.deliveryPartner?.toString() !== req.user.id) {
    const ownsStandaloneCredit = payment.paymentType === 'credit'
      && [payment.createdBy?._id || payment.createdBy, payment.collectedBy?._id || payment.collectedBy].some((id) => id?.toString() === req.user.id);
    if (!ownsStandaloneCredit) {
      res.status(403); throw new Error('You can only view payments collected by you or for orders assigned to you');
    }
  }
  res.json({ success: true, data: payment });
});

export const getPaymentStats = asyncHandler(async (req, res) => {
  let paymentMatch = {};
  let orderMatch = {};

  if (req.user.role === 'delivery') {
    const partnerOrderIds = await Order.find({ deliveryPartner: req.user.id }).distinct('_id');
    paymentMatch = { $or: [{ order: { $in: partnerOrderIds } }, { paymentType: 'credit', createdBy: req.user.id }] };
    orderMatch = { deliveryPartner: req.user.id };
  }

  const totalPayments = await Payment.aggregate([
    { $match: paymentMatch },
    { $group: { _id: null, totalAmount: { $sum: '$amount' }, totalTransactions: { $sum: 1 } } }
  ]);
  const paymentsByMethod = await Payment.aggregate([
    { $match: paymentMatch },
    { $group: { _id: '$paymentMethod', totalAmount: { $sum: '$amount' }, count: { $sum: 1 } } }
  ]);
  const paymentsByStatus = await Payment.aggregate([
    { $match: paymentMatch },
    { $group: { _id: '$paymentStatus', totalAmount: { $sum: '$amount' }, count: { $sum: 1 } } }
  ]);
  const overduePayments = await Order.countDocuments({
    ...orderMatch,
    paymentDueDate: { $lt: new Date() },
    paymentStatus: { $in: ['pending', 'partially_paid'] }
  });

  res.json({
    success: true,
    data: {
      totalPayments: totalPayments[0] || { totalAmount: 0, totalTransactions: 0 },
      paymentsByMethod,
      paymentsByStatus,
      overduePayments
    }
  });
});
