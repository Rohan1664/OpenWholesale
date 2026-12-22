import asyncHandler from 'express-async-handler';
import crypto from 'crypto';
import User from '../models/User.js';
import Address from '../models/Address.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import cloudinary from '../config/cloudinary.js';
import { uploadImageToCloudinary } from '../services/imageUploadService.js';
import { uploadDocumentToCloudinary, destroyStoredDocument } from '../services/documentUploadService.js';
import { calculateCustomerReceivable, calculateOpeningCreditRemaining, syncCustomerReceivable } from '../services/receivableService.js';

const json = (v, d) => {
  if (v == null || v === '') return d;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return d; }
};
const bool = (v, d) => v == null || v === '' ? d : (typeof v === 'boolean' ? v : ['true', '1', 'yes', 'on'].includes(String(v).toLowerCase()));
const contacts = (v) => (Array.isArray(json(v, [])) ? json(v, []) : [])
  .map((x) => ({
    name: String(x?.name || '').trim(),
    email: String(x?.email || '').trim().toLowerCase(),
    phone: String(x?.phone || '').trim()
  }))
  .filter((x) => x.name);

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const UPI_RE = /^[A-Z0-9._-]{2,}@[A-Z0-9.-]{2,}$/i;

const refundPreference = (b, existing = {}) => {
  const nested = json(b.refundPreference, {}) || {};
  const preferredMethod = String(
    b.refundMethod ?? nested.preferredMethod ?? existing.preferredMethod ?? 'cash'
  ).trim().toLowerCase();
  if (!['cash', 'upi', 'bank_transfer'].includes(preferredMethod)) throw new Error('Invalid refund payment method');

  const value = {
    preferredMethod,
    upiId: String(b.refundUpiId ?? nested.upiId ?? existing.upiId ?? '').trim(),
    accountHolderName: String(b.refundAccountHolderName ?? nested.accountHolderName ?? existing.accountHolderName ?? '').trim(),
    bankName: String(b.refundBankName ?? nested.bankName ?? existing.bankName ?? '').trim(),
    accountNumber: String(b.refundAccountNumber ?? nested.accountNumber ?? existing.accountNumber ?? '').replace(/\s+/g, '').trim(),
    ifscCode: String(b.refundIfscCode ?? nested.ifscCode ?? existing.ifscCode ?? '').replace(/\s+/g, '').trim().toUpperCase(),
    branchName: String(b.refundBranchName ?? nested.branchName ?? existing.branchName ?? '').trim()
  };

  if (preferredMethod === 'upi') {
    if (!value.upiId || !UPI_RE.test(value.upiId)) throw new Error('Please provide a valid UPI ID');
  }
  if (preferredMethod === 'bank_transfer') {
    if (!value.accountHolderName || !value.accountNumber || !value.ifscCode || !value.bankName || !value.branchName) {
      throw new Error('Account holder, account number, verified IFSC, bank and branch are required for bank transfer refunds');
    }
    if (!IFSC_RE.test(value.ifscCode)) throw new Error('Please provide a valid IFSC code');
  }
  return value;
};

const location = (b, e = {}) => {
  const n = json(b.registeredLocation, {}) || {};
  const lr = b.latitude ?? n.latitude ?? e.latitude;
  const gr = b.longitude ?? n.longitude ?? e.longitude;
  const lat = lr === '' || lr == null ? undefined : Number(lr);
  const lng = gr === '' || gr == null ? undefined : Number(gr);
  if (lat !== undefined && (!Number.isFinite(lat) || lat < -90 || lat > 90)) throw new Error('Latitude must be between -90 and 90');
  if (lng !== undefined && (!Number.isFinite(lng) || lng < -180 || lng > 180)) throw new Error('Longitude must be between -180 and 180');
  return {
    latitude: lat,
    longitude: lng,
    address: String(b.locationAddress ?? n.address ?? e.address ?? '').trim(),
    district: String(b.district ?? n.district ?? e.district ?? 'Demo City').trim() || 'Demo City',
    state: String(b.state ?? n.state ?? e.state ?? 'Demo State').trim() || 'Demo State',
    capturedAt: lat !== undefined && lng !== undefined ? new Date() : e.capturedAt,
    serviceAreaChecked: false,
    serviceEligible: null
  };
};

const customerFields = (b, u = null) => {
  const owner = String(b.ownerName ?? b.name ?? u?.ownerName ?? u?.name ?? '').trim();
  const gstin = String(b.gstin ?? u?.gstin ?? '').replace(/\s+/g, '').trim().toUpperCase();
  if (gstin && !GSTIN_RE.test(gstin)) throw new Error('Please provide a valid 15-character GSTIN');
  return {
    name: owner,
    ownerName: owner,
    shopName: String(b.shopName ?? u?.shopName ?? '').trim(),
    contactPersons: b.contactPersons !== undefined ? contacts(b.contactPersons) : (u?.contactPersons || []),
    gstin,
    refundPreference: refundPreference(b, u?.refundPreference || {}),
    isUrban: bool(b.isUrban, u?.isUrban ?? false),
    openingCredit: b.openingCredit !== undefined ? Math.max(0, Number(b.openingCredit) || 0) : Number(u?.openingCredit || 0),
    creditLimit: b.creditLimit !== undefined ? Math.max(0, Number(b.creditLimit) || 0) : Number(u?.creditLimit || 0),
    registeredLocation: location(b, u?.registeredLocation || {})
  };
};

const deliveryFields = (b, u = null) => {
  const existing = u?.deliveryProfile || {};
  return {
    address: String(b.address ?? b.deliveryAddress ?? existing.address ?? '').trim(),
    panNumber: String(b.panNumber ?? b.pan ?? existing.panNumber ?? '').trim().toUpperCase(),
    aadhaarNumber: String(b.aadhaarNumber ?? b.aadharNumber ?? existing.aadhaarNumber ?? '').replace(/\s+/g, '').trim(),
    aadhaarPhoto: existing.aadhaarPhoto || {},
    panPhoto: existing.panPhoto || {},
    licencePhoto: existing.licencePhoto || {}
  };
};

const fileFromFields = (req, field) => req.files?.[field]?.[0] || null;

const uploadDeliveryFiles = async (req, profile, existing = {}) => {
  const mapping = [
    ['aadhaarPhoto', 'aadhaarPhoto'],
    ['panPhoto', 'panPhoto'],
    ['licencePhoto', 'licencePhoto']
  ];
  for (const [field, key] of mapping) {
    const file = fileFromFields(req, field);
    if (!file) continue;
    const old = existing?.[key];
    const result = await uploadDocumentToCloudinary(file, 'OpenWholesale/delivery-partners');
    if (old?.public_id) await destroyStoredDocument(old);
    profile[key] = result;
  }
  return profile;
};

export const getUserProfile = asyncHandler(async (req, res) => res.json({ success: true, data: await User.findById(req.user.id).select('-password').populate('addresses') }));

export const updateUserProfile = asyncHandler(async (req, res) => {
  const u = await User.findById(req.user.id);
  if (!u) { res.status(404); throw new Error('User not found'); }
  if (u.role === 'customer') {
    Object.assign(u, customerFields(req.body, u));
    // Customers may keep updating their own mobile number through the existing profile flow.
    u.phone = req.body.phone || u.phone;
  } else if (u.role === 'delivery') {
    // Partner-controlled fields. Mobile number and Aadhaar are intentionally immutable here.
    if (req.body.name !== undefined) u.name = String(req.body.name || '').trim() || u.name;
    if (req.body.email !== undefined) u.email = String(req.body.email || '').trim().toLowerCase() || u.email;
    const existing = u.deliveryProfile || {};
    u.deliveryProfile = {
      ...existing,
      address: req.body.address !== undefined ? String(req.body.address || '').trim() : (existing.address || ''),
      panNumber: req.body.panNumber !== undefined ? String(req.body.panNumber || '').trim().toUpperCase() : (existing.panNumber || ''),
      aadhaarNumber: existing.aadhaarNumber || ''
    };
  } else if (req.body.name) {
    u.name = req.body.name;
  }
  u.avatar = req.body.avatar || u.avatar;
  await u.save();
  if (u.role === 'customer') await syncCustomerReceivable(u._id);
  res.json({ success: true, data: await User.findById(u._id).select('-password') });
});

export const lookupIfsc = asyncHandler(async (req, res) => {
  const ifsc = String(req.params.ifsc || '').replace(/\s+/g, '').toUpperCase();
  if (!IFSC_RE.test(ifsc)) { res.status(400); throw new Error('Invalid IFSC code format'); }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(`https://ifsc.razorpay.com/${encodeURIComponent(ifsc)}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });
    if (response.status === 404) { res.status(404); throw new Error('IFSC code not found'); }
    if (!response.ok) { res.status(502); throw new Error('Unable to validate IFSC right now'); }
    const data = await response.json();
    return res.json({
      success: true,
      data: {
        ifsc: data.IFSC || ifsc,
        bankName: data.BANK || '',
        branchName: data.BRANCH || '',
        address: data.ADDRESS || '',
        city: data.CITY || data.CENTRE || '',
        district: data.DISTRICT || '',
        state: data.STATE || ''
      }
    });
  } catch (error) {
    if (error?.name === 'AbortError') { res.status(504); throw new Error('IFSC validation timed out'); }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
});

export const getAddresses = asyncHandler(async (req, res) => res.json({ success: true, data: await Address.find({ user: req.user.id }) }));
export const addAddress = asyncHandler(async (req, res) => { const a = await Address.create({ ...req.body, user: req.user.id }); if (await Address.countDocuments({ user: req.user.id }) === 1) { a.isDefault = true; await a.save(); } res.status(201).json({ success: true, data: a }); });
export const updateAddress = asyncHandler(async (req, res) => { let a = await Address.findById(req.params.id); if (!a) { res.status(404); throw new Error('Address not found'); } if (a.user.toString() !== req.user.id) { res.status(403); throw new Error('Not authorized to update this address'); } a = await Address.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }); res.json({ success: true, data: a }); });
export const deleteAddress = asyncHandler(async (req, res) => { const a = await Address.findById(req.params.id); if (!a) { res.status(404); throw new Error('Address not found'); } if (a.user.toString() !== req.user.id) { res.status(403); throw new Error('Not authorized to delete this address'); } await a.deleteOne(); res.json({ success: true, message: 'Address deleted successfully' }); });
export const setDefaultAddress = asyncHandler(async (req, res) => { const a = await Address.findById(req.params.id); if (!a) { res.status(404); throw new Error('Address not found'); } if (a.user.toString() !== req.user.id) { res.status(403); throw new Error('Not authorized'); } await Address.updateMany({ user: req.user.id }, { isDefault: false }); a.isDefault = true; await a.save(); res.json({ success: true, data: a }); });

export const createUser = asyncHandler(async (req, res) => {
  const { email, phone } = req.body;
  const requestedRole = req.body.role || 'customer';
  // Delivery partners may create customers, but cannot create/elevate admin or delivery accounts.
  const role = req.user?.role === 'delivery' ? 'customer' : requestedRole;
  const c = customerFields(req.body);
  const name = role === 'customer' ? c.ownerName : String(req.body.name || '').trim();
  if (!name || !email || !phone) { res.status(400); throw new Error('Owner/name, email and phone are required'); }
  if (role === 'customer' && !c.shopName) { res.status(400); throw new Error('Shop name is required for customers'); }
  if (!['customer', 'admin', 'delivery'].includes(role)) { res.status(400); throw new Error('Invalid user role'); }
  if (await User.findOne({ $or: [{ email: String(email).toLowerCase() }, { phone }] })) { res.status(400); throw new Error('A user with this email or phone already exists'); }

  if (role === 'delivery') {
    const profile = deliveryFields(req.body);
    if (!profile.address || !profile.panNumber || !profile.aadhaarNumber) { res.status(400); throw new Error('Address, PAN number and Aadhaar number are required for delivery partners'); }
    if (!fileFromFields(req, 'aadhaarPhoto') || !fileFromFields(req, 'panPhoto') || !fileFromFields(req, 'licencePhoto')) { res.status(400); throw new Error('Aadhaar, PAN and licence photos are required for delivery partners'); }
  }

  const temporaryPassword = req.body.password || crypto.randomBytes(9).toString('base64url');
  const d = { name, email, phone, password: temporaryPassword, role, isActive: bool(req.body.isActive, true) };
  if (role === 'customer') Object.assign(d, c);
  if (role === 'delivery') {
    d.deliveryProfile = await uploadDeliveryFiles(req, deliveryFields(req.body), {});
  }
  if (req.file) {
    const r = await uploadImageToCloudinary(req.file.buffer, 'OpenWholesale/shops');
    d.shopImage = { url: r.url, public_id: r.public_id };
  }
  const u = await User.create(d);
  if (role === 'customer') await syncCustomerReceivable(u._id);
  const safe = await User.findById(u._id).select('-password');
  res.status(201).json({ success: true, data: safe, ...(req.body.password ? {} : { temporaryPassword }) });
});

export const getAllUsers = asyncHandler(async (req, res) => {
  const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 20, 1), 100);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const f = {};
  if (req.user.role === 'delivery') f.role = 'customer';
  else if (req.query.role) f.role = req.query.role;
  if (req.query.isActive !== undefined && req.query.isActive !== '') f.isActive = bool(req.query.isActive, true);
  if (req.query.isUrban !== undefined && req.query.isUrban !== '') f.isUrban = bool(req.query.isUrban, false);
  if (req.query.locationStatus === 'captured') { f['registeredLocation.latitude'] = { $ne: null }; f['registeredLocation.longitude'] = { $ne: null }; }
  else if (req.query.locationStatus === 'missing') f.$or = [{ 'registeredLocation.latitude': { $exists: false } }, { 'registeredLocation.longitude': { $exists: false } }];

  if (req.query.role === 'delivery' && req.query.documentStatus) {
    const fields = ['deliveryProfile.aadhaarPhoto.url', 'deliveryProfile.panPhoto.url', 'deliveryProfile.licencePhoto.url'];
    if (req.query.documentStatus === 'complete') fields.forEach((key) => { f[key] = { $nin: [null, ''] }; });
    if (req.query.documentStatus === 'missing') f.$or = fields.map((key) => ({ [key]: { $in: [null, ''] } }));
  }

  const q = String(req.query.search || '').trim();
  if (q) {
    const so = [
      'name', 'ownerName', 'shopName', 'email', 'phone', 'gstin',
      'contactPersons.name', 'contactPersons.email', 'contactPersons.phone',
      'deliveryProfile.address', 'deliveryProfile.panNumber', 'deliveryProfile.aadhaarNumber'
    ].map((k) => ({ [k]: { $regex: q, $options: 'i' } }));
    if (f.$or) { f.$and = [{ $or: f.$or }, { $or: so }]; delete f.$or; } else f.$or = so;
  }

  const allowed = new Set(['createdAt', 'updatedAt', 'name', 'ownerName', 'shopName', 'email', 'phone', 'totalOrders', 'totalSpent', 'openingCredit', 'outstandingBalance', 'creditLimit']);
  const sf = allowed.has(req.query.sortBy) ? req.query.sortBy : 'createdAt';
  const dir = String(req.query.sortOrder || 'desc').toLowerCase() === 'asc' ? 1 : -1;
  const [count, users] = await Promise.all([
    User.countDocuments(f),
    User.find(f).select('-password').sort({ [sf]: dir }).limit(pageSize).skip(pageSize * (page - 1)).lean()
  ]);

  // Customer list must never depend on a stale cached outstandingBalance.
  // Credits = Opening Credit + unpaid balance of DELIVERED orders only.
  const customerIds = users.filter((user) => user.role === 'customer').map((user) => user._id);
  if (customerIds.length) {
    const receivables = await Order.aggregate([
      { $match: { customer: { $in: customerIds }, orderStatus: 'delivered' } },
      {
        $lookup: {
          from: 'payments',
          let: { orderId: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$order', '$$orderId'] }, paymentStatus: { $in: ['completed', 'refunded'] } } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
          ],
          as: 'ledgerPayments'
        }
      },
      {
        $project: {
          customer: 1,
          balance: {
            $max: [0, { $subtract: [{ $ifNull: ['$totalAmount', 0] }, { $ifNull: [{ $arrayElemAt: ['$ledgerPayments.total', 0] }, 0] }] }]
          }
        }
      },
      { $group: { _id: '$customer', amount: { $sum: '$balance' } } }
    ]);
    const creditPayments = await Payment.aggregate([
      { $match: { customer: { $in: customerIds }, paymentType: 'credit', paymentStatus: 'completed' } },
      { $group: { _id: '$customer', amount: { $sum: '$amount' } } }
    ]);
    const receivableMap = new Map(receivables.map((row) => [String(row._id), Number(row.amount || 0)]));
    const creditPaymentMap = new Map(creditPayments.map((row) => [String(row._id), Number(row.amount || 0)]));
    const cacheUpdates = [];
    for (const user of users) {
      if (user.role !== 'customer') continue;
      const openingCreditRemaining = Math.max(0, Number(user.openingCredit || 0) - Number(creditPaymentMap.get(String(user._id)) || 0));
      const liveCredit = Math.round((openingCreditRemaining + Number(receivableMap.get(String(user._id)) || 0) + Number.EPSILON) * 100) / 100;
      user.outstandingBalance = liveCredit;
      user.openingCreditRemaining = Math.round((openingCreditRemaining + Number.EPSILON) * 100) / 100;
      cacheUpdates.push({
        updateOne: { filter: { _id: user._id }, update: { $set: { outstandingBalance: liveCredit } } }
      });
    }
    if (cacheUpdates.length) User.bulkWrite(cacheUpdates, { ordered: false }).catch(() => {});
  }

  res.json({ success: true, data: { users, page, pageSize, pages: Math.max(1, Math.ceil(count / pageSize)), total: count } });
});

export const getUserById = asyncHandler(async (req, res) => {
  let u = await User.findById(req.params.id).select('-password').populate('addresses');
  if (!u) { res.status(404); throw new Error('User not found'); }
  if (req.user.role === 'delivery' && u.role !== 'customer') {
    res.status(403); throw new Error('Delivery partners can only view customer records');
  }
  if (u.role === 'customer') {
    await syncCustomerReceivable(u._id);
    u = await User.findById(req.params.id).select('-password').populate('addresses');
  }
  res.json({ success: true, data: u });
});

export const getCustomerSummary = asyncHandler(async (req, res) => {
  const customer = await User.findOne({ _id: req.params.id, role: 'customer' }).select('-password').populate('addresses');
  if (!customer) { res.status(404); throw new Error('Customer not found'); }
  const since = new Date();
  since.setDate(since.getDate() - 30);

  const [receivableAgg, orderAgg, paymentAgg, orderCount, liveReceivable, openingCreditRemaining] = await Promise.all([
    Order.aggregate([
      { $match: { customer: customer._id, orderType: { $ne: 'refund' }, orderStatus: 'delivered', remainingAmount: { $gt: 0 } } },
      { $group: { _id: null, amount: { $sum: '$remainingAmount' }, count: { $sum: 1 } } }
    ]),
    Order.aggregate([
      { $match: { customer: customer._id, orderType: { $ne: 'refund' }, createdAt: { $gte: since }, orderStatus: { $nin: ['cancelled', 'refunded'] } } },
      { $group: { _id: null, amount: { $sum: '$totalAmount' }, count: { $sum: 1 } } }
    ]),
    Payment.aggregate([
      { $match: { customer: customer._id, paymentStatus: { $in: ['completed', 'refunded'] }, collectionDate: { $gte: since } } },
      { $group: { _id: null, amount: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]),
    Order.countDocuments({ customer: customer._id, orderType: { $ne: 'refund' } }),
    calculateCustomerReceivable(customer._id),
    calculateOpeningCreditRemaining(customer._id)
  ]);

  const receivable = receivableAgg[0] || { amount: 0, count: 0 };
  const orders30 = orderAgg[0] || { amount: 0, count: 0 };
  const payments30 = paymentAgg[0] || { amount: 0, count: 0 };
  await User.findByIdAndUpdate(customer._id, { outstandingBalance: liveReceivable });
  customer.outstandingBalance = liveReceivable;
  res.json({
    success: true,
    data: {
      customer,
      stats: {
        openingCredit: Number(customer.openingCredit || 0),
        openingCreditRemaining,
        creditLimit: Number(customer.creditLimit || 0),
        unlimitedCredit: Number(customer.creditLimit || 0) <= 0,
        receivable: liveReceivable,
        receivableOrders: Number(receivable.count || 0),
        last30DaysOrders: Number(orders30.count || 0),
        last30DaysOrderValue: Number(orders30.amount || 0),
        last30DaysPayments: Number(payments30.amount || 0),
        last30DaysPaymentCount: Number(payments30.count || 0),
        allTimeOrders: orderCount
      }
    }
  });
});


export const getCustomerStatement = asyncHandler(async (req, res) => {
  const customer = await User.findOne({ _id: req.params.id, role: 'customer' }).select('-password');
  if (!customer) { res.status(404); throw new Error('Customer not found'); }

  const page = Math.max(Number(req.query.page) || 1, 1);
  const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 20, 1), 100);
  let from = req.query.dateFrom ? new Date(req.query.dateFrom) : null;
  let to = req.query.dateTo ? new Date(req.query.dateTo) : null;
  if (req.query.year && /^\d{4}$/.test(String(req.query.year))) {
    const y = Number(req.query.year);
    from = new Date(`${y}-01-01T00:00:00.000Z`);
    to = new Date(`${y}-12-31T23:59:59.999Z`);
  }
  if (to) to.setHours(23, 59, 59, 999);

  // Delivered orders create receivable. Fully-refunded orders remain in the
  // statement for audit history, even though their final invoice value is zero.
  const statementOrders = await Order.find({
    customer: customer._id,
    orderType: { $ne: 'refund' },
    orderStatus: { $in: ['delivered', 'refunded'] },
    ...(to ? { createdAt: { $lte: to } } : {})
  }).select('orderNumber totalAmount deliveredAt createdAt items createdBy statusHistory')
    .populate('createdBy', 'name role')
    .populate('statusHistory.updatedBy', 'name role')
    .lean();

  const payments = await Payment.find({
    customer: customer._id,
    paymentStatus: { $in: ['completed', 'refunded'] },
    ...(to ? { collectionDate: { $lte: to } } : {})
  }).populate('order', 'orderNumber orderStatus deliveredAt')
    .populate('createdBy', 'name role')
    .populate('collectedBy', 'name role')
    .select('receiptNumber order paymentType ledgerSide amount paymentMethod paymentStatus collectionDate notes transactionId upiReference createdBy collectedBy')
    .lean();

  const relevantPayments = payments.filter((payment) =>
    payment.paymentType === 'credit' || ['delivered', 'refunded'].includes(payment.order?.orderStatus)
  );
  const isRefund = (payment) => payment.paymentType === 'refund' || payment.ledgerSide === 'debit' || Number(payment.amount || 0) < 0;
  const openingBase = Number(customer.openingCredit || 0);
  const beforeFromOrders = from ? statementOrders.filter((order) => new Date(order.deliveredAt || order.createdAt) < from) : [];
  const beforeFromPayments = from ? relevantPayments.filter((payment) => new Date(payment.collectionDate) < from) : [];
  const priorDebit = beforeFromPayments.filter(isRefund).reduce((sum, payment) => sum + Math.abs(Number(payment.amount || 0)), 0);
  const priorCredit = beforeFromPayments.filter((payment) => !isRefund(payment)).reduce((sum, payment) => sum + Math.abs(Number(payment.amount || 0)), 0);
  const openingBalance = Number((openingBase
    + beforeFromOrders.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0)
    + priorDebit
    - priorCredit).toFixed(2));

  const rows = [];
  for (const order of statementOrders) {
    const date = new Date(order.deliveredAt || order.createdAt);
    if (from && date < from) continue;
    const creator = order.createdBy || order.statusHistory?.[0]?.updatedBy || null;
    rows.push({
      _id: `order-${order._id}`,
      date,
      type: 'invoice',
      transaction: 'Order / Invoice',
      transactionNo: order.orderNumber,
      reference: `${order.items?.length || 0} product${order.items?.length === 1 ? '' : 's'} ordered`,
      debit: Number(order.totalAmount || 0),
      credit: 0,
      orderId: order._id,
      madeBy: creator ? { name: creator.name, role: creator.role } : null
    });
  }
  for (const payment of relevantPayments) {
    const date = new Date(payment.collectionDate);
    if (from && date < from) continue;
    const paymentMaker = payment.createdBy || payment.collectedBy || null;
    const refund = isRefund(payment);
    const amount = Math.abs(Number(payment.amount || 0));
    const creditPayment = payment.paymentType === 'credit';
    rows.push({
      _id: `payment-${payment._id}`,
      date,
      type: refund ? 'refund' : creditPayment ? 'credit_payment' : 'payment',
      transaction: refund ? 'Return Refund' : creditPayment ? 'Credit Payment' : 'Payment',
      transactionNo: payment.receiptNumber || payment._id,
      reference: refund
        ? `Refund for ${payment.order?.orderNumber || 'returned product'}${payment.upiReference || payment.transactionId ? ` • ${payment.upiReference || payment.transactionId}` : ''}`
        : creditPayment
          ? `Payment against opening credit${payment.upiReference || payment.transactionId ? ` • ${payment.upiReference || payment.transactionId}` : ''}`
          : `Payment against ${payment.order?.orderNumber || 'order'}${payment.upiReference || payment.transactionId ? ` • ${payment.upiReference || payment.transactionId}` : ''}`,
      debit: refund ? amount : 0,
      credit: refund ? 0 : amount,
      paymentId: payment._id,
      orderId: payment.order?._id,
      madeBy: paymentMaker ? { name: paymentMaker.name, role: paymentMaker.role } : null
    });
  }

  rows.sort((a, b) => new Date(a.date) - new Date(b.date) || a.type.localeCompare(b.type));
  let runningBalance = openingBalance;
  const withBalance = rows.map((row) => {
    runningBalance = Number((runningBalance + Number(row.debit || 0) - Number(row.credit || 0)).toFixed(2));
    return { ...row, receivableBalance: runningBalance };
  });

  const total = withBalance.length;
  const paged = withBalance.slice((page - 1) * pageSize, page * pageSize);
  res.json({
    success: true,
    data: {
      openingBalance,
      openingCredit: Number(customer.openingCredit || 0),
      openingCreditRemaining: await calculateOpeningCreditRemaining(customer._id),
      creditLimit: Number(customer.creditLimit || 0),
      unlimitedCredit: Number(customer.creditLimit || 0) <= 0,
      currentBalance: runningBalance,
      transactions: paged,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
      total
    }
  });
});


export const getDeliveryPartnerSummary = asyncHandler(async (req, res) => {
  const partner = await User.findOne({ _id: req.params.id, role: 'delivery' }).select('-password');
  if (!partner) { res.status(404); throw new Error('Delivery partner not found'); }

  const orders = await Order.find({ deliveryPartner: partner._id, orderType: { $ne: 'refund' } })
    .populate('customer', 'name ownerName shopName phone')
    .sort('-createdAt')
    .lean();
  const orderIds = orders.map((order) => order._id);
  const payments = await Payment.find({
    $or: [
      ...(orderIds.length ? [{ order: { $in: orderIds } }] : []),
      { order: null, paymentType: 'credit', createdBy: partner._id }
    ]
  })
    .populate('order', 'orderNumber')
    .populate('customer', 'name ownerName shopName phone')
    .sort('-collectionDate')
    .lean();

  const completedOrders = orders.filter((order) => order.orderStatus === 'delivered').length;
  const totalCollected = payments
    .filter((payment) => payment.paymentStatus === 'completed')
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

  res.json({
    success: true,
    data: {
      partner,
      stats: {
        assignedOrders: orders.length,
        completedOrders,
        pendingOrders: orders.length - completedOrders,
        totalCollected: Number(totalCollected.toFixed(2)),
        paymentCount: payments.length
      }
    }
  });
});

export const updateUser = asyncHandler(async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u) { res.status(404); throw new Error('User not found'); }

  if (req.user.role === 'delivery' && u.role !== 'customer') {
    res.status(403); throw new Error('Delivery partners can only edit customer records');
  }

  // Partners cannot change a customer's role. Admin keeps the existing role-management behavior.
  const nextRole = req.user.role === 'delivery' ? u.role : (req.body.role || u.role);
  if (u.role === 'customer' || nextRole === 'customer') Object.assign(u, customerFields(req.body, u));
  else if (req.body.name) u.name = req.body.name;

  if (nextRole === 'delivery') {
    const nextProfile = deliveryFields(req.body, u);
    // Existing/legacy partner records may be incomplete; allow partial edits and preserve stored values.
    u.deliveryProfile = await uploadDeliveryFiles(req, nextProfile, u.deliveryProfile || {});
  }
  if (req.body.email) u.email = req.body.email;
  if (req.body.phone) u.phone = req.body.phone;
  if (req.user.role === 'admin' && req.body.role) u.role = req.body.role;
  if (req.body.isActive !== undefined) u.isActive = bool(req.body.isActive, u.isActive);
  if (req.body.outstandingBalance !== undefined) u.outstandingBalance = Number(req.body.outstandingBalance);
  if (req.body.password) u.password = req.body.password;
  if (req.file) {
    const r = await uploadImageToCloudinary(req.file.buffer, 'OpenWholesale/shops');
    if (u.shopImage?.public_id) await cloudinary.uploader.destroy(u.shopImage.public_id);
    u.shopImage = { url: r.url, public_id: r.public_id };
  }
  await u.save();
  if (u.role === 'customer') await syncCustomerReceivable(u._id);
  res.json({ success: true, data: await User.findById(u._id).select('-password') });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u) { res.status(404); throw new Error('User not found'); }
  if (u.shopImage?.public_id) await cloudinary.uploader.destroy(u.shopImage.public_id);
  for (const key of ['aadhaarPhoto', 'panPhoto', 'licencePhoto']) {
    const document = u.deliveryProfile?.[key];
    if (document?.public_id) await destroyStoredDocument(document);
  }
  await u.deleteOne();
  res.json({ success: true, message: 'User deleted successfully' });
});
