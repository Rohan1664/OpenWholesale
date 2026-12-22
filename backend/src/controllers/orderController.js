import asyncHandler from 'express-async-handler';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Cart from '../models/Cart.js';
import Coupon from '../models/Coupon.js';
import Invoice from '../models/Invoice.js';
import Settings from '../models/Settings.js';
import Payment from '../models/Payment.js';
import { generateOrderNumber, generateRefundOrderNumber } from '../utils/generateOrderNumber.js';
import { syncCustomerReceivable, calculateCustomerReceivable } from '../services/receivableService.js';
import { uploadDocumentToCloudinary, destroyStoredDocument } from '../services/documentUploadService.js';
import { generateQuotationPdfBuffer } from '../utils/simplePdf.js';

const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
const addCalendarDays = (base, days) => {
  const date = new Date(base);
  date.setDate(date.getDate() + Math.max(0, Number(days) || 0));
  return date;
};
const getDefaultExpectedShipmentDate = async (type = 'sale') => {
  const settings = await Settings.findOneAndUpdate(
    { key: 'store' },
    { $setOnInsert: { key: 'store' } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).select('orderExpectedShipmentDays refundExpectedShipmentDays');
  const days = type === 'refund' ? settings.refundExpectedShipmentDays : settings.orderExpectedShipmentDays;
  return addCalendarDays(new Date(), days);
};
const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const UPI_RE = /^[A-Z0-9._-]{2,}@[A-Z0-9.-]{2,}$/i;

const normalizeRefundPreference = (raw = {}, existing = {}) => {
  const preferredMethod = String(raw.preferredMethod || raw.paymentMethod || existing.preferredMethod || 'cash').trim().toLowerCase();
  if (!['cash', 'upi', 'bank_transfer'].includes(preferredMethod)) throw new Error('Invalid refund payment method');
  return {
    preferredMethod,
    upiId: String(raw.upiId ?? existing.upiId ?? '').trim(),
    accountHolderName: String(raw.accountHolderName ?? existing.accountHolderName ?? '').trim(),
    bankName: String(raw.bankName ?? existing.bankName ?? '').trim(),
    accountNumber: String(raw.accountNumber ?? existing.accountNumber ?? '').replace(/\s+/g, '').trim(),
    ifscCode: String(raw.ifscCode ?? existing.ifscCode ?? '').replace(/\s+/g, '').trim().toUpperCase(),
    branchName: String(raw.branchName ?? existing.branchName ?? '').trim()
  };
};

const validateRefundPreference = (preference) => {
  if (preference.preferredMethod === 'upi') {
    if (!preference.upiId || !UPI_RE.test(preference.upiId)) throw new Error('A valid UPI ID is required for UPI refunds');
  }
  if (preference.preferredMethod === 'bank_transfer') {
    if (!preference.accountHolderName || !preference.accountNumber || !preference.ifscCode || !preference.bankName || !preference.branchName) {
      throw new Error('Account holder, account number, verified IFSC, bank and branch are required for bank transfer refunds');
    }
    if (!IFSC_RE.test(preference.ifscCode)) throw new Error('Please provide a valid IFSC code');
  }
  return preference;
};

const calculateCouponDiscount = (coupon, subtotal) => {
  let discount = 0;
  if (coupon.discountType === 'percentage') {
    discount = subtotal * (coupon.discountValue / 100);
    if (coupon.maxDiscountAmount != null) {
      discount = Math.min(discount, coupon.maxDiscountAmount);
    }
  } else {
    discount = coupon.discountValue;
  }
  return Math.max(0, Math.min(roundMoney(discount), roundMoney(subtotal)));
};

const syncCustomerOutstanding = syncCustomerReceivable;

const wantsHindi = (req) => String(req.query.lang || req.headers['accept-language'] || '').toLowerCase().startsWith('hi');
const localizeOrder = (order, req) => {
  if (!wantsHindi(req)) return order?.toObject ? order.toObject() : order;
  const value = order?.toObject ? order.toObject() : { ...order };
  value.items = (value.items || []).map((item) => {
    const product = item.product && typeof item.product === 'object' ? item.product : null;
    const translatedName = item.nameHi || product?.nameHi;
    return { ...item, name: translatedName || item.name };
  });
  return value;
};

const reserveStock = async (items) => {
  const reserved = [];
  try {
    for (const item of items) {
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1) {
        throw new Error('Quantity must be a positive integer');
      }
      const product = await Product.findOneAndUpdate(
        { _id: item.product, isActive: true, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { new: true }
      );
      if (!product) {
        const existing = await Product.findById(item.product).select('name stock isActive');
        if (!existing) throw new Error(`Product not found: ${item.product}`);
        if (!existing.isActive) throw new Error(`Product ${existing.name} is inactive`);
        throw new Error(`Insufficient stock for ${existing.name}`);
      }
      reserved.push({ productId: product._id, quantity });
    }
    return reserved;
  } catch (error) {
    for (const item of reserved) {
      await Product.findByIdAndUpdate(item.productId, { $inc: { stock: item.quantity } });
    }
    throw error;
  }
};

const releaseStock = async (items) => {
  for (const item of items) {
    await Product.findByIdAndUpdate(item.productId || item.product, { $inc: { stock: item.quantity } });
  }
};

const validateShippingAddress = (shippingAddress) => {
  const required = ['fullName', 'phone', 'addressLine1', 'city', 'state', 'pincode'];
  if (!shippingAddress || required.some((key) => !String(shippingAddress[key] || '').trim())) {
    throw new Error('A complete delivery address is required');
  }
  const latitude = shippingAddress.latitude === '' || shippingAddress.latitude == null ? undefined : Number(shippingAddress.latitude);
  const longitude = shippingAddress.longitude === '' || shippingAddress.longitude == null ? undefined : Number(shippingAddress.longitude);
  if (latitude !== undefined && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) throw new Error('Latitude must be between -90 and 90');
  if (longitude !== undefined && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)) throw new Error('Longitude must be between -180 and 180');
  return {
    fullName: shippingAddress.fullName.trim(),
    phone: shippingAddress.phone.trim(),
    addressLine1: shippingAddress.addressLine1.trim(),
    addressLine2: shippingAddress.addressLine2?.trim() || '',
    city: shippingAddress.city.trim(),
    state: shippingAddress.state.trim(),
    pincode: shippingAddress.pincode.trim(),
    landmark: shippingAddress.landmark?.trim() || '',
    latitude,
    longitude
  };
};

// @desc    Create new order
// @route   POST /api/orders
// @access  Customer
export const createOrder = asyncHandler(async (req, res) => {
  const { items, shippingAddress, couponCode } = req.body;
  const customerId = req.user.id;
  const customer = await User.findById(customerId).select('isUrban creditLimit registeredLocation');
  if (!customer) { res.status(404); throw new Error('Customer not found'); }


  if (!Array.isArray(items) || items.length === 0) {
    res.status(400);
    throw new Error('No order items');
  }

  const address = validateShippingAddress(shippingAddress);
  if (address.latitude == null && customer.registeredLocation?.latitude != null) address.latitude = customer.registeredLocation.latitude;
  if (address.longitude == null && customer.registeredLocation?.longitude != null) address.longitude = customer.registeredLocation.longitude;
  const normalizedItems = [];
  const uniqueProducts = new Map();

  for (const item of items) {
    const key = String(item.product);
    uniqueProducts.set(key, (uniqueProducts.get(key) || 0) + Number(item.quantity));
  }

  const requestedItems = [...uniqueProducts.entries()].map(([product, quantity]) => ({ product, quantity }));
  const reserved = await reserveStock(requestedItems);

  try {
    let subtotal = 0;
    for (const item of requestedItems) {
      const product = await Product.findById(item.product);
      if (!product) throw new Error(`Product not found: ${item.product}`);
      const effectivePrice = roundMoney(customer.isUrban ? (product.urbanPrice ?? product.price) : (product.ruralPrice ?? product.price));
      const totalPrice = roundMoney(effectivePrice * item.quantity);
      subtotal += totalPrice;
      normalizedItems.push({
        product: product._id,
        name: product.name,
        nameHi: product.nameHi || '',
        productId: product.productId || '',
        sku: product.sku,
        brand: product.brand,
        image: product.thumbnail?.url || null,
        price: effectivePrice,
        originalPrice: product.originalPrice,
        quantity: item.quantity,
        unit: product.unit,
        discount: product.discount,
        totalPrice
      });
    }
    subtotal = roundMoney(subtotal);

    let discount = 0;
    let appliedCoupon = null;
    if (couponCode?.trim()) {
      const code = couponCode.trim().toUpperCase();
      appliedCoupon = await Coupon.findOne({
        code,
        isActive: true,
        startDate: { $lte: new Date() },
        endDate: { $gte: new Date() }
      });
      if (!appliedCoupon) throw new Error('Invalid or expired coupon code');
      if (subtotal < appliedCoupon.minOrderAmount) {
        throw new Error(`Minimum order amount of ₹${appliedCoupon.minOrderAmount} required`);
      }
      if (appliedCoupon.usageLimit != null && appliedCoupon.usageCount >= appliedCoupon.usageLimit) {
        throw new Error('Coupon usage limit reached');
      }
      const priorUses = appliedCoupon.usedBy?.filter((id) => id.toString() === customerId).length || 0;
      if (appliedCoupon.userUsageLimit != null && priorUses >= appliedCoupon.userUsageLimit) {
        throw new Error('You have already used this coupon the maximum number of times');
      }
      discount = calculateCouponDiscount(appliedCoupon, subtotal);
    }

    const tax = 0;
    const deliveryCharge = subtotal - discount > 500 ? 0 : 50;
    const totalAmount = roundMoney(subtotal - discount + deliveryCharge);

    const currentCredit = await calculateCustomerReceivable(customerId);
    const creditLimit = Number(customer.creditLimit || 0);
    if (creditLimit > 0 && currentCredit >= creditLimit) {
      res.status(400);
      throw new Error(`Credit limit reached. Current credits ₹${currentCredit}, credit limit ₹${creditLimit}. Clear pending credit before placing another order.`);
    }

    const defaultExpectedShipmentDate = await getDefaultExpectedShipmentDate('sale');
    const order = await Order.create({
      orderNumber: await generateOrderNumber(),
      customer: customerId,
      createdBy: customerId,
      items: normalizedItems,
      shippingAddress: address,
      subtotal,
      discount,
      couponCode: appliedCoupon?.code,
      tax,
      deliveryCharge,
      totalAmount,
      paymentMethod: 'manual',
      paymentStatus: 'pending',
      paidAmount: 0,
      remainingAmount: totalAmount,
      expectedShipmentDate: defaultExpectedShipmentDate,
      statusHistory: [{ status: 'placed', timestamp: new Date(), updatedBy: customerId }]
    });

    if (appliedCoupon) {
      const updatedCoupon = await Coupon.findOneAndUpdate(
        {
          _id: appliedCoupon._id,
          isActive: true,
          ...(appliedCoupon.usageLimit != null ? { usageCount: { $lt: appliedCoupon.usageLimit } } : {}),
          ...(appliedCoupon.userUsageLimit != null ? { usedBy: { $not: { $elemMatch: { $eq: customerId } } } } : {})
        },
        { $inc: { usageCount: 1 }, $addToSet: { usedBy: customerId } },
        { new: true }
      );
      if (!updatedCoupon) {
        await Order.deleteOne({ _id: order._id });
        throw new Error('Coupon could not be applied. Please retry.');
      }
    }

    await Cart.findOneAndUpdate(
      { user: customerId },
      { items: [], totalPrice: 0, totalItems: 0 }
    );

    await User.findByIdAndUpdate(customerId, {
      $inc: { totalOrders: 1, totalSpent: totalAmount },
      $set: { outstandingBalance: currentCredit }
    });

    res.status(201).json({ success: true, data: order });
  } catch (error) {
    await releaseStock(reserved);
    throw error;
  }
});

// @desc    Admin creates an order for a selected customer
// @route   POST /api/orders/admin
// @access  Admin
export const adminCreateOrder = asyncHandler(async (req, res) => {
  const { customerId, items, shippingAddress, couponCode, expectedShipmentDate } = req.body;
  if (!customerId) { res.status(400); throw new Error('Customer is required'); }
  const parsedExpectedShipmentDate = expectedShipmentDate ? new Date(expectedShipmentDate) : await getDefaultExpectedShipmentDate('sale');
  if (parsedExpectedShipmentDate && Number.isNaN(parsedExpectedShipmentDate.getTime())) {
    res.status(400); throw new Error('Invalid expected shipment date');
  }
  const customer = await User.findOne({ _id: customerId, role: 'customer', isActive: true });
  if (!customer) { res.status(404); throw new Error('Active customer not found'); }
  if (!Array.isArray(items) || items.length === 0) { res.status(400); throw new Error('Add at least one product'); }
  const uniqueProducts = new Map();
  for (const item of items) {
    const key = String(item.product || '');
    const quantity = Number(item.quantity);
    if (!key || !Number.isInteger(quantity) || quantity < 1) { res.status(400); throw new Error('Each product must have a positive quantity'); }
    uniqueProducts.set(key, (uniqueProducts.get(key) || 0) + quantity);
  }
  const requestedItems = [...uniqueProducts.entries()].map(([product, quantity]) => ({ product, quantity }));
  const reserved = await reserveStock(requestedItems);

  try {
    let subtotal = 0;
    const normalizedItems = [];
    for (const item of requestedItems) {
      const product = await Product.findById(item.product);
      if (!product) throw new Error(`Product not found: ${item.product}`);
      const effectivePrice = roundMoney(customer.isUrban ? (product.urbanPrice ?? product.price) : (product.ruralPrice ?? product.price));
      const totalPrice = roundMoney(effectivePrice * item.quantity);
      subtotal = roundMoney(subtotal + totalPrice);
      normalizedItems.push({
        product: product._id,
        name: product.name,
        nameHi: product.nameHi || '',
        productId: product.productId || '',
        sku: product.sku,
        brand: product.brand,
        image: product.thumbnail?.url || product.images?.find((image) => image.isMain)?.url || product.images?.[0]?.url || null,
        price: effectivePrice,
        originalPrice: product.originalPrice,
        quantity: item.quantity,
        unit: product.unit,
        discount: product.discount,
        totalPrice
      });
    }

    let discount = 0;
    let appliedCoupon = null;
    if (couponCode?.trim()) {
      const code = couponCode.trim().toUpperCase();
      appliedCoupon = await Coupon.findOne({
        code,
        isActive: true,
        startDate: { $lte: new Date() },
        endDate: { $gte: new Date() }
      });
      if (!appliedCoupon) throw new Error('Invalid or expired coupon code');
      if (subtotal < appliedCoupon.minOrderAmount) throw new Error(`Minimum order amount of ₹${appliedCoupon.minOrderAmount} required`);
      if (appliedCoupon.usageLimit != null && appliedCoupon.usageCount >= appliedCoupon.usageLimit) throw new Error('Coupon usage limit reached');
      const priorUses = appliedCoupon.usedBy?.filter((value) => String(value) === String(customer._id)).length || 0;
      if (appliedCoupon.userUsageLimit != null && priorUses >= appliedCoupon.userUsageLimit) throw new Error('This customer has already used this coupon the maximum number of times');
      discount = calculateCouponDiscount(appliedCoupon, subtotal);
    }

    const tax = 0;
    const deliveryCharge = subtotal - discount > 500 ? 0 : 50;
    const totalAmount = roundMoney(subtotal - discount + deliveryCharge);
    const currentCredit = await calculateCustomerReceivable(customer._id);
    const creditLimit = Number(customer.creditLimit || 0);
    if (creditLimit > 0 && currentCredit >= creditLimit) {
      res.status(400); throw new Error(`Credit limit reached. Current credits ₹${currentCredit}, credit limit ₹${creditLimit}. Clear pending credit before creating another order.`);
    }
    const location = customer.registeredLocation || {};
    const provided = shippingAddress || {};
    const address = {
      fullName: String(provided.fullName || customer.ownerName || customer.name || '').trim(),
      phone: String(provided.phone || customer.phone || '').trim(),
      addressLine1: String(provided.addressLine1 || location.address || customer.shopName || '').trim(),
      addressLine2: String(provided.addressLine2 || '').trim(),
      city: String(provided.city || location.district || 'Demo City').trim(),
      state: String(provided.state || location.state || 'Demo State').trim(),
      pincode: String(provided.pincode || '').trim(),
      landmark: String(provided.landmark || '').trim()
    };
    const latitude = provided.latitude ?? location.latitude;
    const longitude = provided.longitude ?? location.longitude;
    if (latitude !== '' && latitude != null) address.latitude = Number(latitude);
    if (longitude !== '' && longitude != null) address.longitude = Number(longitude);

    const order = await Order.create({
      orderNumber: await generateOrderNumber(),
      customer: customer._id,
      createdBy: req.user.id,
      items: normalizedItems,
      shippingAddress: address,
      subtotal,
      discount,
      couponCode: appliedCoupon?.code,
      tax,
      deliveryCharge,
      totalAmount,
      paymentMethod: 'manual',
      paymentStatus: 'pending',
      paidAmount: 0,
      remainingAmount: totalAmount,
      expectedShipmentDate: parsedExpectedShipmentDate,
      deliveryPartner: req.user.role === 'delivery' ? req.user.id : null,
      orderStatus: req.user.role === 'delivery' ? 'assigned' : 'confirmed',
      statusHistory: [
        { status: 'placed', timestamp: new Date(), updatedBy: req.user.id, note: `Created by ${req.user.role === 'delivery' ? 'partner' : 'admin'}` },
        {
          status: req.user.role === 'delivery' ? 'assigned' : 'confirmed',
          timestamp: new Date(),
          updatedBy: req.user.id,
          note: req.user.role === 'delivery' ? 'Partner-created order assigned to the same partner' : 'Admin order'
        }
      ]
    });

    if (appliedCoupon) {
      const usageUpdate = await Coupon.findOneAndUpdate(
        {
          _id: appliedCoupon._id,
          isActive: true,
          ...(appliedCoupon.usageLimit != null ? { usageCount: { $lt: appliedCoupon.usageLimit } } : {})
        },
        { $inc: { usageCount: 1 }, $push: { usedBy: customer._id } },
        { new: true }
      );
      if (!usageUpdate) {
        await Order.deleteOne({ _id: order._id });
        throw new Error('Coupon could not be applied. Please retry.');
      }
    }

    await User.findByIdAndUpdate(customer._id, { $inc: { totalOrders: 1, totalSpent: totalAmount } });
    await order.populate('customer', 'name ownerName shopName email phone isUrban shopImage registeredLocation openingCredit creditLimit outstandingBalance gstin refundPreference');
    res.status(201).json({ success: true, data: order });
  } catch (error) {
    await releaseStock(reserved);
    throw error;
  }
});

export const getAllOrders = asyncHandler(async (req, res) => {
  const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 20, 1), 100);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const filters = req.user.role === 'admin' ? {} : { orderType: { $ne: 'refund' } };
  const andConditions = [];

  if (req.query.status) filters.orderStatus = req.query.status;
  if (req.user.role === 'delivery' && req.query.view) {
    const partnerViews = {
      assigned: ['assigned'],
      pending: ['picked_up', 'out_for_delivery'],
      completed: ['delivered']
    };
    const statuses = partnerViews[String(req.query.view).toLowerCase()];
    if (statuses) filters.orderStatus = { $in: statuses };
  }
  if (req.query.paymentStatus) filters.paymentStatus = req.query.paymentStatus;
  if (req.query.customerId) filters.customer = req.query.customerId;
  if (req.query.deliveryPartnerId && req.user.role === 'admin') filters.deliveryPartner = req.query.deliveryPartnerId;
  // Partner order screens are assigned-only by default. Customer detail can explicitly use scope=all for read-only customer history.
  if (req.user.role === 'delivery' && req.query.scope !== 'all') filters.deliveryPartner = req.user.id;

  const normalPendingMatch = { orderType: { $ne: 'refund' }, orderStatus: { $in: ['placed', 'confirmed', 'packed', 'assigned', 'picked_up', 'out_for_delivery'] } };
  const refundPendingMatch = { orderType: 'refund', 'refundMeta.status': { $nin: ['refunded', 'cancelled'] } };
  const operationalPendingMatch = req.user.role === 'admin'
    ? { $or: [normalPendingMatch, refundPendingMatch] }
    : normalPendingMatch;

  if (String(req.query.pending || '').toLowerCase() === 'true') {
    andConditions.push(operationalPendingMatch);
  }

  if (String(req.query.receivable || '').toLowerCase() === 'true') {
    filters.orderType = { $ne: 'refund' };
    filters.orderStatus = 'delivered';
    filters.paymentStatus = { $in: ['pending', 'partially_paid'] };
    filters.remainingAmount = { $gt: 0 };
  }

  if (String(req.query.overdue || '').toLowerCase() === 'true') {
    const now = new Date();
    andConditions.push(operationalPendingMatch);
    andConditions.push({
      $or: [
        { expectedShipmentDate: { $lt: now } },
        {
          $and: [
            { $or: [{ expectedShipmentDate: { $exists: false } }, { expectedShipmentDate: null }] },
            { createdAt: { $lt: new Date(now.getTime() - 48 * 60 * 60 * 1000) } }
          ]
        }
      ]
    });
  }

  if (req.query.dateFrom || req.query.dateTo) {
    filters.createdAt = {};
    if (req.query.dateFrom) filters.createdAt.$gte = new Date(req.query.dateFrom);
    if (req.query.dateTo) {
      const end = new Date(req.query.dateTo);
      end.setHours(23, 59, 59, 999);
      filters.createdAt.$lte = end;
    }
  }

  const q = String(req.query.search || '').trim();
  if (q) {
    const ids = await User.find({
      role: 'customer',
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { ownerName: { $regex: q, $options: 'i' } },
        { shopName: { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } }
      ]
    }).distinct('_id');
    andConditions.push({ $or: [{ orderNumber: { $regex: q, $options: 'i' } }, { customer: { $in: ids } }] });
  }

  if (andConditions.length) filters.$and = andConditions;

  const allowed = new Set(['createdAt', 'updatedAt', 'orderNumber', 'totalAmount', 'remainingAmount', 'orderStatus', 'paymentStatus', 'expectedShipmentDate']);
  const sortField = allowed.has(req.query.sortBy) ? req.query.sortBy : 'createdAt';
  const direction = String(req.query.sortOrder || 'desc').toLowerCase() === 'asc' ? 1 : -1;
  const count = await Order.countDocuments(filters);
  const orders = await Order.find(filters)
    .populate('customer', 'name ownerName shopName email phone openingCredit creditLimit outstandingBalance registeredLocation')
    .populate('deliveryPartner', 'name phone')
    .populate('createdBy', 'name email phone role')
    .populate('statusHistory.updatedBy', 'name email phone role')
    .populate('addressChangeMeta.updatedBy', 'name email phone role')
    .populate('returnFlow.deliveryPartner', 'name email phone deliveryProfile')
    .populate('returnFlow.history.updatedBy', 'name role')
    .sort({ [sortField]: direction })
    .limit(pageSize)
    .skip(pageSize * (page - 1));

  res.json({
    success: true,
    data: { orders, page, pageSize, pages: Math.max(1, Math.ceil(count / pageSize)), total: count }
  });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const customer = await User.findById(req.user.id).select('openingCredit creditLimit outstandingBalance');
  const currentCredit = await syncCustomerOutstanding(req.user.id);
  const orders = await Order.find({ customer: req.user.id, orderType: { $ne: 'refund' } })
    .populate('items.product', 'name nameHi productId sku thumbnail category isRefundable')
    .populate('deliveryPartner', 'name phone')
    .sort('-createdAt');
  res.json({
    success: true,
    data: orders.map((order) => localizeOrder(order, req)),
    creditSummary: {
      credits: currentCredit,
      openingCredit: Number(customer?.openingCredit || 0),
      creditLimit: Number(customer?.creditLimit || 0),
      unlimited: Number(customer?.creditLimit || 0) <= 0
    }
  });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('customer', 'name ownerName shopName email phone isUrban shopImage registeredLocation openingCredit creditLimit outstandingBalance gstin refundPreference')
    .populate('items.product', 'name nameHi productId sku stock unit price urbanPrice ruralPrice thumbnail images category isRefundable')
    .populate('deliveryPartner', 'name email phone deliveryProfile')
    .populate('createdBy', 'name email phone role')
    .populate('statusHistory.updatedBy', 'name email phone role')
    .populate('addressChangeMeta.updatedBy', 'name email phone role')
    .populate('returnFlow.deliveryPartner', 'name email phone deliveryProfile')
    .populate('returnFlow.history.updatedBy', 'name role')
    .populate('parentOrder', 'orderNumber orderStatus orderType totalAmount paidAmount remainingAmount createdAt')
    .populate({ path: 'refundOrders', select: 'orderNumber orderType orderStatus totalAmount createdAt refundMeta', populate: { path: 'refundMeta.deliveryPartner', select: 'name phone' } })
    .populate('refundMeta.deliveryPartner', 'name email phone deliveryProfile')
    .populate('refundMeta.requestedBy', 'name role')
    .populate('refundMeta.cancelledBy', 'name role')
    .populate('refundMeta.addressUpdatedBy', 'name role')
    .populate('refundMeta.refundPayments.paidBy', 'name role')
    .populate('refundMeta.history.updatedBy', 'name role');
  if (!order) { res.status(404); throw new Error('Order not found'); }

  if (req.user.role === 'customer' && order.customer._id.toString() !== req.user.id) {
    res.status(403); throw new Error('Not authorized to view this order');
  }
  res.json({ success: true, data: req.user.role === 'customer' ? localizeOrder(order, req) : order });
});

export const updateOrderShippingAddress = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) { res.status(404); throw new Error('Order not found'); }

  if (req.user.role === 'customer' && order.customer.toString() !== req.user.id) {
    res.status(403); throw new Error('Not authorized to edit this order');
  }

  const editableStatuses = ['placed', 'confirmed', 'packed', 'assigned'];
  if (!editableStatuses.includes(order.orderStatus)) {
    res.status(409);
    throw new Error('Delivery address can only be edited before pickup starts');
  }

  const nextAddress = validateShippingAddress(req.body.shippingAddress || req.body);
  const currentAddress = order.shippingAddress?.toObject ? order.shippingAddress.toObject() : (order.shippingAddress || {});
  const addressChanged = JSON.stringify(currentAddress) !== JSON.stringify(nextAddress);
  if (addressChanged) {
    if (!order.addressChangeMeta?.changed) {
      order.addressChangeMeta = order.addressChangeMeta || {};
      order.addressChangeMeta.originalAddress = currentAddress;
    }
    order.addressChangeMeta.changed = true;
    order.addressChangeMeta.updatedAt = new Date();
    order.addressChangeMeta.updatedBy = req.user.id;
    order.addressChangeMeta.updatedByRole = req.user.role;
    order.statusHistory.push({
      status: order.orderStatus,
      timestamp: new Date(),
      updatedBy: req.user.id,
      note: 'Delivery address changed after order creation'
    });
  }
  order.shippingAddress = nextAddress;
  await order.save();
  await order.populate('addressChangeMeta.updatedBy', 'name email phone role');
  res.json({ success: true, data: order });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) { res.status(404); throw new Error('Order not found'); }

  if (req.user.role === 'delivery') {
    const isAssigned = order.deliveryPartner?.toString() === req.user.id;
    const creatorId = order.createdBy || order.statusHistory?.[0]?.updatedBy;
    const isCreator = creatorId?.toString() === req.user.id;
    if (!isAssigned && !isCreator) {
      res.status(403); throw new Error('You can only edit orders created by you or assigned to you');
    }
  }

  const transitions = {
    placed: ['confirmed'],
    confirmed: ['packed'],
    packed: ['assigned'],
    assigned: ['picked_up'],
    picked_up: ['out_for_delivery'],
    out_for_delivery: ['delivered'],
    delivered: [],
    cancelled: [],
    returned: [],
    refunded: []
  };

  const current = order.orderStatus;
  const isDeliveryRevert = current === 'delivered' && status === 'out_for_delivery';
  if (isDeliveryRevert) {
    if (!order.deliveryRevertUntil || Date.now() > new Date(order.deliveryRevertUntil).getTime()) {
      res.status(409); throw new Error('Delivered status can only be reverted within one hour of delivery');
    }
    if (req.user.role !== 'admin') {
      res.status(403); throw new Error('Only admin can revert a delivered order');
    }
  } else if (!(transitions[current] || []).includes(status)) {
    res.status(409);
    throw new Error(`Invalid status transition from ${current} to ${status}`);
  }

  order.orderStatus = status;
  order.statusHistory.push({ status, timestamp: new Date(), updatedBy: req.user.id, note });

  if (status === 'delivered') {
    const deliveredAt = new Date();
    order.deliveredAt = deliveredAt;
    order.deliveryDate = deliveredAt;
    order.deliveryRevertUntil = new Date(deliveredAt.getTime() + 60 * 60 * 1000);
    if (order.paymentStatus !== 'fully_paid') order.paymentDueDate = new Date(deliveredAt.getTime() + 15 * 24 * 60 * 60 * 1000);
  }

  if (isDeliveryRevert) {
    order.deliveryRevertUntil = null;
  }

  await order.save();

  // Credit changes only when the order becomes delivered, or when delivery is reverted.
  if (status === 'delivered' || isDeliveryRevert) await syncCustomerOutstanding(order.customer);

  await order.populate([
    { path: 'deliveryPartner', select: 'name email phone deliveryProfile' },
    { path: 'statusHistory.updatedBy', select: 'name email phone role' }
  ]);
  res.json({ success: true, data: order });
});

export const updateExpectedShipmentDate = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) { res.status(404); throw new Error('Order not found'); }
  if (req.user.role !== 'admin') { res.status(403); throw new Error('Only admin can update expected shipment date'); }
  if (order.orderType === 'refund') {
    if (['cancelled', 'refunded'].includes(order.refundMeta?.status)) {
      res.status(409); throw new Error('Expected shipment date cannot be changed for a closed refund order');
    }
  } else if (['cancelled', 'returned', 'refunded'].includes(order.orderStatus)) {
    res.status(409); throw new Error('Expected shipment date cannot be changed for this order');
  }

  const raw = req.body.expectedShipmentDate;
  if (raw === null || raw === '') {
    order.expectedShipmentDate = undefined;
  } else {
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) { res.status(400); throw new Error('Invalid expected shipment date'); }
    order.expectedShipmentDate = date;
  }
  await order.save();
  if (order.orderType === 'refund') {
    await order.populate([
      { path: 'customer', select: 'name ownerName shopName email phone gstin refundPreference' },
      { path: 'items.product', select: 'name productId sku stock unit thumbnail isRefundable' },
      { path: 'parentOrder', select: 'orderNumber orderStatus totalAmount paidAmount remainingAmount createdAt expectedShipmentDate' },
      { path: 'refundMeta.deliveryPartner', select: 'name email phone deliveryProfile' },
      { path: 'refundMeta.refundPayments.paidBy', select: 'name role' },
      { path: 'refundMeta.history.updatedBy', select: 'name role' }
    ]);
  } else {
    await order.populate('deliveryPartner', 'name email phone deliveryProfile');
  }
  res.json({ success: true, data: order });
});

export const assignDeliveryPartner = asyncHandler(async (req, res) => {
  const { deliveryPartnerId } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) { res.status(404); throw new Error('Order not found'); }
  if (order.orderType === 'refund') { res.status(409); throw new Error('Use refund partner assignment for refund orders'); }
  const deliveryPartner = await User.findById(deliveryPartnerId);
  if (!deliveryPartner || deliveryPartner.role !== 'delivery' || !deliveryPartner.isActive) {
    res.status(400); throw new Error('Invalid delivery partner');
  }
  const previousPartnerId = order.deliveryPartner?.toString();
  order.deliveryPartner = deliveryPartnerId;
  order.assignedAt = new Date();
  order.statusHistory.push({
    status: order.orderStatus,
    timestamp: new Date(),
    updatedBy: req.user.id,
    note: `${previousPartnerId ? 'Delivery partner changed' : 'Delivery partner assigned'} to ${deliveryPartner.name}`
  });
  await order.save();
  await order.populate('deliveryPartner', 'name email phone deliveryProfile');
  res.json({ success: true, data: order });
});


export const requestOrderReturn = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('items.product', 'name isRefundable');
  if (!order) { res.status(404); throw new Error('Order not found'); }
  if (order.orderType === 'refund') { res.status(409); throw new Error('A refund order cannot create another refund order'); }
  if (order.orderStatus !== 'delivered') { res.status(409); throw new Error('Return can be started only after delivery'); }
  if (req.user.role === 'customer' && order.customer.toString() !== req.user.id) { res.status(403); throw new Error('Not authorized'); }
  if (req.user.role === 'delivery' && order.deliveryPartner?.toString() !== req.user.id) { res.status(403); throw new Error('This order is not assigned to you'); }

  const activeRefund = await Order.findOne({
    parentOrder: order._id,
    orderType: 'refund',
    'refundMeta.status': { $nin: ['refunded', 'cancelled'] }
  }).select('orderNumber refundMeta.status');
  if (activeRefund) {
    res.status(409);
    throw new Error(`Refund order ${activeRefund.orderNumber} is already active for this order`);
  }

  const requested = Array.isArray(req.body.items) ? req.body.items : [];
  const selected = [];
  if (requested.length === 0) {
    res.status(400);
    throw new Error('Select at least one refundable product');
  }
  for (const item of order.items || []) {
    const product = item.product;
    const available = Math.max(0, Number(item.quantity || 0) - Number(item.returnedQuantity || 0));
    if (!available || product?.isRefundable !== true) continue;
    const wanted = requested.find((value) => String(value.item || value.itemId || value.product) === String(item._id) || String(value.product) === String(product?._id || product));
    if (!wanted) continue;
    const quantity = Math.max(1, Number(wanted.quantity) || 1);
    if (quantity > available) { res.status(400); throw new Error(`Return quantity exceeds available quantity for ${item.name}`); }
    const gross = roundMoney(Number(item.price || 0) * quantity);
    const discountRatio = Number(order.subtotal || 0) > 0 ? Number(order.discount || 0) / Number(order.subtotal || 1) : 0;
    const amount = roundMoney(gross * Math.max(0, 1 - discountRatio));
    selected.push({
      product: product?._id || item.product,
      sourceItem: item._id,
      name: item.name,
      nameHi: item.nameHi || '',
      productId: item.productId || product?.productId || '',
      sku: item.sku || product?.sku || '',
      brand: item.brand || product?.brand || '',
      image: item.image || product?.thumbnail?.url || '',
      price: quantity > 0 ? roundMoney(amount / quantity) : 0,
      originalPrice: item.originalPrice,
      quantity,
      unit: item.unit || product?.unit || '',
      discount: item.discount || 0,
      totalPrice: amount,
      returnedQuantity: 0
    });
  }
  if (!selected.length) {
    res.status(400);
    throw new Error('Select at least one refundable product');
  }
  if (selected.length !== requested.length) {
    res.status(400); throw new Error('One or more selected products are not refundable or have already been returned');
  }

  const now = new Date();
  const partner = order.deliveryPartner || null;
  const refundStatus = partner ? 'return_assigned' : 'return_requested';
  const refundAmount = roundMoney(selected.reduce((sum, item) => sum + Number(item.totalPrice || 0), 0));
  const customer = await User.findById(order.customer).select('refundPreference');
  const preference = req.user.role === 'customer'
    ? normalizeRefundPreference(req.body.refundPreference || {}, customer?.refundPreference || {})
    : normalizeRefundPreference(req.body.refundPreference || { preferredMethod: 'cash' }, { preferredMethod: 'cash' });
  const receivingAddress = validateShippingAddress(req.body.receivingAddress || order.shippingAddress);
  if (req.user.role === 'customer') {
    validateRefundPreference(preference);
    customer.refundPreference = preference;
    await customer.save();
  }

  const defaultRefundExpectedShipmentDate = await getDefaultExpectedShipmentDate('refund');
  const refundOrder = await Order.create({
    orderType: 'refund',
    parentOrder: order._id,
    orderNumber: await generateRefundOrderNumber(),
    customer: order.customer,
    createdBy: req.user.id,
    items: selected,
    shippingAddress: receivingAddress,
    subtotal: refundAmount,
    discount: 0,
    tax: 0,
    deliveryCharge: 0,
    totalAmount: refundAmount,
    paymentMethod: 'manual',
    paymentStatus: 'pending',
    paidAmount: 0,
    remainingAmount: refundAmount,
    expectedShipmentDate: defaultRefundExpectedShipmentDate,
    orderStatus: 'returned',
    deliveryPartner: partner,
    assignedAt: partner ? now : undefined,
    statusHistory: [{ status: 'returned', timestamp: now, updatedBy: req.user.id, note: `Refund order created from ${order.orderNumber}` }],
    refundMeta: {
      status: refundStatus,
      deliveryPartner: partner,
      requestedBy: req.user.id,
      requestedAt: now,
      assignedAt: partner ? now : undefined,
      reason: String(req.body.reason || '').trim(),
      refundAmount,
      refundMethod: preference.preferredMethod,
      refundDetails: {
        upiId: preference.upiId,
        accountHolderName: preference.accountHolderName,
        bankName: preference.bankName,
        accountNumber: preference.accountNumber,
        ifscCode: preference.ifscCode,
        branchName: preference.branchName
      },
      originalReceivingAddress: receivingAddress,
      originalRefundDetails: preference,
      remainingAdjustmentAmount: 0,
      refundPaymentAmount: 0,
      settlementStatus: 'pending',
      orderAdjustmentApplied: false,
      orderAdjustmentAmount: 0,
      orderPendingBeforeAdjustment: 0,
      cashRefundAmount: refundAmount,
      refundPaidAmount: 0,
      refundRemainingAmount: refundAmount,
      refundPayments: [],
      stockRestored: false,
      history: [{ status: refundStatus, timestamp: now, updatedBy: req.user.id, note: partner ? 'Refund order created and assigned to the original delivery partner' : 'Refund order created from customer return request' }]
    }
  });

  order.refundOrders = order.refundOrders || [];
  order.refundOrders.push(refundOrder._id);
  order.statusHistory.push({ status: 'delivered', timestamp: now, updatedBy: req.user.id, note: `Refund order ${refundOrder.orderNumber} created` });
  await order.save();

  await refundOrder.populate([
    { path: 'customer', select: 'name ownerName shopName email phone isUrban shopImage registeredLocation gstin refundPreference' },
    { path: 'items.product', select: 'name nameHi productId sku stock unit thumbnail isRefundable' },
    { path: 'parentOrder', select: 'orderNumber orderStatus totalAmount paidAmount remainingAmount createdAt' },
    { path: 'refundMeta.deliveryPartner', select: 'name email phone deliveryProfile' },
    { path: 'refundMeta.requestedBy', select: 'name role' },
    { path: 'refundMeta.history.updatedBy', select: 'name role' }
  ]);
  res.status(201).json({ success: true, data: refundOrder });
});

export const updateRefundDetails = asyncHandler(async (req, res) => {
  const refundOrder = await Order.findById(req.params.id);
  if (!refundOrder || refundOrder.orderType !== 'refund') { res.status(404); throw new Error('Refund order not found'); }
  if (refundOrder.refundMeta?.settlementStartedAt || refundOrder.refundMeta?.orderAdjustmentApplied || Number(refundOrder.refundMeta?.refundPaidAmount || 0) > 0 || refundOrder.refundMeta?.status === 'refunded' || refundOrder.refundMeta?.refundedAt) {
    res.status(409); throw new Error('Refund address and payment method are locked after refund settlement starts');
  }
  if (refundOrder.refundMeta?.status === 'cancelled') { res.status(409); throw new Error('Cancelled refund order cannot be edited'); }
  if (req.user.role === 'customer' && refundOrder.customer.toString() !== req.user.id) { res.status(403); throw new Error('Not authorized'); }
  if (req.user.role === 'delivery') {
    const assigned = refundOrder.refundMeta?.deliveryPartner?.toString() === req.user.id || refundOrder.deliveryPartner?.toString() === req.user.id;
    if (!assigned) { res.status(403); throw new Error('This refund order is not assigned to you'); }
  }

  const now = new Date();
  const notes = [];
  if (req.body.receivingAddress) {
    const nextAddress = validateShippingAddress(req.body.receivingAddress);
    const changed = JSON.stringify(refundOrder.shippingAddress?.toObject ? refundOrder.shippingAddress.toObject() : refundOrder.shippingAddress || {}) !== JSON.stringify(nextAddress);
    refundOrder.shippingAddress = nextAddress;
    if (changed) {
      notes.push('Receiving address updated');
      refundOrder.refundMeta.addressUpdatedAt = now;
      refundOrder.refundMeta.addressUpdatedBy = req.user.id;
      refundOrder.refundMeta.addressUpdatedByRole = req.user.role;
      if (req.user.role === 'customer') {
        refundOrder.refundMeta.addressUpdatedByCustomer = true;
      }
    }
  }

  if (req.body.refundPreference) {
    const stored = {
      preferredMethod: refundOrder.refundMeta?.refundMethod || 'cash',
      ...(refundOrder.refundMeta?.refundDetails?.toObject ? refundOrder.refundMeta.refundDetails.toObject() : (refundOrder.refundMeta?.refundDetails || {}))
    };
    const preference = validateRefundPreference(normalizeRefundPreference(req.body.refundPreference, stored));
    const changed = JSON.stringify(stored) !== JSON.stringify(preference);
    refundOrder.refundMeta.refundMethod = preference.preferredMethod;
    refundOrder.refundMeta.refundDetails = {
      upiId: preference.upiId,
      accountHolderName: preference.accountHolderName,
      bankName: preference.bankName,
      accountNumber: preference.accountNumber,
      ifscCode: preference.ifscCode,
      branchName: preference.branchName
    };
    if (changed) {
      notes.push('Refund payment method/details updated');
      if (req.user.role === 'customer') {
        refundOrder.refundMeta.paymentDetailsUpdatedByCustomer = true;
        refundOrder.refundMeta.paymentDetailsUpdatedAt = now;
      }
    }
    await User.findByIdAndUpdate(refundOrder.customer, { refundPreference: preference });
  }

  if (notes.length) {
    refundOrder.refundMeta.history = refundOrder.refundMeta.history || [];
    refundOrder.refundMeta.history.push({ status: refundOrder.refundMeta.status, timestamp: now, updatedBy: req.user.id, note: notes.join('. ') });
  }
  await refundOrder.save();
  await refundOrder.populate([
    { path: 'customer', select: 'name ownerName shopName email phone gstin refundPreference' },
    { path: 'items.product', select: 'name productId sku stock unit thumbnail isRefundable' },
    { path: 'parentOrder', select: 'orderNumber orderStatus totalAmount paidAmount remainingAmount createdAt' },
    { path: 'refundMeta.deliveryPartner', select: 'name email phone deliveryProfile' },
    { path: 'refundMeta.addressUpdatedBy', select: 'name role' },
    { path: 'refundMeta.history.updatedBy', select: 'name role' }
  ]);
  res.json({ success: true, data: refundOrder });
});

export const assignReturnPartner = asyncHandler(async (req, res) => {
  const refundOrder = await Order.findById(req.params.id);
  if (!refundOrder || refundOrder.orderType !== 'refund') { res.status(404); throw new Error('Refund order not found'); }
  if (['refunded', 'cancelled'].includes(refundOrder.refundMeta?.status)) { res.status(409); throw new Error('Closed refund order cannot be assigned'); }
  const partner = await User.findOne({ _id: req.body.deliveryPartnerId, role: 'delivery', isActive: true });
  if (!partner) { res.status(400); throw new Error('Invalid delivery partner'); }
  const now = new Date();
  const previousPartnerId = refundOrder.refundMeta?.deliveryPartner?.toString() || refundOrder.deliveryPartner?.toString();
  const currentStatus = refundOrder.refundMeta?.status || 'return_requested';
  const nextStatus = currentStatus === 'return_requested' ? 'return_assigned' : currentStatus;
  refundOrder.deliveryPartner = partner._id;
  refundOrder.assignedAt = now;
  refundOrder.refundMeta.status = nextStatus;
  refundOrder.refundMeta.deliveryPartner = partner._id;
  refundOrder.refundMeta.assignedAt = now;
  refundOrder.refundMeta.history = refundOrder.refundMeta.history || [];
  refundOrder.refundMeta.history.push({ status: nextStatus, timestamp: now, updatedBy: req.user.id, note: `${previousPartnerId ? 'Return partner changed' : 'Return partner assigned'} to ${partner.name}` });
  await refundOrder.save();
  await refundOrder.populate([
    { path: 'customer', select: 'name ownerName shopName email phone gstin refundPreference' },
    { path: 'items.product', select: 'name productId sku stock unit thumbnail isRefundable' },
    { path: 'parentOrder', select: 'orderNumber orderStatus totalAmount paidAmount remainingAmount createdAt' },
    { path: 'refundMeta.deliveryPartner', select: 'name email phone deliveryProfile' },
    { path: 'refundMeta.refundPayments.paidBy', select: 'name role' },
    { path: 'refundMeta.history.updatedBy', select: 'name role' }
  ]);
  res.json({ success: true, data: refundOrder });
});

export const updateReturnStatus = asyncHandler(async (req, res) => {
  const refundOrder = await Order.findById(req.params.id);
  if (!refundOrder || refundOrder.orderType !== 'refund') { res.status(404); throw new Error('Refund order not found'); }
  const current = refundOrder.refundMeta?.status || 'return_requested';
  const requestedStatus = String(req.body.status || '');
  if (['refunded', 'cancelled'].includes(current)) { res.status(409); throw new Error('Refund order logistics are already closed'); }
  if (req.user.role === 'delivery') {
    const assigned = refundOrder.refundMeta?.deliveryPartner?.toString() === req.user.id || refundOrder.deliveryPartner?.toString() === req.user.id;
    if (!assigned) { res.status(403); throw new Error('This refund order is not assigned to you'); }
  }

  const transitions = {
    return_requested: ['return_assigned', 'return_picked_up', 'refund_pending'],
    return_assigned: ['return_picked_up', 'refund_pending'],
    return_picked_up: ['refund_pending'],
    refund_pending: []
  };
  if (!(transitions[current] || []).includes(requestedStatus)) {
    res.status(409); throw new Error(`Invalid refund transition from ${current} to ${requestedStatus}`);
  }

  const now = new Date();
  let finalStatus = requestedStatus;
  if (requestedStatus === 'refund_pending' && refundOrder.refundMeta?.settlementStatus === 'refunded') finalStatus = 'refunded';
  refundOrder.refundMeta.status = finalStatus;
  refundOrder.refundMeta.history = refundOrder.refundMeta.history || [];
  refundOrder.refundMeta.history.push({ status: requestedStatus, timestamp: now, updatedBy: req.user.id, note: req.body.note });
  if (requestedStatus === 'return_picked_up') refundOrder.refundMeta.pickedUpAt = now;
  if (requestedStatus === 'refund_pending') refundOrder.refundMeta.refundPendingAt = now;

  // Returned stock is restored once products are physically picked up (or the flow is moved to refund pending).
  if (['return_picked_up', 'refund_pending'].includes(requestedStatus) && !refundOrder.refundMeta.stockRestored) {
    const originalOrder = await Order.findById(refundOrder.parentOrder);
    if (!originalOrder) { res.status(404); throw new Error('Original order not found'); }
    for (const returned of refundOrder.items || []) {
      const line = originalOrder.items.id(returned.sourceItem);
      if (!line) continue;
      const quantity = Math.min(Number(returned.quantity || 0), Math.max(0, Number(line.quantity || 0) - Number(line.returnedQuantity || 0)));
      if (!quantity) continue;
      await Product.findByIdAndUpdate(line.product, { $inc: { stock: quantity } });
      line.returnedQuantity = Number(line.returnedQuantity || 0) + quantity;
    }
    refundOrder.refundMeta.stockRestored = true;
    await originalOrder.save();
  }

  if (finalStatus === 'refunded') {
    refundOrder.refundMeta.refundedAt = refundOrder.refundMeta.refundedAt || now;
    refundOrder.orderStatus = 'refunded';
    refundOrder.statusHistory.push({ status: 'refunded', timestamp: now, updatedBy: req.user.id, note: 'Return completed and refund settlement is complete' });
  }

  await refundOrder.save();
  await refundOrder.populate([
    { path: 'customer', select: 'name ownerName shopName email phone gstin refundPreference' },
    { path: 'items.product', select: 'name productId sku stock unit thumbnail isRefundable' },
    { path: 'parentOrder', select: 'orderNumber orderStatus totalAmount paidAmount remainingAmount createdAt' },
    { path: 'refundMeta.deliveryPartner', select: 'name email phone deliveryProfile' },
    { path: 'refundMeta.refundPayments.paidBy', select: 'name role' },
    { path: 'refundMeta.history.updatedBy', select: 'name role' }
  ]);
  res.json({ success: true, data: refundOrder });
});

export const payRefundOrder = asyncHandler(async (req, res) => {
  const refundOrder = await Order.findById(req.params.id);
  if (!refundOrder || refundOrder.orderType !== 'refund') { res.status(404); throw new Error('Refund order not found'); }
  if (refundOrder.refundMeta?.status === 'cancelled') { res.status(409); throw new Error('Cancelled refund order cannot receive refund payments'); }
  if (refundOrder.refundMeta?.status === 'refunded') { res.status(409); throw new Error('Refund is already fully settled'); }
  const settlementStatus = refundOrder.refundMeta?.settlementStatus || 'pending';
  if (settlementStatus === 'refunded') { res.status(409); throw new Error('Refund is already fully settled'); }
  if (req.user.role === 'delivery') {
    const assigned = refundOrder.refundMeta?.deliveryPartner?.toString() === req.user.id || refundOrder.deliveryPartner?.toString() === req.user.id;
    if (!assigned) { res.status(403); throw new Error('This refund order is not assigned to you'); }
  }

  const originalOrder = await Order.findById(refundOrder.parentOrder);
  if (!originalOrder) { res.status(404); throw new Error('Original order not found'); }
  const refundTotal = roundMoney(Number(refundOrder.refundMeta?.refundAmount || refundOrder.totalAmount || 0));
  if (refundTotal <= 0) { res.status(409); throw new Error('Refund order has no refundable value'); }
  const now = new Date();
  const allocationApplied = Boolean(refundOrder.refundMeta?.orderAdjustmentApplied);
  let orderAdjustment = roundMoney(Number(refundOrder.refundMeta?.orderAdjustmentAmount || refundOrder.refundMeta?.remainingAdjustmentAmount || 0));
  let cashRefundAmount = roundMoney(Number(refundOrder.refundMeta?.cashRefundAmount || 0));

  if (!allocationApplied) {
    const originalPending = roundMoney(Math.max(0, Number(originalOrder.remainingAmount || 0)));
    const maxAdjustment = roundMoney(Math.min(refundTotal, originalPending));
    orderAdjustment = req.body.remainingAdjustmentAmount === undefined || req.body.remainingAdjustmentAmount === ''
      ? maxAdjustment
      : roundMoney(Number(req.body.remainingAdjustmentAmount));
    if (!Number.isFinite(orderAdjustment) || orderAdjustment < 0 || orderAdjustment > maxAdjustment) {
      res.status(400); throw new Error(`From Order must be between ₹0 and ₹${maxAdjustment}`);
    }
    cashRefundAmount = roundMoney(Math.max(0, refundTotal - orderAdjustment));

    refundOrder.refundMeta.orderPendingBeforeAdjustment = originalPending;
    refundOrder.refundMeta.orderAdjustmentApplied = true;
    refundOrder.refundMeta.orderAdjustmentAmount = orderAdjustment;
    refundOrder.refundMeta.remainingAdjustmentAmount = orderAdjustment;
    refundOrder.refundMeta.cashRefundAmount = cashRefundAmount;
    refundOrder.refundMeta.refundPaymentAmount = cashRefundAmount;
    refundOrder.refundMeta.settlementStartedAt = now;

    if (orderAdjustment > 0) {
      originalOrder.totalAmount = roundMoney(Math.max(0, Number(originalOrder.totalAmount || 0) - orderAdjustment));
      originalOrder.remainingAmount = roundMoney(Math.max(0, originalPending - orderAdjustment));
      originalOrder.paymentStatus = originalOrder.remainingAmount <= 0 ? 'fully_paid' : Number(originalOrder.paidAmount || 0) > 0 ? 'partially_paid' : 'pending';
      originalOrder.statusHistory.push({ status: originalOrder.orderStatus, timestamp: now, updatedBy: req.user.id, note: `${refundOrder.orderNumber}: ₹${orderAdjustment} adjusted from order pending amount` });
      if (originalOrder.invoice) {
        await Invoice.findByIdAndUpdate(originalOrder.invoice, {
          totalAmount: originalOrder.totalAmount,
          paidAmount: originalOrder.paidAmount,
          remainingAmount: originalOrder.remainingAmount,
          paymentStatus: originalOrder.paymentStatus
        });
      }
      await originalOrder.save();
      await syncCustomerOutstanding(originalOrder.customer);
    }
  } else if (req.body.remainingAdjustmentAmount !== undefined && req.body.remainingAdjustmentAmount !== '') {
    const attempted = roundMoney(Number(req.body.remainingAdjustmentAmount));
    if (!Number.isFinite(attempted) || Math.abs(attempted - orderAdjustment) > 0.01) {
      res.status(409); throw new Error('From Order amount is already applied and cannot be changed');
    }
  }

  const alreadyPaid = roundMoney(Number(refundOrder.refundMeta?.refundPaidAmount || 0));
  const currentRemaining = roundMoney(Math.max(0, cashRefundAmount - alreadyPaid));
  const paymentAmount = req.body.paymentAmount === undefined || req.body.paymentAmount === ''
    ? currentRemaining
    : roundMoney(Number(req.body.paymentAmount));
  if (!Number.isFinite(paymentAmount) || paymentAmount < 0 || paymentAmount > currentRemaining) {
    res.status(400); throw new Error(`Pay Refund must be between ₹0 and ₹${currentRemaining}`);
  }
  if (allocationApplied && paymentAmount <= 0) {
    res.status(400); throw new Error('Pay Refund must be greater than ₹0 for the next payment');
  }
  if (!allocationApplied && orderAdjustment <= 0 && paymentAmount <= 0) {
    res.status(400); throw new Error('Enter an amount in From Order or Pay Refund');
  }

  const storedPreference = normalizeRefundPreference({
    preferredMethod: refundOrder.refundMeta?.refundMethod || 'cash',
    ...(refundOrder.refundMeta?.refundDetails?.toObject ? refundOrder.refundMeta.refundDetails.toObject() : (refundOrder.refundMeta?.refundDetails || {}))
  });
  if (paymentAmount > 0) validateRefundPreference(storedPreference);

  if (paymentAmount > 0) {
    const payment = await Payment.create({
      order: refundOrder._id,
      customer: refundOrder.customer,
      paymentType: 'refund',
      ledgerSide: 'debit',
      amount: -paymentAmount,
      paymentMethod: storedPreference.preferredMethod,
      paymentStatus: 'refunded',
      transactionId: req.body.transactionId,
      upiReference: req.body.upiReference,
      collectedBy: req.user.id,
      createdBy: req.user.id,
      collectionDate: now,
      notes: req.body.note || `Refund payment for ${refundOrder.orderNumber}`
    });
    payment.receiptNumber = `RF-${payment._id.toString().slice(-6).toUpperCase()}`;
    await payment.save();
    refundOrder.refundMeta.refundPayments = refundOrder.refundMeta.refundPayments || [];
    refundOrder.refundMeta.refundPayments.push({
      payment: payment._id,
      amount: paymentAmount,
      paymentMethod: storedPreference.preferredMethod,
      receiptNumber: payment.receiptNumber,
      transactionId: payment.transactionId || '',
      upiReference: payment.upiReference || '',
      paidBy: req.user.id,
      paidAt: now,
      note: payment.notes || ''
    });
  }

  const totalPaid = roundMoney(alreadyPaid + paymentAmount);
  const remaining = roundMoney(Math.max(0, cashRefundAmount - totalPaid));
  const settledValue = roundMoney(orderAdjustment + totalPaid);
  const nextSettlementStatus = remaining <= 0
    ? 'refunded'
    : settledValue > 0 ? 'partially_refunded' : 'pending';
  refundOrder.refundMeta.refundPaidAmount = totalPaid;
  refundOrder.refundMeta.refundRemainingAmount = remaining;
  refundOrder.refundMeta.settlementStatus = nextSettlementStatus;
  refundOrder.paidAmount = totalPaid;
  refundOrder.remainingAmount = remaining;
  refundOrder.paymentStatus = nextSettlementStatus === 'refunded' ? 'refunded' : totalPaid > 0 ? 'partially_paid' : 'pending';
  refundOrder.refundMeta.history = refundOrder.refundMeta.history || [];
  refundOrder.refundMeta.history.push({
    status: nextSettlementStatus,
    timestamp: now,
    updatedBy: req.user.id,
    note: req.body.note || `${paymentAmount > 0 ? `Refund payment ₹${paymentAmount}` : 'Refund allocation saved'}; From Order ₹${orderAdjustment}; remaining ₹${remaining}`
  });

  if (nextSettlementStatus === 'refunded') {
    refundOrder.refundMeta.refundedAt = now;
    if (refundOrder.refundMeta.status === 'refund_pending') {
      refundOrder.refundMeta.status = 'refunded';
      refundOrder.orderStatus = 'refunded';
      refundOrder.statusHistory.push({ status: 'refunded', timestamp: now, updatedBy: req.user.id, note: 'Refund settlement completed' });
    }
  }

  await refundOrder.save();
  await refundOrder.populate([
    { path: 'customer', select: 'name ownerName shopName email phone gstin refundPreference' },
    { path: 'items.product', select: 'name productId sku stock unit thumbnail isRefundable' },
    { path: 'parentOrder', select: 'orderNumber orderStatus totalAmount paidAmount remainingAmount createdAt' },
    { path: 'refundMeta.deliveryPartner', select: 'name email phone deliveryProfile' },
    { path: 'refundMeta.refundPayments.paidBy', select: 'name role' },
    { path: 'refundMeta.history.updatedBy', select: 'name role' }
  ]);
  res.json({ success: true, data: refundOrder });
});

export const cancelRefundOrder = asyncHandler(async (req, res) => {
  const refundOrder = await Order.findById(req.params.id);
  if (!refundOrder || refundOrder.orderType !== 'refund') { res.status(404); throw new Error('Refund order not found'); }
  if (refundOrder.refundMeta?.status === 'refunded' || refundOrder.refundMeta?.settlementStatus === 'refunded') { res.status(409); throw new Error('Paid refund order cannot be cancelled'); }
  if (refundOrder.refundMeta?.status === 'cancelled') { res.status(409); throw new Error('Refund order is already cancelled'); }
  if (refundOrder.refundMeta?.settlementStartedAt || refundOrder.refundMeta?.orderAdjustmentApplied || Number(refundOrder.refundMeta?.refundPaidAmount || 0) > 0) {
    res.status(409); throw new Error('Refund order cannot be cancelled after settlement has started');
  }
  if (req.user.role === 'delivery') {
    const assigned = refundOrder.refundMeta?.deliveryPartner?.toString() === req.user.id || refundOrder.deliveryPartner?.toString() === req.user.id;
    if (!assigned) { res.status(403); throw new Error('This refund order is not assigned to you'); }
  }

  if (refundOrder.refundMeta?.stockRestored) {
    const originalOrder = await Order.findById(refundOrder.parentOrder);
    if (!originalOrder) { res.status(404); throw new Error('Original order not found'); }
    const reversals = [];
    for (const returned of refundOrder.items || []) {
      const line = originalOrder.items.id(returned.sourceItem);
      if (!line) continue;
      const quantity = Math.min(Number(returned.quantity || 0), Number(line.returnedQuantity || 0));
      if (!quantity) continue;
      const product = await Product.findById(line.product).select('stock name');
      if (!product || Number(product.stock || 0) < quantity) {
        res.status(409); throw new Error(`Cannot cancel refund because restored stock for ${returned.name || product?.name || 'a product'} is no longer available`);
      }
      reversals.push({ line, productId: line.product, quantity });
    }
    for (const reversal of reversals) {
      await Product.findByIdAndUpdate(reversal.productId, { $inc: { stock: -reversal.quantity } });
      reversal.line.returnedQuantity = Math.max(0, Number(reversal.line.returnedQuantity || 0) - reversal.quantity);
    }
    await originalOrder.save();
    refundOrder.refundMeta.stockRestored = false;
  }
  const now = new Date();
  const reason = String(req.body.reason || 'Refund order cancelled').trim();
  refundOrder.refundMeta.status = 'cancelled';
  refundOrder.refundMeta.cancelledAt = now;
  refundOrder.refundMeta.cancelledBy = req.user.id;
  refundOrder.refundMeta.cancellationReason = reason;
  refundOrder.refundMeta.history = refundOrder.refundMeta.history || [];
  refundOrder.refundMeta.history.push({ status: 'cancelled', timestamp: now, updatedBy: req.user.id, note: reason });
  refundOrder.orderStatus = 'cancelled';
  refundOrder.statusHistory.push({ status: 'cancelled', timestamp: now, updatedBy: req.user.id, note: reason });
  await refundOrder.save();
  await refundOrder.populate([
    { path: 'parentOrder', select: 'orderNumber orderStatus totalAmount paidAmount remainingAmount createdAt' },
    { path: 'refundMeta.deliveryPartner', select: 'name email phone deliveryProfile' },
    { path: 'refundMeta.cancelledBy', select: 'name role' },
    { path: 'refundMeta.history.updatedBy', select: 'name role' }
  ]);
  res.json({ success: true, data: refundOrder });
});

export const addOrderItems = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('customer');
  if (!order) { res.status(404); throw new Error('Order not found'); }
  if (req.user.role === 'delivery') {
    const isAssigned = order.deliveryPartner?.toString() === req.user.id;
    const creatorId = order.createdBy || order.statusHistory?.[0]?.updatedBy;
    const isCreator = creatorId?.toString() === req.user.id;
    if (!isAssigned && !isCreator) { res.status(403); throw new Error('You can only edit orders created by you or assigned to you'); }
  }
  if (['delivered', 'cancelled', 'returned', 'refunded'].includes(order.orderStatus)) {
    res.status(400); throw new Error('Products cannot be added after the order is delivered or closed');
  }

  const items = req.body.items;
  if (!Array.isArray(items) || items.length === 0) { res.status(400); throw new Error('Add at least one product'); }

  const uniqueProducts = new Map();
  for (const item of items) {
    const productId = String(item.product || '');
    const quantity = Number(item.quantity);
    if (!productId || !Number.isInteger(quantity) || quantity < 1) { res.status(400); throw new Error('Each product must have a positive quantity'); }
    uniqueProducts.set(productId, (uniqueProducts.get(productId) || 0) + quantity);
  }
  const requestedItems = [...uniqueProducts.entries()].map(([product, quantity]) => ({ product, quantity }));
  const reserved = await reserveStock(requestedItems);

  try {
    const added = [];
    for (const item of requestedItems) {
      const product = await Product.findById(item.product);
      if (!product) throw new Error(`Product not found: ${item.product}`);
      const effectivePrice = roundMoney(order.customer?.isUrban ? (product.urbanPrice ?? product.price) : (product.ruralPrice ?? product.price));
      const totalPrice = roundMoney(effectivePrice * item.quantity);
      added.push({
        product: product._id,
        name: product.name,
        nameHi: product.nameHi || '',
        productId: product.productId || '',
        sku: product.sku,
        brand: product.brand,
        image: product.thumbnail?.url || product.images?.find((image) => image.isMain)?.url || product.images?.[0]?.url || null,
        price: effectivePrice,
        originalPrice: product.originalPrice,
        quantity: item.quantity,
        unit: product.unit,
        discount: product.discount,
        totalPrice
      });
    }

    const oldTotal = Number(order.totalAmount || 0);
    order.items.push(...added);
    order.subtotal = roundMoney(order.items.reduce((sum, item) => sum + Number(item.totalPrice || 0), 0));
    order.tax = 0;
    order.deliveryCharge = order.subtotal - Number(order.discount || 0) > 500 ? 0 : 50;
    order.totalAmount = roundMoney(order.subtotal - Number(order.discount || 0) + order.deliveryCharge);
    const increase = roundMoney(order.totalAmount - oldTotal);
    order.remainingAmount = roundMoney(Number(order.remainingAmount || 0) + increase);
    order.paymentStatus = Number(order.paidAmount || 0) > 0 ? 'partially_paid' : 'pending';
    order.statusHistory.push({
      status: order.orderStatus,
      timestamp: new Date(),
      updatedBy: req.user.id,
      note: `${added.length} product line${added.length === 1 ? '' : 's'} added by ${req.user.role === 'delivery' ? 'partner' : 'admin'}`
    });
    await order.save();

    if (order.invoiceGenerated && order.invoice) {
      await Invoice.findByIdAndUpdate(order.invoice, {
        items: order.items.map((item) => ({
          product: item.product,
          name: item.name,
          brand: item.brand,
          quantity: item.quantity,
          unit: item.unit,
          price: item.price,
          discount: item.discount || 0,
          total: item.totalPrice
        })),
        subtotal: order.subtotal,
        discount: order.discount,
        tax: order.tax,
        deliveryCharge: order.deliveryCharge,
        totalAmount: order.totalAmount,
        paidAmount: order.paidAmount,
        remainingAmount: order.remainingAmount,
        paymentStatus: order.paymentStatus
      });
    }
    await syncCustomerOutstanding(order.customer._id);
    await order.populate('customer', 'name ownerName shopName email phone isUrban shopImage registeredLocation openingCredit creditLimit outstandingBalance gstin refundPreference');
    res.json({ success: true, data: order });
  } catch (error) {
    await releaseStock(reserved);
    throw error;
  }
});

export const uploadOrderDeliveryDocuments = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) { res.status(404); throw new Error('Order not found'); }
  if (req.user.role === 'delivery') {
    const isAssigned = order.deliveryPartner?.toString() === req.user.id;
    const creatorId = order.createdBy || order.statusHistory?.[0]?.updatedBy;
    const isCreator = creatorId?.toString() === req.user.id;
    if (!isAssigned && !isCreator) { res.status(403); throw new Error('You can only edit orders created by you or assigned to you'); }
  }
  if (!req.files?.length) { res.status(400); throw new Error('Select at least one PDF or image document'); }

  const uploaded = [];
  try {
    for (const file of req.files) {
      const document = await uploadDocumentToCloudinary(file, 'OpenWholesale/order-delivery-documents');
      uploaded.push({
        name: document.originalName || file.originalname,
        url: document.url,
        public_id: document.public_id,
        resourceType: document.resourceType,
        mimeType: document.mimeType,
        uploadedBy: req.user.id,
        uploadedAt: new Date()
      });
    }
    order.deliveryDocuments.push(...uploaded);
    await order.save();
    res.status(201).json({ success: true, data: order.deliveryDocuments });
  } catch (error) {
    for (const document of uploaded) {
      try { await destroyStoredDocument(document); } catch {}
    }
    throw error;
  }
});

export const deleteOrderDeliveryDocument = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) { res.status(404); throw new Error('Order not found'); }
  const document = order.deliveryDocuments.id(req.params.documentId);
  if (!document) { res.status(404); throw new Error('Document not found'); }
  await destroyStoredDocument(document);
  document.deleteOne();
  await order.save();
  res.json({ success: true, data: order.deliveryDocuments });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) { res.status(404); throw new Error('Order not found'); }

  if (req.user.role === 'customer' && order.customer.toString() !== req.user.id) {
    res.status(403); throw new Error('Not authorized to cancel this order');
  }
  if (['delivered', 'cancelled', 'returned', 'refunded'].includes(order.orderStatus)) {
    res.status(400); throw new Error('Order cannot be cancelled');
  }
  if (order.paidAmount > 0) {
    res.status(400);
    throw new Error('This order has a payment. Process the refund before cancelling it.');
  }

  order.cancellationPreviousStatus = order.orderStatus;
  order.orderStatus = 'cancelled';
  order.cancellationReason = reason;
  order.statusHistory.push({ status: 'cancelled', timestamp: new Date(), updatedBy: req.user.id, note: reason || 'Order cancelled' });
  await releaseStock(order.items);
  await order.save();
  await syncCustomerOutstanding(order.customer);
  res.json({ success: true, data: order });
});


export const uncancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) { res.status(404); throw new Error('Order not found'); }
  if (req.user.role === 'customer' && order.customer.toString() !== req.user.id) {
    res.status(403); throw new Error('Not authorized to restore this order');
  }
  if (order.orderStatus !== 'cancelled') { res.status(409); throw new Error('Only a cancelled order can be restored'); }
  if (Number(order.paidAmount || 0) > 0) { res.status(409); throw new Error('Paid cancelled orders cannot be restored automatically'); }

  const restoreStatus = ['placed', 'confirmed', 'packed', 'assigned', 'picked_up', 'out_for_delivery'].includes(order.cancellationPreviousStatus)
    ? order.cancellationPreviousStatus
    : 'placed';
  const requested = (order.items || []).map((item) => ({ product: item.product, quantity: Number(item.quantity || 0) }));
  await reserveStock(requested);
  order.orderStatus = restoreStatus;
  order.uncancelledAt = new Date();
  order.statusHistory.push({ status: restoreStatus, timestamp: new Date(), updatedBy: req.user.id, note: `Order restored from Cancelled to ${restoreStatus}` });
  order.cancellationReason = undefined;
  await order.save();
  await syncCustomerOutstanding(order.customer);
  await order.populate([
    { path: 'customer', select: 'name ownerName shopName email phone isUrban shopImage registeredLocation openingCredit creditLimit outstandingBalance' },
    { path: 'deliveryPartner', select: 'name email phone deliveryProfile' },
    { path: 'statusHistory.updatedBy', select: 'name email phone role' }
  ]);
  res.json({ success: true, data: order });
});

export const getOrderQuotationPdf = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('customer', 'name ownerName shopName email phone');
  if (!order) { res.status(404); throw new Error('Order not found'); }
  if (req.user.role === 'customer' && String(order.customer?._id || order.customer) !== req.user.id) {
    res.status(403); throw new Error('Not authorized to view this quotation');
  }
  const buffer = generateQuotationPdfBuffer({ quotationNumber: `QT-${order.orderNumber}`, order, customer: order.customer });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${order.orderNumber}-quotation.pdf"`);
  res.send(buffer);
});
