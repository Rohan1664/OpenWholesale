import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Category from '../models/Category.js';
import Coupon from '../models/Coupon.js';
import Banner from '../models/Banner.js';
import Invoice from '../models/Invoice.js';
import Settings from '../models/Settings.js';
import cloudinary from '../config/cloudinary.js';
import { uploadImageToCloudinary } from '../services/imageUploadService.js';

const dashboardCache = new Map();
const DASHBOARD_CACHE_MS = 20 * 1000;

// @desc    Get dashboard statistics
// @route   GET /api/admin/dashboard
// @access  Admin
export const getDashboardStats = asyncHandler(async (req, res) => {
  const TIMEZONE = 'Asia/Kolkata';
  const pad = (value) => String(value).padStart(2, '0');
  const istDateKey = (date = new Date()) => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(date);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
  };

  const now = new Date();
  const todayKey = istDateKey(now);
  const todayStart = new Date(`${todayKey}T00:00:00+05:30`);
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

  const period = ['week', 'month', 'year'].includes(String(req.query.period))
    ? String(req.query.period)
    : 'week';

  let rangeStart;
  let rangeEnd;
  let selectedMonth = String(req.query.month || '').match(/^\d{4}-\d{2}$/)?.[0] || todayKey.slice(0, 7);
  let selectedYear = Number(req.query.year) || Number(todayKey.slice(0, 4));

  if (period === 'month') {
    const [year, month] = selectedMonth.split('-').map(Number);
    rangeStart = new Date(`${year}-${pad(month)}-01T00:00:00+05:30`);
    const nextYear = month === 12 ? year + 1 : year;
    const nextMonth = month === 12 ? 1 : month + 1;
    rangeEnd = new Date(`${nextYear}-${pad(nextMonth)}-01T00:00:00+05:30`);
  } else if (period === 'year') {
    selectedYear = Math.min(Math.max(selectedYear, 2000), 2100);
    rangeStart = new Date(`${selectedYear}-01-01T00:00:00+05:30`);
    rangeEnd = new Date(`${selectedYear + 1}-01-01T00:00:00+05:30`);
  } else {
    rangeEnd = todayEnd;
    rangeStart = new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000);
  }

  const validOrderMatch = { orderType: { $ne: 'refund' }, orderStatus: { $nin: ['cancelled', 'returned', 'refunded'] } };
  const pendingStatuses = ['placed', 'confirmed', 'packed', 'assigned', 'picked_up', 'out_for_delivery'];
  const operationalPendingMatch = {
    $or: [
      { orderType: { $ne: 'refund' }, orderStatus: { $in: pendingStatuses } },
      { orderType: 'refund', 'refundMeta.status': { $nin: ['refunded', 'cancelled'] } }
    ]
  };
  const delayedCondition = {
    $or: [
      { expectedShipmentDate: { $lt: now } },
      {
        $and: [
          { $or: [{ expectedShipmentDate: { $exists: false } }, { expectedShipmentDate: null }] },
          { createdAt: { $lt: new Date(now.getTime() - 48 * 60 * 60 * 1000) } }
        ]
      }
    ]
  };
  const delayedOperationalMatch = { $and: [operationalPendingMatch, delayedCondition] };
  const rangeOrderMatch = {
    ...validOrderMatch,
    createdAt: { $gte: rangeStart, $lt: rangeEnd }
  };

  const cacheKey = `ops-v3:${period}:${selectedMonth}:${selectedYear}`;
  const cachedDashboard = dashboardCache.get(cacheKey);
  if (cachedDashboard && cachedDashboard.expiresAt > Date.now()) {
    return res.json(cachedDashboard.payload);
  }
  if (cachedDashboard) dashboardCache.delete(cacheKey);

  const groupId = period === 'year'
    ? { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: TIMEZONE } }
    : { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TIMEZONE } };

  const [
    totalRevenueAgg,
    totalOrders,
    totalCustomers,
    totalProducts,
    totalDeliveryPartners,
    receivableAgg,
    openingCreditAgg,
    delayedOrders,
    pendingOrdersCount,
    outOfStockProducts,
    todayOrdersCount,
    trendRaw,
    categorySalesRaw,
    categories,
    topCustomers,
    topProducts,
    todayOrders,
    recentOrders,
    pendingOrders
  ] = await Promise.all([
    Order.aggregate([
      { $match: validOrderMatch },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]),
    Order.countDocuments({ orderType: { $ne: 'refund' } }),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments({ isActive: { $ne: false } }),
    User.countDocuments({ role: 'delivery', isActive: { $ne: false } }),
    Order.aggregate([
      { $match: { orderType: { $ne: 'refund' }, orderStatus: 'delivered', remainingAmount: { $gt: 0 } } },
      { $group: { _id: null, amount: { $sum: '$remainingAmount' }, orders: { $sum: 1 } } }
    ]),
    User.aggregate([
      { $match: { role: 'customer', isActive: { $ne: false }, openingCredit: { $gt: 0 } } },
      { $group: { _id: null, amount: { $sum: '$openingCredit' }, customers: { $sum: 1 } } }
    ]),
    Order.countDocuments(delayedOperationalMatch),
    Order.countDocuments(operationalPendingMatch),
    Product.countDocuments({ stock: { $lte: 0 }, isActive: { $ne: false } }),
    Order.countDocuments({ orderType: { $ne: 'refund' }, createdAt: { $gte: todayStart, $lt: todayEnd } }),
    Order.aggregate([
      { $match: rangeOrderMatch },
      { $group: { _id: groupId, revenue: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]),
    Order.aggregate([
      { $match: rangeOrderMatch },
      { $unwind: '$items' },
      { $lookup: { from: 'products', localField: 'items.product', foreignField: '_id', as: 'product' } },
      { $unwind: { path: '$product', preserveNullAndEmptyArrays: false } },
      { $lookup: { from: 'categories', localField: 'product.category', foreignField: '_id', as: 'category' } },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: false } },
      {
        $group: {
          _id: '$category._id',
          name: { $first: '$category.name' },
          sticker: { $first: '$category.sticker' },
          totalSales: { $sum: '$items.totalPrice' },
          totalItems: { $sum: '$items.quantity' },
          orders: { $addToSet: '$_id' }
        }
      },
      { $project: { name: 1, sticker: 1, totalSales: 1, totalItems: 1, orderCount: { $size: '$orders' } } },
      { $sort: { totalSales: -1 } }
    ]),
    Category.find({ isActive: { $ne: false } }).select('name sticker displayOrder').sort({ displayOrder: 1, name: 1 }).lean(),
    Order.aggregate([
      { $match: validOrderMatch },
      {
        $group: {
          _id: '$customer',
          totalOrders: { $sum: 1 },
          totalSpent: { $sum: '$totalAmount' },
          receivable: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$orderStatus', 'delivered'] }, { $gt: ['$remainingAmount', 0] }] },
                '$remainingAmount',
                0
              ]
            }
          }
        }
      },
      { $sort: { totalSpent: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'customer' } },
      { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          totalOrders: 1,
          totalSpent: 1,
          receivable: 1,
          name: '$customer.name',
          ownerName: '$customer.ownerName',
          shopName: '$customer.shopName',
          phone: '$customer.phone',
          shopImage: '$customer.shopImage'
        }
      }
    ]),
    Order.aggregate([
      { $match: validOrderMatch },
      { $unwind: '$items' },
      { $group: { _id: '$items.product', name: { $first: '$items.name' }, totalSold: { $sum: '$items.quantity' }, totalRevenue: { $sum: '$items.totalPrice' } } },
      { $sort: { totalSold: -1, totalRevenue: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'product' } },
      { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          name: { $ifNull: ['$product.name', '$name'] },
          sku: '$product.sku', unit: '$product.unit', stock: '$product.stock', thumbnail: '$product.thumbnail', images: '$product.images',
          totalSold: 1, totalRevenue: 1
        }
      }
    ]),
    Order.find({ orderType: { $ne: 'refund' }, createdAt: { $gte: todayStart, $lt: todayEnd } })
      .select('orderNumber customer totalAmount remainingAmount paymentStatus orderStatus createdAt expectedShipmentDate deliveryDate items')
      .populate('customer', 'name ownerName shopName phone')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Order.find({ orderType: { $ne: 'refund' } })
      .select('orderNumber customer totalAmount remainingAmount paymentStatus orderStatus createdAt expectedShipmentDate deliveryDate items')
      .populate('customer', 'name ownerName shopName phone')
      .sort({ createdAt: -1 })
      .limit(7)
      .lean(),
    Order.find(operationalPendingMatch)
      .select('orderNumber orderType customer totalAmount remainingAmount paymentStatus orderStatus createdAt expectedShipmentDate items refundMeta.status refundMeta.settlementStatus')
      .populate('customer', 'name ownerName shopName phone')
      .sort({ expectedShipmentDate: 1, createdAt: 1 })
      .limit(8)
      .lean()
  ]);

  const trendMap = new Map(trendRaw.map((item) => [item._id, item]));
  const trend = [];
  if (period === 'year') {
    for (let month = 1; month <= 12; month += 1) {
      const key = `${selectedYear}-${pad(month)}`;
      const item = trendMap.get(key);
      trend.push({ key, revenue: item?.revenue || 0, orders: item?.orders || 0 });
    }
  } else if (period === 'month') {
    const [year, month] = selectedMonth.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = `${year}-${pad(month)}-${pad(day)}`;
      const item = trendMap.get(key);
      trend.push({ key, revenue: item?.revenue || 0, orders: item?.orders || 0 });
    }
  } else {
    for (let index = 0; index < 7; index += 1) {
      const key = istDateKey(new Date(rangeStart.getTime() + index * 24 * 60 * 60 * 1000));
      const item = trendMap.get(key);
      trend.push({ key, revenue: item?.revenue || 0, orders: item?.orders || 0 });
    }
  }

  const categoryMap = new Map(categorySalesRaw.map((item) => [String(item._id), item]));
  const salesByCategory = categories
    .map((category) => {
      const sale = categoryMap.get(String(category._id));
      return {
        _id: category._id,
        name: category.name,
        sticker: category.sticker || '📦',
        totalSales: sale?.totalSales || 0,
        totalItems: sale?.totalItems || 0,
        orderCount: sale?.orderCount || 0
      };
    })
    .sort((a, b) => b.totalSales - a.totalSales || a.name.localeCompare(b.name));

  const rangeRevenue = trend.reduce((sum, item) => sum + item.revenue, 0);
  const rangeOrders = trend.reduce((sum, item) => sum + item.orders, 0);

  const payload = {
    success: true,
    data: {
      stats: {
        totalRevenue: totalRevenueAgg[0]?.total || 0,
        totalOrders,
        totalCustomers,
        totalProducts,
        deliveryPartners: totalDeliveryPartners,
        rangeRevenue,
        rangeOrders
      },
      quickActions: {
        receivableAmount: Number(receivableAgg[0]?.amount || 0) + Number(openingCreditAgg[0]?.amount || 0),
        receivableOrders: receivableAgg[0]?.orders || 0,
        openingCreditAmount: Number(openingCreditAgg[0]?.amount || 0),
        delayedOrders,
        pendingOrders: pendingOrdersCount,
        outOfStockProducts,
        todayOrders: todayOrdersCount
      },
      range: {
        period,
        month: selectedMonth,
        year: selectedYear,
        start: rangeStart,
        end: rangeEnd
      },
      trend,
      salesByCategory,
      topCustomers,
      topProducts,
      todayOrders,
      recentOrders,
      pendingOrders
    }
  };
  dashboardCache.set(cacheKey, { expiresAt: Date.now() + DASHBOARD_CACHE_MS, payload });
  res.setHeader('Cache-Control', 'private, max-age=10');
  return res.json(payload);
});

// @desc    Get sales report
// @route   GET /api/admin/reports/sales
// @access  Admin
export const getSalesReport = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  const start = startDate ? new Date(startDate) : new Date(new Date().setMonth(new Date().getMonth() - 1));
  const end = endDate ? new Date(endDate) : new Date();

  const dailySales = await Order.aggregate([
    {
      $match: {
        orderType: { $ne: 'refund' },
        createdAt: { $gte: start, $lte: end },
        orderStatus: { $nin: ['cancelled', 'refunded'] }
      }
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        totalOrders: { $sum: 1 },
        totalSales: { $sum: '$totalAmount' },
        totalItems: { $sum: { $size: '$items' } }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  res.json({
    success: true,
    data: dailySales
  });
});

// @desc    Get inventory report
// @route   GET /api/admin/reports/inventory
// @access  Admin
export const getInventoryReport = asyncHandler(async (req, res) => {
  const inventory = await Product.find()
    .populate('category', 'name')
    .select('name brand stock price category sku')
    .sort('stock');

  const outOfStock = inventory.filter(p => p.stock === 0);
  const lowStock = inventory.filter(p => p.stock > 0 && p.stock <= 10);
  const inStock = inventory.filter(p => p.stock > 10);

  const inventoryValue = inventory.reduce((sum, p) => sum + (p.stock * p.price), 0);

  res.json({
    success: true,
    data: {
      totalProducts: inventory.length,
      outOfStock: outOfStock.length,
      lowStock: lowStock.length,
      inStock: inStock.length,
      inventoryValue,
      products: inventory
    }
  });
});

// @desc    Get customer report
// @route   GET /api/admin/reports/customers
// @access  Admin
export const getCustomerReport = asyncHandler(async (req, res) => {
  const topCustomers = await Order.aggregate([
    { $match: { orderType: { $ne: 'refund' } } },
    {
      $group: {
        _id: '$customer',
        totalOrders: { $sum: 1 },
        totalSpent: { $sum: '$totalAmount' }
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'customer'
      }
    },
    { $unwind: '$customer' },
    {
      $project: {
        name: '$customer.name',
        email: '$customer.email',
        phone: '$customer.phone',
        totalOrders: 1,
        totalSpent: 1
      }
    },
    { $sort: { totalSpent: -1 } },
    { $limit: 20 }
  ]);

  res.json({
    success: true,
    data: topCustomers
  });
});

// @desc    Manage coupons
// @route   POST /api/admin/coupons
// @access  Admin
export const createCoupon = asyncHandler(async (req, res) => {
  const data = { ...req.body };
  const randomCode = () => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const pick = (n) => Array.from({ length: n }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
    return `${pick(5)}${Math.floor(100 + Math.random() * 900)}${pick(1)}${Math.floor(10 + Math.random() * 90)}`;
  };
  if (!String(data.code || '').trim()) {
    do { data.code = randomCode(); } while (await Coupon.exists({ code: data.code }));
  } else data.code = String(data.code).trim().toUpperCase();
  const coupon = await Coupon.create(data);

  res.status(201).json({
    success: true,
    data: coupon
  });
});

// @desc    Get all coupons
// @route   GET /api/admin/coupons
// @access  Admin
export const getCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find().sort('-createdAt');

  res.json({
    success: true,
    data: coupons
  });
});

// @desc    Update coupon
// @route   PUT /api/admin/coupons/:id
// @access  Admin
export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );

  if (!coupon) {
    res.status(404);
    throw new Error('Coupon not found');
  }

  res.json({
    success: true,
    data: coupon
  });
});

// @desc    Delete coupon
// @route   DELETE /api/admin/coupons/:id
// @access  Admin
export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);

  if (!coupon) {
    res.status(404);
    throw new Error('Coupon not found');
  }

  res.json({
    success: true,
    message: 'Coupon deleted successfully'
  });
});

// @desc    Manage banners
// @route   POST /api/admin/banners
// @access  Admin
export const createBanner = asyncHandler(async (req, res) => {
  const bannerData = { ...req.body };

  if (req.file) {
    const result = await uploadImageToCloudinary(req.file.buffer, 'OpenWholesale/banners');
    bannerData.image = {
      url: result.url,
      public_id: result.public_id
    };
  }

  const banner = await Banner.create(bannerData);

  res.status(201).json({
    success: true,
    message: 'Banner created successfully. Image uploaded to Cloudinary when provided.',
    data: banner
  });
});

// @desc    Get active public banners
// @route   GET /api/admin/public/banners
// @access  Public
export const getPublicBanners = asyncHandler(async (req, res) => {
  const now = new Date()

  const banners = await Banner.find({
    isActive: true,

    $and: [
      {
        $or: [
          { startDate: { $exists: false } },
          { startDate: null },
          { startDate: { $lte: now } },
        ],
      },
      {
        $or: [
          { endDate: { $exists: false } },
          { endDate: null },
          { endDate: { $gte: now } },
        ],
      },
    ],
  }).sort({
    displayOrder: 1,
    createdAt: -1,
  })

  const hindi = String(req.query.lang || req.headers['accept-language'] || '').toLowerCase().startsWith('hi')
  const data = banners.map((banner) => {
    const item = banner.toObject()
    if (hindi) {
      if (item.titleHi) item.title = item.titleHi
      if (item.subtitleHi) item.subtitle = item.subtitleHi
      if (item.buttonTextHi) item.buttonText = item.buttonTextHi
    }
    return item
  })

  res.status(200).json({
    success: true,
    data,
  })
})

// @desc    Get all banners
// @route   GET /api/admin/banners
// @access  Admin
export const getBanners = asyncHandler(async (req, res) => {
  const filter = {};
  const search = String(req.query.search || '').trim();
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { subtitle: { $regex: search, $options: 'i' } },
      { link: { $regex: search, $options: 'i' } }
    ];
  }
  if (req.query.bannerType) filter.bannerType = req.query.bannerType;
  if (req.query.targetDevice) filter.targetDevice = req.query.targetDevice;
  if (req.query.isActive !== undefined && req.query.isActive !== '') {
    filter.isActive = ['true', '1', 'yes'].includes(String(req.query.isActive).toLowerCase());
  }

  const banners = await Banner.find(filter).sort({ displayOrder: 1, createdAt: -1 });
  res.json({ success: true, data: banners });
});

// @desc    Update banner
// @route   PUT /api/admin/banners/:id
// @access  Admin
export const updateBanner = asyncHandler(async (req, res) => {
  let banner = await Banner.findById(req.params.id);

  if (!banner) {
    res.status(404);
    throw new Error('Banner not found');
  }

  if (req.file) {
    // Delete old image
    if (banner.image?.public_id) {
      await cloudinary.uploader.destroy(banner.image.public_id);
    }

    const result = await uploadImageToCloudinary(req.file.buffer, 'OpenWholesale/banners');
    req.body.image = {
      url: result.url,
      public_id: result.public_id
    };
  }

  banner = await Banner.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );

  res.json({
    success: true,
    data: banner
  });
});

// @desc    Delete banner
// @route   DELETE /api/admin/banners/:id
// @access  Admin
export const deleteBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findById(req.params.id);

  if (!banner) {
    res.status(404);
    throw new Error('Banner not found');
  }

  if (banner.image?.public_id) {
    await cloudinary.uploader.destroy(banner.image.public_id);
  }

  await banner.deleteOne();

  res.json({
    success: true,
    message: 'Banner deleted successfully'
  });
});

// @desc    Update settings
// @route   PUT /api/admin/settings
// @access  Admin
export const updateSettings = asyncHandler(async (req, res) => {
  // Only allow real editable settings fields. In particular, never copy the
  // internal `key` field from the request into $set because it is also used by
  // $setOnInsert and MongoDB correctly rejects that conflicting update path.
  const allowedFields = [
    'storeName', 'tagline', 'phone', 'email', 'address', 'upiId', 'gstin',
    'accountHolderName', 'bankName', 'accountNumber', 'ifscCode', 'branchName',
    'deliveryCharge', 'freeDeliveryAbove', 'orderExpectedShipmentDays', 'refundExpectedShipmentDays', 'taxRate', 'taxIncluded',
    'trustedTitle', 'trustedSubtitle', 'buyMoreTitle', 'buyMoreSubtitle'
  ];
  const data = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) data[field] = req.body[field];
  }

  for (const field of ['deliveryCharge', 'freeDeliveryAbove', 'taxRate']) {
    if (data[field] !== undefined) data[field] = Number(data[field]) || 0;
  }
  for (const field of ['orderExpectedShipmentDays', 'refundExpectedShipmentDays']) {
    if (data[field] !== undefined) {
      const value = Number(data[field]);
      if (!Number.isFinite(value) || value < 0 || !Number.isInteger(value)) {
        res.status(400);
        throw new Error(`${field === 'orderExpectedShipmentDays' ? 'Order' : 'Return/refund'} expected shipment days must be a whole number of 0 or more`);
      }
      data[field] = value;
    }
  }
  if (data.taxIncluded !== undefined) data.taxIncluded = ['true', '1', 'yes', true].includes(data.taxIncluded);

  // Normalise payment settings so they render consistently on payment screens.
  for (const field of ['upiId', 'accountHolderName', 'bankName', 'accountNumber', 'ifscCode', 'branchName']) {
    if (data[field] !== undefined) data[field] = String(data[field] || '').trim();
  }
  if (data.ifscCode !== undefined) data.ifscCode = data.ifscCode.toUpperCase();

  const current = await Settings.findOne({ key: 'store' });
  if (req.file) {
    if (current?.qrCode?.public_id) await cloudinary.uploader.destroy(current.qrCode.public_id);
    const result = await uploadImageToCloudinary(req.file.buffer, 'OpenWholesale/settings');
    data.qrCode = { url: result.url, public_id: result.public_id };
  }

  const settings = await Settings.findOneAndUpdate(
    { key: 'store' },
    { $set: data, $setOnInsert: { key: 'store' } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ success: true, message: 'Settings updated successfully', data: settings });
});

// @desc    Get settings
// @route   GET /api/admin/settings and /api/admin/public/settings
export const getSettings = asyncHandler(async (req, res) => {
  const settings = await Settings.findOneAndUpdate(
    { key: 'store' },
    { $setOnInsert: { key: 'store' } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  const value = settings.toObject();
  // The public home/settings endpoint must not leak bank-account information.
  if (req.path.includes('/public/settings')) {
    delete value.accountHolderName;
    delete value.bankName;
    delete value.accountNumber;
    delete value.ifscCode;
    delete value.branchName;
  }

  res.json({ success: true, data: value });
});
