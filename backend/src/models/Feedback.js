import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, unique: true, index: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  feedback: { type: String, trim: true, maxlength: 2000, default: '' },
  suggestion: { type: String, trim: true, maxlength: 2000, default: '' },
  status: { type: String, enum: ['new', 'reviewed'], default: 'new' }
}, { timestamps: true });

export default mongoose.model('Feedback', feedbackSchema);
