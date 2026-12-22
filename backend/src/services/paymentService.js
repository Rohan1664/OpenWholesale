import Payment from '../models/Payment.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import { createInvoice } from './invoiceService.js';

export const processPayment = async (paymentData) => {
  try {
    const { orderId, amount, paymentMethod, collectedBy, transactionId, upiReference, notes } = paymentData;

    const order = await Order.findById(orderId).populate('customer');

    if (!order) {
      throw new Error('Order not found');
    }

    if (order.paymentStatus === 'fully_paid') {
      throw new Error('Order is already fully paid');
    }

    if (amount > order.remainingAmount) {
      throw new Error(`Payment amount cannot exceed remaining balance of ₹${order.remainingAmount}`);
    }

    // Create payment record
    const payment = await Payment.create({
      order: orderId,
      customer: order.customer._id,
      amount,
      paymentMethod,
      paymentStatus: 'completed',
      transactionId,
      upiReference,
      collectedBy,
      collectionDate: new Date(),
      notes
    });

    // Update order payment details
    order.paidAmount += amount;
    order.remainingAmount = order.totalAmount - order.paidAmount;

    if (order.remainingAmount === 0) {
      order.paymentStatus = 'fully_paid';
      order.paymentDueDate = undefined;
    } else if (order.paidAmount > 0) {
      order.paymentStatus = 'partially_paid';
    }

    await order.save();

    // Update customer outstanding balance
    await User.findByIdAndUpdate(order.customer._id, {
      outstandingBalance: order.remainingAmount
    });

    // Generate invoice if order is delivered and fully paid
    if (order.orderStatus === 'delivered' && order.paymentStatus === 'fully_paid' && !order.invoiceGenerated) {
      const invoice = await createInvoice(order, order.customer, collectedBy);
      order.invoiceGenerated = true;
      order.invoice = invoice._id;
      await order.save();
    }

    return {
      payment,
      order: {
        orderNumber: order.orderNumber,
        totalAmount: order.totalAmount,
        paidAmount: order.paidAmount,
        remainingAmount: order.remainingAmount,
        paymentStatus: order.paymentStatus,
        paymentDueDate: order.paymentDueDate
      }
    };
  } catch (error) {
    console.error('Error processing payment:', error);
    throw error;
  }
};

export const calculatePaymentStatus = (totalAmount, paidAmount) => {
  if (paidAmount === 0) {
    return 'pending';
  } else if (paidAmount >= totalAmount) {
    return 'fully_paid';
  } else {
    return 'partially_paid';
  }
};

export const getOutstandingBalances = async () => {
  const orders = await Order.find({
    orderType: { $ne: 'refund' },
    paymentStatus: { $in: ['pending', 'partially_paid'] }
  })
    .populate('customer', 'name email phone outstandingBalance')
    .sort('paymentDueDate');

  return orders.map(order => ({
    orderNumber: order.orderNumber,
    customer: order.customer,
    totalAmount: order.totalAmount,
    paidAmount: order.paidAmount,
    remainingAmount: order.remainingAmount,
    paymentStatus: order.paymentStatus,
    dueDate: order.paymentDueDate,
    isOverdue: order.paymentDueDate && order.paymentDueDate < new Date()
  }));
};