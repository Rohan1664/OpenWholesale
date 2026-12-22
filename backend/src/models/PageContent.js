import mongoose from 'mongoose';

const pageContentSchema = new mongoose.Schema(
  {
    pageKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      enum: ['home', 'about', 'contact', 'terms', 'privacy', 'stats'],
    },
    title: {
      type: String,
      default: '',
    },
    content: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const PageContent = mongoose.model('PageContent', pageContentSchema);

export default PageContent;
