import asyncHandler from 'express-async-handler';
import Wishlist from '../models/Wishlist.js';
import Product from '../models/Product.js';

const fields = 'productId name nameHi brand price urbanPrice ruralPrice originalPrice images thumbnail unit stock discount category';
const populateWishlist = (query) => query.populate({ path: 'products', select: fields, populate: { path: 'category', select: 'name nameHi slug sticker' } });
const wantsHindi = (req) => String(req.query.lang || req.headers['accept-language'] || '').toLowerCase().startsWith('hi');
const present = (wishlist, req) => {
  const value = wishlist?.toObject ? wishlist.toObject() : wishlist;
  const urban = Boolean(req.user?.isUrban);
  const hi = wantsHindi(req);
  value.products = (value.products || []).map((product) => {
    const price = Number(urban ? (product.urbanPrice ?? product.price) : (product.ruralPrice ?? product.price)) || 0;
    const next = { ...product, price };
    delete next.urbanPrice;
    delete next.ruralPrice;
    if (hi) {
      if (next.nameHi) next.name = next.nameHi;
      if (next.category?.nameHi) next.category.name = next.category.nameHi;
    }
    return next;
  });
  return value;
};

export const getWishlist = asyncHandler(async (req, res) => {
  let wishlist = await populateWishlist(Wishlist.findOne({ user: req.user.id }));
  if (!wishlist) wishlist = await Wishlist.create({ user: req.user.id, products: [] });
  res.json({ success: true, data: present(wishlist, req) });
});

export const addToWishlist = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.productId);
  if (!product || !product.isActive) { res.status(404); throw new Error('Product not found'); }
  let wishlist = await Wishlist.findOne({ user: req.user.id });
  if (!wishlist) wishlist = await Wishlist.create({ user: req.user.id, products: [] });
  if (!wishlist.products.some((id) => id.toString() === product._id.toString())) {
    wishlist.products.push(product._id);
    await wishlist.save();
  }
  wishlist = await populateWishlist(Wishlist.findById(wishlist._id));
  res.json({ success: true, data: present(wishlist, req) });
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user.id });
  if (!wishlist) { res.status(404); throw new Error('Wishlist not found'); }
  wishlist.products = wishlist.products.filter((productId) => productId.toString() !== req.params.productId);
  await wishlist.save();
  const populated = await populateWishlist(Wishlist.findById(wishlist._id));
  res.json({ success: true, data: present(populated, req) });
});

export const checkWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user.id });
  const isInWishlist = wishlist?.products.some((id) => id.toString() === req.params.productId) || false;
  res.json({ success: true, data: { isInWishlist } });
});
