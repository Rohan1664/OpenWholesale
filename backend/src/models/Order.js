import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  name: String,
  nameHi: { type: String, default: '' },
  productId: { type: String, default: '' },
  sku: String,
  brand: String,
  image: String,
  price: {
    type: Number,
    required: true
  },
  originalPrice: Number,
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity cannot be less than 1']
  },
  unit: String,
  discount: Number,
  totalPrice: {
    type: Number,
    required: true
  },
  returnedQuantity: {
    type: Number,
    default: 0,
    min: 0
  },
  sourceItem: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  }
});

const orderSchema = new mongoose.Schema({
  orderType: {
    type: String,
    enum: ['sale', 'refund'],
    default: 'sale',
    index: true
  },
  parentOrder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    default: null,
    index: true
  },
  refundOrders: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  }],
  orderNumber: {
    type: String,
    unique: true,
    required: true
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  items: [orderItemSchema],
  shippingAddress: {
    fullName: String,
    phone: String,
    addressLine1: String,
    addressLine2: String,
    city: String,
    state: String,
    pincode: String,
    landmark: String,
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 }
  },
  addressChangeMeta: {
    changed: { type: Boolean, default: false },
    originalAddress: {
      fullName: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' },
      addressLine1: { type: String, trim: true, default: '' },
      addressLine2: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
      pincode: { type: String, trim: true, default: '' },
      landmark: { type: String, trim: true, default: '' },
      latitude: Number,
      longitude: Number
    },
    updatedAt: Date,
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedByRole: { type: String, default: '' }
  },
  subtotal: {
    type: Number,
    required: true
  },
  discount: {
    type: Number,
    default: 0
  },
  couponCode: String,
  tax: {
    type: Number,
    default: 0
  },
  deliveryCharge: {
    type: Number,
    default: 0
  },
  totalAmount: {
    type: Number,
    required: true
  },
  paymentMethod: {
    type: String,
    enum: ['cod', 'online', 'manual'],
    default: 'manual',
    required: true
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'partially_paid', 'fully_paid', 'refunded'],
    default: 'pending'
  },
  paidAmount: {
    type: Number,
    default: 0
  },
  remainingAmount: {
    type: Number,
    default: 0
  },
  paymentDueDate: Date,
  orderStatus: {
    type: String,
    enum: ['placed', 'confirmed', 'packed', 'assigned', 'picked_up', 'out_for_delivery', 'delivered', 'cancelled', 'returned', 'refunded'],
    default: 'placed'
  },
  statusHistory: [{
    status: String,
    timestamp: {
      type: Date,
      default: Date.now
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    note: String
  }],
  deliveryPartner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  assignedAt: Date,
  refundRequests: [{
    item: { type: mongoose.Schema.Types.ObjectId },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: String,
    quantity: { type: Number, default: 1 },
    amount: { type: Number, default: 0 },
    reason: String,
    status: { type: String, enum: ['refund_pending', 'pickup_assigned', 'picked_up', 'refunded', 'rejected'], default: 'refund_pending' },
    deliveryPartner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    requestedAt: { type: Date, default: Date.now },
    completedAt: Date
  }],
  expectedShipmentDate: Date,
  deliveryDate: Date,
  deliveryDocuments: [{
    name: String,
    url: String,
    public_id: String,
    resourceType: { type: String, enum: ['image', 'raw'], default: 'raw' },
    mimeType: String,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    uploadedAt: { type: Date, default: Date.now }
  }],
  deliveredAt: Date,
  deliveryRevertUntil: Date,
  refundMeta: {
    status: {
      type: String,
      enum: ['return_requested', 'return_assigned', 'return_picked_up', 'refund_pending', 'refunded', 'cancelled'],
      default: 'return_requested'
    },
    deliveryPartner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    requestedAt: Date,
    assignedAt: Date,
    pickedUpAt: Date,
    refundPendingAt: Date,
    refundedAt: Date,
    reason: { type: String, default: '' },
    refundAmount: { type: Number, default: 0 },
    refundMethod: { type: String, enum: ['cash', 'upi', 'bank_transfer'], default: 'cash' },
    refundDetails: {
      upiId: { type: String, trim: true, default: '' },
      accountHolderName: { type: String, trim: true, default: '' },
      bankName: { type: String, trim: true, default: '' },
      accountNumber: { type: String, trim: true, default: '' },
      ifscCode: { type: String, trim: true, uppercase: true, default: '' },
      branchName: { type: String, trim: true, default: '' }
    },
    originalReceivingAddress: {
      fullName: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' },
      addressLine1: { type: String, trim: true, default: '' },
      addressLine2: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
      pincode: { type: String, trim: true, default: '' },
      landmark: { type: String, trim: true, default: '' },
      latitude: Number,
      longitude: Number
    },
    originalRefundDetails: {
      preferredMethod: { type: String, enum: ['cash', 'upi', 'bank_transfer'], default: 'cash' },
      upiId: { type: String, trim: true, default: '' },
      accountHolderName: { type: String, trim: true, default: '' },
      bankName: { type: String, trim: true, default: '' },
      accountNumber: { type: String, trim: true, default: '' },
      ifscCode: { type: String, trim: true, uppercase: true, default: '' },
      branchName: { type: String, trim: true, default: '' }
    },
    addressUpdatedByCustomer: { type: Boolean, default: false },
    addressUpdatedAt: Date,
    addressUpdatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    addressUpdatedByRole: { type: String, default: '' },
    paymentDetailsUpdatedByCustomer: { type: Boolean, default: false },
    paymentDetailsUpdatedAt: Date,
    remainingAdjustmentAmount: { type: Number, default: 0 },
    refundPaymentAmount: { type: Number, default: 0 },
    settlementStatus: {
      type: String,
      enum: ['pending', 'partially_refunded', 'refunded'],
      default: 'pending'
    },
    settlementStartedAt: Date,
    orderAdjustmentApplied: { type: Boolean, default: false },
    orderAdjustmentAmount: { type: Number, default: 0 },
    orderPendingBeforeAdjustment: { type: Number, default: 0 },
    cashRefundAmount: { type: Number, default: 0 },
    refundPaidAmount: { type: Number, default: 0 },
    refundRemainingAmount: { type: Number, default: 0 },
    refundPayments: [{
      payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', default: null },
      amount: { type: Number, min: 0, default: 0 },
      paymentMethod: { type: String, enum: ['cash', 'upi', 'bank_transfer'], default: 'cash' },
      receiptNumber: { type: String, default: '' },
      transactionId: { type: String, default: '' },
      upiReference: { type: String, default: '' },
      paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      paidAt: { type: Date, default: Date.now },
      note: { type: String, default: '' }
    }],
    stockRestored: { type: Boolean, default: false },
    cancelledAt: Date,
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    cancellationReason: { type: String, default: '' },
    history: [{
      status: String,
      timestamp: { type: Date, default: Date.now },
      updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      note: String
    }]
  },
  returnFlow: {
    status: {
      type: String,
      enum: ['none', 'return_requested', 'return_assigned', 'return_picked_up', 'refund_pending', 'refunded', 'rejected'],
      default: 'none'
    },
    deliveryPartner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    requestedAt: Date,
    assignedAt: Date,
    pickedUpAt: Date,
    refundPendingAt: Date,
    refundedAt: Date,
    reason: { type: String, default: '' },
    items: [{
      item: { type: mongoose.Schema.Types.ObjectId },
      product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      name: String,
      quantity: { type: Number, min: 1 },
      amount: { type: Number, default: 0 },
      isRefundable: { type: Boolean, default: true }
    }],
    refundAmount: { type: Number, default: 0 },
    refundMethod: { type: String, enum: ['cash', 'upi', 'bank_transfer'], default: 'cash' },
    refundDetails: {
      upiId: { type: String, trim: true, default: '' },
      accountHolderName: { type: String, trim: true, default: '' },
      bankName: { type: String, trim: true, default: '' },
      accountNumber: { type: String, trim: true, default: '' },
      ifscCode: { type: String, trim: true, uppercase: true, default: '' },
      branchName: { type: String, trim: true, default: '' }
    },
    receivingAddress: {
      fullName: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' },
      addressLine1: { type: String, trim: true, default: '' },
      addressLine2: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
      pincode: { type: String, trim: true, default: '' },
      landmark: { type: String, trim: true, default: '' },
      latitude: Number,
      longitude: Number
    },
    remainingAdjustmentAmount: { type: Number, default: 0 },
    refundPaymentAmount: { type: Number, default: 0 },
    stockRestored: { type: Boolean, default: false },
    history: [{
      status: String,
      timestamp: { type: Date, default: Date.now },
      updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      note: String
    }]
  },
  invoiceGenerated: {
    type: Boolean,
    default: false
  },
  invoice: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Invoice'
  },
  cancellationReason: String,
  cancellationPreviousStatus: String,
  uncancelledAt: Date,
  returnReason: String,
  refundReason: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

orderSchema.index({ customer: 1, orderType: 1, orderStatus: 1, remainingAmount: 1 });
orderSchema.index({ parentOrder: 1, orderType: 1, createdAt: -1 });
orderSchema.index({ deliveryPartner: 1, orderStatus: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ expectedShipmentDate: 1, orderStatus: 1, createdAt: -1 });
orderSchema.index({ deliveryDate: 1, orderStatus: 1, createdAt: -1 });
orderSchema.index({ 'statusHistory.timestamp': -1 });

const Order = mongoose.model('Order', orderSchema);

export default Order;