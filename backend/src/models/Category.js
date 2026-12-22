import mongoose from 'mongoose';
import slugify from 'slugify';

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Category name is required'],
    unique: true,
    trim: true
  },
  nameHi: {
    type: String,
    trim: true,
    default: ''
  },
  slug: {
    type: String,
    unique: true,
    index: true
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  descriptionHi: {
    type: String,
    maxlength: [500, 'Hindi description cannot exceed 500 characters'],
    default: ''
  },
  image: {
    url: String,
    public_id: String
  },
  icon: {
    type: String,
    default: null
  },
  sticker: {
    type: String,
    trim: true,
    default: '📦',
    maxlength: [20, 'Sticker cannot exceed 20 characters']
  },
  parentCategory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  },
  displayOrder: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

categorySchema.index({ isActive: 1, displayOrder: 1, name: 1 });

categorySchema.pre('save', function(next) {
  if (this.isModified('name')) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }
  next();
});

const Category = mongoose.model('Category', categorySchema);

export default Category;