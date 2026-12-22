import mongoose from 'mongoose';
const unitSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true, uppercase: true, maxlength: 30 },
  description: { type: String, trim: true, default: '', maxlength: 120 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });
export default mongoose.model('Unit', unitSchema);
