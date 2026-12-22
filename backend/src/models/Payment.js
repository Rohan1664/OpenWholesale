import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  receiptNumber: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  // Order is optional because opening-credit payments are customer-ledger
  // payments and are intentionally not attached to any order.
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    default: null
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  invoice: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Invoice'
  },
  paymentType: {
    type: String,
    enum: ['order', 'credit', 'refund'],
    default: 'order',
    index: true
  },
  // From the customer ledger perspective: customer payment = credit,
  // money returned to customer = debit.
  ledgerSide: {
    type: String,
    enum: ['credit', 'debit'],
    default: 'credit'
  },
  amount: {
    type: Number,
    required: true
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'upi', 'bank_transfer', 'cheque'],
    required: true
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded'],
    default: 'pending'
  },
  transactionId: String,
  upiReference: String,
  collectedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  collectionDate: {
    type: Date,
    default: Date.now
  },
  notes: String,
  screenshot: {
    url: String,
    public_id: String
  }
}, {
  timestamps: true
});

paymentSchema.index({ order: 1, paymentStatus: 1, collectionDate: -1 });
paymentSchema.index({ customer: 1, paymentType: 1, collectionDate: -1 });
paymentSchema.index({ createdBy: 1, paymentType: 1, collectionDate: -1 });

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;
