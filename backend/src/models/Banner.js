import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  titleHi: { type: String, default: '' },
  subtitle: String,
  subtitleHi: { type: String, default: '' },
  buttonText: { type: String, default: 'View Offer' },
  buttonTextHi: { type: String, default: '' },
  image: {
    url: String,
    public_id: String
  },
  link: String,
  bannerType: {
    type: String,
    enum: [
      'hero',
      'promotional',
      'category',
      'brand',
      'login-popup',
      'promo-popup',
    ],
    default: 'promotional',
  },
  displayOrder: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  startDate: Date,
  endDate: Date,
  targetDevice: {
    type: String,
    enum: ['all', 'desktop', 'mobile'],
    default: 'all'
  }
}, {
  timestamps: true
});

const Banner = mongoose.model('Banner', bannerSchema);

export default Banner;