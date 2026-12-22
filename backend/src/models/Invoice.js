import mongoose from 'mongoose';

const invoiceSchema = new mongoose.Schema({
  invoiceNumber: {
    type: String,
    unique: true,
    required: true
  },
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true,
    unique: true
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  items: [{
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product'
    },
    name: String,
    brand: String,
    quantity: Number,
    unit: String,
    price: Number,
    discount: Number,
    total: Number
  }],
  subtotal: Number,
  discount: Number,
  couponCode: String,
  tax: Number,
  deliveryCharge: Number,
  totalAmount: Number,
  paidAmount: Number,
  remainingAmount: Number,
  paymentMethod: String,
  paymentStatus: String,
  invoiceDate: {
    type: Date,
    default: Date.now
  },
  dueDate: Date,
  generatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

const Invoice = mongoose.model('Invoice', invoiceSchema);

export default Invoice;