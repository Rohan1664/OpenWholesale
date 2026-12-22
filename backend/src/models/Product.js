import mongoose from 'mongoose';
import slugify from 'slugify';
const productImageSchema = new mongoose.Schema({ url: String, public_id: String, isMain: { type: Boolean, default: false } }, { _id: false });
const productSchema = new mongoose.Schema({
  productId: { type: String, unique: true, sparse: true, index: true, trim: true, uppercase: true },
  title: { type: String, trim: true, maxlength: [220, 'Product title cannot exceed 220 characters'], default: '' },
  titleHi: { type: String, trim: true, maxlength: [220, 'Hindi product title cannot exceed 220 characters'], default: '' },
  name: { type: String, required: [true, 'Product name is required'], trim: true, maxlength: [200, 'Product name cannot exceed 200 characters'] },
  nameHi: { type: String, trim: true, maxlength: [200, 'Hindi product name cannot exceed 200 characters'], default: '' },
  slug: { type: String, unique: true, index: true },
  description: { type: String, required: [true, 'Product description is required'] },
  descriptionHi: { type: String, default: '' },
  shortDescription: { type: String, maxlength: [300, 'Short description cannot exceed 300 characters'] },
  shortDescriptionHi: { type: String, maxlength: [300, 'Hindi short description cannot exceed 300 characters'], default: '' },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  brand: { type: String, trim: true, default: 'OpenWholesale' },
  price: { type: Number, required: [true, 'Price is required'], min: [0, 'Price cannot be negative'] },
  urbanPrice: { type: Number, min: [0, 'Urban price cannot be negative'] },
  ruralPrice: { type: Number, min: [0, 'Rural price cannot be negative'] },
  originalPrice: { type: Number, min: [0, 'Original price cannot be negative'] },
  discount: { type: Number, default: 0 },
  openingInventory: { type: Number, min: [0, 'Opening inventory cannot be negative'], default: 0 },
  stock: { type: Number, required: [true, 'Stock is required'], min: [0, 'Stock cannot be negative'], default: 0 },
  sku: { type: String, unique: true, required: [true, 'SKU is required'], trim: true, uppercase: true },
  unit: { type: String, required: [true, 'Unit is required'], trim: true, uppercase: true },
  images: [productImageSchema],
  thumbnail: { url: String, public_id: String },
  isActive: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  isBestseller: { type: Boolean, default: false },
  isRefundable: { type: Boolean, default: false },
  rating: { type: Number, default: 5, min: 0, max: 5 },
  numReviews: { type: Number, default: 0 },
  tags: [String]
}, { timestamps: true });
productSchema.index({ isActive: 1, stock: 1 });
productSchema.index({ category: 1, isActive: 1 });
productSchema.virtual('reviews', { ref: 'Review', localField: '_id', foreignField: 'product', justOne: false, options: { sort: { createdAt: -1 } } });
productSchema.set('toJSON', { virtuals: true }); productSchema.set('toObject', { virtuals: true });
productSchema.pre('validate', function(next) {
  if (!this.title) this.title = this.name;
  if (this.urbanPrice == null) this.urbanPrice = this.price;
  if (this.ruralPrice == null) this.ruralPrice = this.price;
  if (this.price == null && this.urbanPrice != null) this.price = this.urbanPrice;
  if (this.unit) this.unit = String(this.unit).trim().toUpperCase();
  next();
});
productSchema.pre('save', function(next) {
  if (this.isModified('name')) this.slug = slugify(this.name, { lower: true, strict: true });
  if (this.urbanPrice != null) this.price = this.urbanPrice;
  this.discount = this.originalPrice && this.price ? Math.max(0, Math.round(((this.originalPrice - this.price) / this.originalPrice) * 100)) : 0;
  next();
});
export default mongoose.model('Product', productSchema);
