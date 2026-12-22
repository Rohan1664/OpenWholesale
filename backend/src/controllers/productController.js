import asyncHandler from 'express-async-handler';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Unit from '../models/Unit.js';
import cloudinary from '../config/cloudinary.js';
import { uploadImageToCloudinary } from '../services/imageUploadService.js';
import { generateProductId } from '../utils/generateOrderNumber.js';

const normUnit = (value) => String(value || '').trim().toUpperCase();
const num = (value, fallback = undefined) => value === '' || value == null ? fallback : (Number.isFinite(Number(value)) ? Number(value) : fallback);
const bool = (value, fallback = false) => value == null || value === '' ? fallback : (typeof value === 'boolean' ? value : ['true', '1', 'yes', 'on'].includes(String(value).toLowerCase()));
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ensureUnit = async (value) => {
  const name = normUnit(value);
  if (!name) throw new Error('Unit is required');
  await Unit.findOneAndUpdate({ name }, { $setOnInsert: { name, isActive: true } }, { upsert: true, new: true, setDefaultsOnInsert: true });
  return name;
};

const payload = async (body, create = false) => {
  const data = { ...body };
  if (data.unit !== undefined) data.unit = await ensureUnit(data.unit);
  ['price', 'urbanPrice', 'ruralPrice', 'originalPrice', 'stock', 'openingInventory'].forEach((key) => {
    if (data[key] !== undefined) data[key] = num(data[key], 0);
  });
  ['isActive', 'isFeatured', 'isBestseller', 'isRefundable'].forEach((key) => {
    if (data[key] !== undefined) data[key] = bool(data[key], key === 'isActive');
  });
  if (data.urbanPrice != null) data.price = data.urbanPrice;
  if (create) {
    if (data.urbanPrice == null && data.price != null) data.urbanPrice = data.price;
    if (data.ruralPrice == null && data.price != null) data.ruralPrice = data.price;
    if (data.openingInventory == null) data.openingInventory = data.stock || 0;
    if (data.stock == null) data.stock = data.openingInventory || 0;
  }
  delete data.mainImageIndex;
  delete data.mainImagePublicId;
  return data;
};

const uploadImages = async (files, index = 0) => {
  const images = [];
  for (const file of files || []) {
    const result = await uploadImageToCloudinary(file.buffer, 'OpenWholesale/products');
    images.push({ url: result.url, public_id: result.public_id, isMain: false });
  }
  if (!images.length) return {};
  const selected = Math.max(0, Math.min(Number(index) || 0, images.length - 1));
  images[selected].isMain = true;
  return { images, thumbnail: { url: images[selected].url, public_id: images[selected].public_id } };
};

const wantsHindi = (req) => String(req.query.lang || req.headers['accept-language'] || '').toLowerCase().startsWith('hi');
const localizeProduct = (value, hindi) => {
  if (!hindi) return value;
  if (value.nameHi) value.name = value.nameHi;
  if (value.titleHi) value.title = value.titleHi;
  if (value.descriptionHi) value.description = value.descriptionHi;
  if (value.shortDescriptionHi) value.shortDescription = value.shortDescriptionHi;
  if (value.category && typeof value.category === 'object') {
    if (value.category.nameHi) value.category.name = value.category.nameHi;
    if (value.category.descriptionHi) value.category.description = value.category.descriptionHi;
  }
  return value;
};

const publicProduct = (product, customerType = 'rural', user = null, hindi = false) => {
  const value = product?.toObject ? product.toObject({ virtuals: true }) : { ...product };
  if (!user || user.role === 'customer') {
    const selected = customerType === 'urban' ? value.urbanPrice : value.ruralPrice;
    value.price = Number.isFinite(Number(selected)) ? Number(selected) : Number(value.price || 0);
    value.discount = value.originalPrice && value.price
      ? Math.max(0, Math.round(((Number(value.originalPrice) - value.price) / Number(value.originalPrice)) * 100))
      : 0;
    delete value.urbanPrice;
    delete value.ruralPrice;
  }
  if (!value.numReviews) value.rating = 5;
  return localizeProduct(value, hindi);
};

export const getProducts = asyncHandler(async (req, res) => {
  const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 20, 1), 100);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const filters = { isActive: { $ne: false } };
  const keyword = String(req.query.keyword || req.query.search || req.query.q || '').trim();

  if (keyword) {
    const regex = new RegExp(escapeRegex(keyword), 'i');
    const matchingCategories = await Category.find({
      isActive: { $ne: false },
      $or: [{ name: regex }, { description: regex }]
    }).distinct('_id');
    filters.$or = [
      { name: regex },
      { title: regex },
      { productId: regex },
      { sku: regex },
      { brand: regex },
      { description: regex },
      { shortDescription: regex },
      { tags: regex },
      ...(matchingCategories.length ? [{ category: { $in: matchingCategories } }] : [])
    ];
  }

  if (req.query.category && mongoose.Types.ObjectId.isValid(req.query.category)) filters.category = req.query.category;
  if (req.query.brand) filters.brand = { $regex: new RegExp(`^${escapeRegex(req.query.brand)}$`, 'i') };

  const lowStockAt = Number(req.query.lowStockAt) || 10;
  if (req.query.stockStatus === 'out_of_stock') filters.stock = 0;
  if (req.query.stockStatus === 'low_stock') filters.stock = { $gt: 0, $lte: lowStockAt };
  if (req.query.stockStatus === 'in_stock') filters.stock = { $gt: lowStockAt };
  if (String(req.query.inStock).toLowerCase() === 'true' && !req.query.stockStatus) filters.stock = { $gt: 0 };
  if (String(req.query.onSale).toLowerCase() === 'true') {
    filters.originalPrice = { $gt: 0 };
    filters.$expr = { $gt: ['$originalPrice', '$price'] };
  }

  const requestedPriceType = req.query.priceType || ((!req.user || req.user.role === 'customer') ? req.customerType : null);
  const priceField = requestedPriceType === 'rural' ? 'ruralPrice' : requestedPriceType === 'urban' ? 'urbanPrice' : 'price';
  if (req.query.minPrice || req.query.maxPrice) {
    filters[priceField] = {
      ...(req.query.minPrice ? { $gte: Number(req.query.minPrice) } : {}),
      ...(req.query.maxPrice ? { $lte: Number(req.query.maxPrice) } : {})
    };
  }

  const aliases = {
    popular: { isBestseller: -1, numReviews: -1, rating: -1, createdAt: -1 },
    newest: { createdAt: -1 },
    'price-asc': { [priceField]: 1, name: 1 },
    'price-desc': { [priceField]: -1, name: 1 },
    discount: { discount: -1, createdAt: -1 },
    name: { name: 1 }
  };
  const allowedSortFields = new Set(['name', 'title', 'sku', 'price', 'urbanPrice', 'ruralPrice', 'stock', 'createdAt', 'updatedAt', 'numReviews', 'rating', 'discount']);
  let sort = aliases[String(req.query.sort || '').toLowerCase()];
  if (!sort) {
    const sortField = allowedSortFields.has(req.query.sortBy) ? req.query.sortBy : 'createdAt';
    sort = { [sortField]: String(req.query.sortOrder || 'desc').toLowerCase() === 'asc' ? 1 : -1 };
  }

  const [count, products] = await Promise.all([
    Product.countDocuments(filters),
    Product.find(filters)
      .populate('category', 'name nameHi description descriptionHi slug sticker')
      .sort(sort)
      .limit(pageSize)
      .skip(pageSize * (page - 1))
  ]);

  res.json({
    success: true,
    data: {
      products: products.map((product) => publicProduct(product, req.customerType, req.user, wantsHindi(req))),
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(count / pageSize)),
      total: count,
      keyword,
      sort: req.query.sort || null,
      priceType: req.customerType || 'rural'
    }
  });
});

export const getProductById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) { res.status(400); throw new Error('Invalid product ID'); }
  const product = await Product.findById(req.params.id)
    .populate('category', 'name nameHi description descriptionHi slug sticker')
    .populate({ path: 'reviews', match: { isActive: true }, populate: { path: 'user', select: 'name avatar' } });
  if (!product || product.isActive === false) { res.status(404); throw new Error('Product not found'); }
  res.json({ success: true, data: publicProduct(product, req.customerType, req.user, wantsHindi(req)), priceType: req.customerType || 'rural' });
});

export const createProduct = asyncHandler(async (req, res) => {
  const data = await payload(req.body, true);
  if (!data.productId) data.productId = await generateProductId();
  if (!data.sku) {
    const prefix = String(data.name || 'PROD').replace(/[^a-z0-9]/gi, '').slice(0, 6).toUpperCase() || 'PROD';
    data.sku = `${prefix}-${Date.now().toString().slice(-7)}`;
  }
  if (data.urbanPrice == null || data.ruralPrice == null) { res.status(400); throw new Error('Urban and rural price are required'); }
  if (req.files?.length) Object.assign(data, await uploadImages(req.files, req.body.mainImageIndex));
  const product = await Product.create(data);
  await product.populate('category', 'name nameHi description descriptionHi slug sticker');
  res.status(201).json({ success: true, message: 'Product created successfully', data: product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) { res.status(404); throw new Error('Product not found'); }
  const data = await payload(req.body);
  if (req.files?.length) {
    const oldImages = product.images || [];
    Object.assign(data, await uploadImages(req.files, req.body.mainImageIndex));
    for (const image of oldImages) if (image.public_id) await cloudinary.uploader.destroy(image.public_id);
  } else if (req.body.mainImagePublicId && product.images?.length) {
    const selected = product.images.find((image) => image.public_id === req.body.mainImagePublicId);
    if (selected) {
      data.images = product.images.map((image) => ({ url: image.url, public_id: image.public_id, isMain: image.public_id === selected.public_id }));
      data.thumbnail = { url: selected.url, public_id: selected.public_id };
    }
  }
  Object.assign(product, data);
  await product.save();
  await product.populate('category', 'name nameHi description descriptionHi slug sticker');
  res.json({ success: true, message: 'Product updated successfully', data: product });
});

export const updateProductStock = asyncHandler(async (req, res) => {
  let product;
  if (req.body.stock !== undefined) {
    const stock = Number(req.body.stock);
    if (!Number.isFinite(stock) || stock < 0) { res.status(400); throw new Error('Stock must be a non-negative number'); }
    product = await Product.findByIdAndUpdate(req.params.id, { $set: { stock } }, { new: true, runValidators: true }).populate('category', 'name sticker');
  } else if (req.body.adjustment !== undefined) {
    const adjustment = Number(req.body.adjustment);
    if (!Number.isFinite(adjustment)) { res.status(400); throw new Error('Adjustment must be a number'); }
    product = await Product.findOneAndUpdate({ _id: req.params.id, stock: { $gte: Math.max(0, -adjustment) } }, { $inc: { stock: adjustment } }, { new: true, runValidators: true }).populate('category', 'name sticker');
  } else {
    res.status(400); throw new Error('Provide stock or adjustment');
  }
  if (!product) { res.status(404); throw new Error('Product not found or adjustment would make stock negative'); }
  res.json({ success: true, message: 'Inventory updated', data: product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) { res.status(404); throw new Error('Product not found'); }
  for (const image of product.images || []) if (image.public_id) await cloudinary.uploader.destroy(image.public_id);
  await product.deleteOne();
  res.json({ success: true, message: 'Product deleted successfully' });
});

export const getFeaturedProducts = asyncHandler(async (req, res) => {
  const products = await Product.find({ isFeatured: true, isActive: { $ne: false } }).populate('category', 'name nameHi description descriptionHi slug sticker').limit(10);
  res.json({ success: true, data: products.map((product) => publicProduct(product, req.customerType, req.user, wantsHindi(req))), priceType: req.customerType || 'rural' });
});

export const getBestsellerProducts = asyncHandler(async (req, res) => {
  const products = await Product.find({ isBestseller: true, isActive: { $ne: false } }).populate('category', 'name nameHi description descriptionHi slug sticker').limit(10);
  res.json({ success: true, data: products.map((product) => publicProduct(product, req.customerType, req.user, wantsHindi(req))), priceType: req.customerType || 'rural' });
});

export const getProductsByCategory = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.categoryId)) { res.status(400); throw new Error('Invalid category ID'); }
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const random = String(req.query.random || '').toLowerCase() === 'true';
  const filter = { category: req.params.categoryId, isActive: { $ne: false } };
  if (req.query.exclude && mongoose.Types.ObjectId.isValid(req.query.exclude)) filter._id = { $ne: req.query.exclude };

  let products;
  if (random) {
    products = await Product.aggregate([
      { $match: { ...filter, category: new mongoose.Types.ObjectId(req.params.categoryId), ...(filter._id ? { _id: { $ne: new mongoose.Types.ObjectId(req.query.exclude) } } : {}) } },
      { $sample: { size: limit } }
    ]);
    products = await Product.populate(products, { path: 'category', select: 'name nameHi description descriptionHi slug sticker' });
  } else {
    products = await Product.find(filter)
      .populate('category', 'name nameHi description descriptionHi slug sticker')
      .limit(limit);
  }

  res.json({
    success: true,
    data: products.map((product) => publicProduct(product, req.customerType, req.user, wantsHindi(req))),
    meta: { limit, random, exclude: req.query.exclude || null },
    priceType: req.customerType || 'rural'
  });
});
