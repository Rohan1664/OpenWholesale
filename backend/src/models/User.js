import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const contactPersonSchema = new mongoose.Schema({
  name: { type: String, trim: true, required: true },
  email: { type: String, lowercase: true, trim: true, default: '' },
  phone: { type: String, trim: true, default: '' }
}, { _id: true });


const refundPreferenceSchema = new mongoose.Schema({
  preferredMethod: { type: String, enum: ['cash', 'upi', 'bank_transfer'], default: 'cash' },
  upiId: { type: String, trim: true, default: '' },
  accountHolderName: { type: String, trim: true, default: '' },
  bankName: { type: String, trim: true, default: '' },
  accountNumber: { type: String, trim: true, default: '' },
  ifscCode: { type: String, trim: true, uppercase: true, default: '' },
  branchName: { type: String, trim: true, default: '' }
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: [100, 'Name cannot exceed 100 characters'] },
  shopName: { type: String, trim: true, maxlength: [150, 'Shop name cannot exceed 150 characters'], default: '' },
  ownerName: { type: String, trim: true, maxlength: [100, 'Owner name cannot exceed 100 characters'], default: '' },
  email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true, match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,})+$/, 'Please provide a valid email'] },
  phone: { type: String, required: [true, 'Phone number is required'], unique: true, trim: true },
  contactPersons: { type: [contactPersonSchema], default: [] },
  gstin: { type: String, trim: true, uppercase: true, default: '' },
  refundPreference: { type: refundPreferenceSchema, default: () => ({}) },
  shopImage: { url: { type: String, default: '' }, public_id: { type: String, default: '' } },
  deliveryProfile: {
    address: { type: String, trim: true, default: '' },
    panNumber: { type: String, trim: true, uppercase: true, default: '' },
    aadhaarNumber: { type: String, trim: true, default: '' },
    aadhaarPhoto: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
      resourceType: { type: String, enum: ['image', 'raw'], default: 'image' },
      mimeType: { type: String, default: '' },
      originalName: { type: String, default: '' }
    },
    panPhoto: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
      resourceType: { type: String, enum: ['image', 'raw'], default: 'image' },
      mimeType: { type: String, default: '' },
      originalName: { type: String, default: '' }
    },
    profileImage: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' }
    },
    licencePhoto: {
      url: { type: String, default: '' },
      public_id: { type: String, default: '' },
      resourceType: { type: String, enum: ['image', 'raw'], default: 'image' },
      mimeType: { type: String, default: '' },
      originalName: { type: String, default: '' }
    }
  },
  registeredLocation: {
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
    address: { type: String, trim: true, default: '' },
    district: { type: String, trim: true, default: 'Demo City' },
    state: { type: String, trim: true, default: 'Demo State' },
    capturedAt: Date,
    serviceAreaChecked: { type: Boolean, default: false },
    serviceEligible: { type: Boolean, default: null }
  },
  isUrban: { type: Boolean, default: false },
  password: { type: String, required: [true, 'Password is required'], minlength: [6, 'Password must be at least 6 characters'], select: false },
  role: { type: String, enum: ['customer', 'admin', 'delivery'], default: 'customer' },
  avatar: { type: String, default: null },
  isEmailVerified: { type: Boolean, default: false },
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  passwordResetToken: String,
  passwordResetExpires: Date,
  passwordResetOtp: String,
  passwordResetOtpExpires: Date,
  lastLogin: Date,
  isActive: { type: Boolean, default: true },
  openingCredit: { type: Number, default: 0, min: [0, 'Opening credit cannot be negative'] },
  creditLimit: { type: Number, default: 0, min: [0, 'Credit limit cannot be negative'] },
  outstandingBalance: { type: Number, default: 0 },
  totalOrders: { type: Number, default: 0 },
  totalSpent: { type: Number, default: 0 },
  addresses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Address' }],
  wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }]
}, { timestamps: true });

userSchema.pre('validate', function(next) {
  if (this.role === 'customer') {
    if (!this.ownerName && this.name) this.ownerName = this.name;
    if (!this.name && this.ownerName) this.name = this.ownerName;
  }
  next();
});
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});
userSchema.methods.matchPassword = async function(enteredPassword) { return bcrypt.compare(enteredPassword, this.password); };
userSchema.methods.getSignedJwtToken = function() { return jwt.sign({ id: this._id, role: this.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE }); };
userSchema.index({ role: 1, isActive: 1, name: 1 });
userSchema.index({ role: 1, isActive: 1, createdAt: -1 });
userSchema.index({ role: 1, outstandingBalance: -1 });

export default mongoose.model('User', userSchema);
