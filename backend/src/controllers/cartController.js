import asyncHandler from 'express-async-handler';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { generateQuotationPdfBuffer } from '../utils/simplePdf.js';

const effectivePrice = (product, isUrban) => Number(isUrban ? (product.urbanPrice ?? product.price) : (product.ruralPrice ?? product.price)) || 0;
const populateCart = (query) => query.populate({ path: 'items.product', select: 'productId name nameHi brand price urbanPrice ruralPrice originalPrice images thumbnail unit stock discount category', populate: { path: 'category', select: 'name nameHi slug sticker' } });

async function recalculateCartTotals(cart, isUrban) {
  let totalPrice = 0;
  let totalItems = 0;
  for (const item of cart.items) {
    const product = await Product.findById(item.product);
    if (!product) continue;
    totalPrice += effectivePrice(product, isUrban) * Number(item.quantity || 0);
    totalItems += Number(item.quantity || 0);
  }
  cart.totalPrice = Math.round((totalPrice + Number.EPSILON) * 100) / 100;
  cart.totalItems = totalItems;
}

const presentCart = (cart, isUrban, req = null) => {
  const value = cart?.toObject ? cart.toObject() : cart;
  if (!value) return value;
  const hi = req ? String(req.query.lang || req.headers['accept-language'] || '').toLowerCase().startsWith('hi') : false;
  value.items = (value.items || []).map((item) => {
    if (!item.product) return item;
    const product = { ...item.product, price: effectivePrice(item.product, isUrban), urbanPrice: undefined, ruralPrice: undefined };
    if (hi) {
      if (product.nameHi) product.name = product.nameHi;
      if (product.category?.nameHi) product.category.name = product.category.nameHi;
    }
    return { ...item, product };
  });
  return value;
};

const customerFor = (id) => User.findById(id).select('isUrban name ownerName shopName email phone');

export const getCart = asyncHandler(async (req, res) => {
  const customer = await customerFor(req.user.id);
  let cart = await populateCart(Cart.findOne({ user: req.user.id }));
  if (!cart) cart = await Cart.create({ user: req.user.id, items: [], totalPrice: 0, totalItems: 0 });
  else {
    await recalculateCartTotals(cart, Boolean(customer?.isUrban));
    await cart.save();
    cart = await populateCart(Cart.findById(cart._id));
  }
  res.json({ success: true, data: presentCart(cart, Boolean(customer?.isUrban), req) });
});

export const addToCart = asyncHandler(async (req, res) => {
  const productId = String(req.body.productId || '');
  const quantity = Number(req.body.quantity ?? 1);
  if (!Number.isInteger(quantity) || quantity < 1) { res.status(400); throw new Error('Quantity must be a positive whole number'); }
  const [product, customer] = await Promise.all([Product.findById(productId), customerFor(req.user.id)]);
  if (!product || !product.isActive) { res.status(404); throw new Error('Product not found'); }
  let cart = await Cart.findOne({ user: req.user.id });
  if (!cart) cart = await Cart.create({ user: req.user.id, items: [], totalPrice: 0, totalItems: 0 });
  const existingItem = cart.items.find((item) => item.product.toString() === productId);
  const requestedQty = Number(existingItem?.quantity || 0) + quantity;
  if (product.stock < requestedQty) { res.status(400); throw new Error(`Only ${product.stock} items available`); }
  if (existingItem) existingItem.quantity = requestedQty;
  else cart.items.push({ product: productId, quantity });
  await recalculateCartTotals(cart, Boolean(customer?.isUrban));
  await cart.save();
  cart = await populateCart(Cart.findById(cart._id));
  res.json({ success: true, data: presentCart(cart, Boolean(customer?.isUrban), req) });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const quantity = Number(req.body.quantity);
  if (!Number.isInteger(quantity) || quantity < 0) { res.status(400); throw new Error('Quantity must be a whole number'); }
  const [cart, customer] = await Promise.all([Cart.findOne({ user: req.user.id }), customerFor(req.user.id)]);
  if (!cart) { res.status(404); throw new Error('Cart not found'); }
  const item = cart.items.find((entry) => entry.product.toString() === req.params.productId);
  if (!item) { res.status(404); throw new Error('Item not found in cart'); }
  if (quantity === 0) cart.items = cart.items.filter((entry) => entry.product.toString() !== req.params.productId);
  else {
    const product = await Product.findById(req.params.productId);
    if (!product || !product.isActive) { res.status(404); throw new Error('Product not found'); }
    if (product.stock < quantity) { res.status(400); throw new Error(`Only ${product.stock} items available`); }
    item.quantity = quantity;
  }
  await recalculateCartTotals(cart, Boolean(customer?.isUrban));
  await cart.save();
  const populated = await populateCart(Cart.findById(cart._id));
  res.json({ success: true, data: presentCart(populated, Boolean(customer?.isUrban), req) });
});

export const removeFromCart = asyncHandler(async (req, res) => {
  const [cart, customer] = await Promise.all([Cart.findOne({ user: req.user.id }), customerFor(req.user.id)]);
  if (!cart) { res.status(404); throw new Error('Cart not found'); }
  cart.items = cart.items.filter((item) => item.product.toString() !== req.params.productId);
  await recalculateCartTotals(cart, Boolean(customer?.isUrban));
  await cart.save();
  const populated = await populateCart(Cart.findById(cart._id));
  res.json({ success: true, data: presentCart(populated, Boolean(customer?.isUrban), req) });
});

export const clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOneAndUpdate({ user: req.user.id }, { items: [], totalPrice: 0, totalItems: 0 }, { new: true });
  res.json({ success: true, data: cart });
});

export const getCartQuotationPdf = asyncHandler(async (req, res) => {
  const customer = await customerFor(req.user.id);
  let cart = await populateCart(Cart.findOne({ user: req.user.id }));
  if (!cart || !cart.items.length) { res.status(400); throw new Error('Cart is empty'); }
  await recalculateCartTotals(cart, Boolean(customer?.isUrban));
  const items = presentCart(cart, Boolean(customer?.isUrban), req).items.map((item) => ({
    name: item.product.name, sku: item.product.productId || '', quantity: item.quantity, unit: item.product.unit,
    price: item.product.price, totalPrice: item.product.price * item.quantity
  }));
  const buffer = generateQuotationPdfBuffer({ quotationNumber: 'CART-QUOTATION', items, subtotal: cart.totalPrice, deliveryCharge: cart.totalPrice > 500 ? 0 : 50, customer });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="cart-quotation.pdf"');
  res.send(buffer);
});
