import asyncHandler from 'express-async-handler';
import Coupon from '../models/Coupon.js';

const findValidCoupon = async (code, orderAmount, userId) => {
  const coupon = await Coupon.findOne({
    code: String(code || '').trim().toUpperCase(),
    isActive: true,
    startDate: { $lte: new Date() },
    endDate: { $gte: new Date() }
  });
  if (!coupon) throw new Error('Invalid or expired coupon code');
  if (Number(orderAmount) < coupon.minOrderAmount) throw new Error(`Minimum order amount of ₹${coupon.minOrderAmount} required`);
  if (coupon.usageLimit != null && coupon.usageCount >= coupon.usageLimit) throw new Error('Coupon usage limit reached');
  const usedByUser = coupon.usedBy?.filter(id => id.toString() === userId).length || 0;
  if (coupon.userUsageLimit != null && usedByUser >= coupon.userUsageLimit) throw new Error('You have already used this coupon the maximum number of times');
  let discountAmount = 0;
  if (coupon.discountType === 'percentage') {
    discountAmount = (Number(orderAmount) * coupon.discountValue) / 100;
    if (coupon.maxDiscountAmount != null) discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
  } else {
    discountAmount = coupon.discountValue;
  }
  discountAmount = Math.max(0, Math.min(discountAmount, Number(orderAmount)));
  return { coupon, discountAmount };
};

export const validateCoupon = asyncHandler(async (req, res) => {
  try {
    const validationUserId = req.user.role === 'customer' ? req.user.id : (req.body.customerId || req.user.id);
    const { coupon, discountAmount } = await findValidCoupon(req.body.code, req.body.orderAmount, validationUserId);
    res.json({ success: true, data: { coupon, discountAmount } });
  } catch (error) {
    res.status(400);
    throw error;
  }
});

// Validation endpoint kept for compatibility. Usage is only incremented when an order is successfully created.
export const applyCoupon = asyncHandler(async (req, res) => {
  try {
    const { coupon, discountAmount } = await findValidCoupon(req.params.code, req.body.orderAmount || 0, req.user.id);
    res.json({ success: true, data: { coupon, discountAmount }, message: 'Coupon is valid and ready to apply at checkout' });
  } catch (error) {
    res.status(400);
    throw error;
  }
});
