import asyncHandler from 'express-async-handler';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import cloudinary from '../config/cloudinary.js';
import { uploadImageToCloudinary } from '../services/imageUploadService.js';

const defaults = [
  { name: 'Dairy Products', slug: 'dairy-products', description: 'Milk, butter, curd and other dairy products', sticker: '🥛', displayOrder: 1 },
  { name: 'Pantry', slug: 'pantry', description: 'Daily pantry essentials and staples', sticker: '🧺', displayOrder: 2 },
  { name: 'Bakery', slug: 'bakery', description: 'Bread, bakery and baked food products', sticker: '🥖', displayOrder: 3 },
  { name: 'Frozen Food', slug: 'frozen-food', description: 'Frozen and ready-to-cook food items', sticker: '❄️', displayOrder: 4 },
  { name: 'House Holds', slug: 'house-holds', description: 'Household utility and cleaning products', sticker: '🏠', displayOrder: 5 },
  { name: 'Snacks', slug: 'snacks', description: 'Snacks and packaged munchies', sticker: '🍿', displayOrder: 6 },
  { name: 'Spices', slug: 'spices', description: 'Spices, masala and seasonings', sticker: '🌶️', displayOrder: 7 }
];
const pool = ['📦', '🛒', '🧃', '🍚', '🥫', '🍪', '🍫', '🧴', '🧼', '🌾', '🥜', '🍯', '🧂', '🥤', '🍝'];

let defaultSeedPromise = null;
const categoryCache = new Map();
const CATEGORY_CACHE_MS = 60 * 1000;

const ensureDefaults = () => {
  if (!defaultSeedPromise) {
    defaultSeedPromise = Category.bulkWrite(
      defaults.map((item) => ({
        updateOne: {
          filter: { name: item.name },
          update: { $setOnInsert: { ...item, isActive: true } },
          upsert: true
        }
      })),
      { ordered: false }
    ).catch((error) => {
      defaultSeedPromise = null;
      throw error;
    });
  }
  return defaultSeedPromise;
};

const clearCategoryCache = () => categoryCache.clear();
const sticker = async () => { const used = new Set(await Category.distinct('sticker')); return pool.find((x) => !used.has(x)) || '📦'; };
const wantsHindi = (req) => String(req.query.lang || req.headers['accept-language'] || '').toLowerCase().startsWith('hi');
const localized = (doc, hindi) => {
  const item = doc?.toObject ? doc.toObject() : { ...doc };
  if (hindi) {
    if (item.nameHi) item.name = item.nameHi;
    if (item.descriptionHi) item.description = item.descriptionHi;
  }
  return item;
};
const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getCategories = asyncHandler(async (req, res) => {
  await ensureDefaults();

  const paginated = String(req.query.paginated || '').toLowerCase() === 'true' || req.query.page !== undefined || req.query.pageSize !== undefined;
  const search = String(req.query.search || '').trim();
  const filter = { isActive: { $ne: false } };
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { nameHi: regex }, { description: regex }, { descriptionHi: regex }];
  }

  const allowed = new Set(['name', 'displayOrder', 'createdAt', 'updatedAt']);
  const sortField = allowed.has(req.query.sortBy) ? req.query.sortBy : 'displayOrder';
  const sortOrder = String(req.query.sortOrder || 'asc').toLowerCase() === 'desc' ? -1 : 1;
  const hindi = wantsHindi(req);
  const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 20, 1), 100);
  const page = Math.max(Number(req.query.page) || 1, 1);

  const cacheKey = !search
    ? JSON.stringify({ paginated, sortField, sortOrder, hindi, page: paginated ? page : 0, pageSize: paginated ? pageSize : 0 })
    : null;
  if (cacheKey) {
    const cached = categoryCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) return res.json(cached.payload);
    if (cached) categoryCache.delete(cacheKey);
  }

  let payload;
  if (!paginated) {
    const rows = await Category.find(filter)
      .select('name nameHi slug description descriptionHi image icon sticker parentCategory isActive displayOrder createdAt updatedAt')
      .sort({ [sortField]: sortOrder, name: 1 })
      .lean();
    payload = { success: true, data: rows.map((item) => localized(item, hindi)) };
  } else {
    const [count, categories] = await Promise.all([
      Category.countDocuments(filter),
      Category.find(filter)
        .select('name nameHi slug description descriptionHi image icon sticker parentCategory isActive displayOrder createdAt updatedAt')
        .sort({ [sortField]: sortOrder, name: 1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean()
    ]);
    payload = {
      success: true,
      data: {
        categories: categories.map((item) => localized(item, hindi)),
        page,
        pageSize,
        pages: Math.max(1, Math.ceil(count / pageSize)),
        total: count
      }
    };
  }

  if (cacheKey) categoryCache.set(cacheKey, { expiresAt: Date.now() + CATEGORY_CACHE_MS, payload });
  return res.json(payload);
});

export const getCategoryById = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id).lean();
  if (!category || category.isActive === false) { res.status(404); throw new Error('Category not found'); }
  res.json({ success: true, data: localized(category, wantsHindi(req)) });
});

export const createCategory = asyncHandler(async (req, res) => {
  const data = { ...req.body, sticker: String(req.body.sticker || '').trim() || await sticker(), displayOrder: Number(req.body.displayOrder) || 0 };
  if (req.file) {
    const result = await uploadImageToCloudinary(req.file.buffer, 'OpenWholesale/categories');
    data.image = { url: result.url, public_id: result.public_id };
  }
  const category = await Category.create(data);
  clearCategoryCache();
  res.status(201).json({ success: true, message: 'Category created successfully', data: category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) { res.status(404); throw new Error('Category not found'); }
  for (const key of ['name', 'nameHi', 'description', 'descriptionHi']) if (req.body[key] !== undefined) category[key] = req.body[key];
  if (req.body.sticker !== undefined) category.sticker = req.body.sticker || await sticker();
  if (req.body.displayOrder !== undefined) category.displayOrder = Number(req.body.displayOrder) || 0;
  if (req.body.isActive !== undefined) category.isActive = ['true', '1', 'yes', true].includes(req.body.isActive);
  if (req.file) {
    if (category.image?.public_id) await cloudinary.uploader.destroy(category.image.public_id);
    const result = await uploadImageToCloudinary(req.file.buffer, 'OpenWholesale/categories');
    category.image = { url: result.url, public_id: result.public_id };
  }
  await category.save();
  clearCategoryCache();
  res.json({ success: true, message: 'Category updated successfully', data: category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) { res.status(404); throw new Error('Category not found'); }
  const count = await Product.countDocuments({ category: category._id });
  if (count) { res.status(409); throw new Error(`Category is used by ${count} product(s). Move those products before deleting it.`); }
  if (category.image?.public_id) await cloudinary.uploader.destroy(category.image.public_id);
  await category.deleteOne();
  clearCategoryCache();
  res.json({ success: true, message: 'Category deleted successfully' });
});
