import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema({
  key: { type: String, default: 'store', unique: true },
  storeName: { type: String, default: 'OpenWholesale' },
  tagline: { type: String, default: 'Wholesale. Grow Together.' },
  phone: { type: String, default: '' },
  email: { type: String, default: '' },
  address: { type: String, default: '' },
  upiId: { type: String, default: '' },
  accountHolderName: { type: String, default: '' },
  bankName: { type: String, default: '' },
  accountNumber: { type: String, default: '' },
  ifscCode: { type: String, default: '' },
  branchName: { type: String, default: '' },
  gstin: { type: String, default: '' },
  deliveryCharge: { type: Number, default: 50 },
  freeDeliveryAbove: { type: Number, default: 500 },
  orderExpectedShipmentDays: { type: Number, default: 3, min: 0 },
  refundExpectedShipmentDays: { type: Number, default: 3, min: 0 },
  taxRate: { type: Number, default: 0 },
  taxIncluded: { type: Boolean, default: true },
  trustedTitle: { type: String, default: 'Trusted Wholesale Partner' },
  trustedSubtitle: { type: String, default: 'Reliable products, transparent pricing and dependable delivery.' },
  buyMoreTitle: { type: String, default: 'Buy More, Save More' },
  buyMoreSubtitle: { type: String, default: 'Wholesale pricing designed for growing businesses.' },
  qrCode: { url: { type: String, default: '' }, public_id: { type: String, default: '' } }
}, { timestamps: true });

export default mongoose.model('Settings', settingsSchema);
