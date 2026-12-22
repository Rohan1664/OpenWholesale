import Invoice from '../models/Invoice.js';
import { generateInvoiceNumber } from '../utils/generateOrderNumber.js';

export const createInvoice = async (order, customer, generatedBy) => {
  const existing = await Invoice.findOne({ order: order._id });
  if (existing) return existing;

  const invoiceData = {
    invoiceNumber: await generateInvoiceNumber(),
    order: order._id,
    customer: customer._id,
    items: order.items.map(item => ({
      product: item.product,
      name: item.name,
      brand: item.brand,
      quantity: item.quantity,
      unit: item.unit,
      price: item.price,
      discount: item.discount || 0,
      total: item.totalPrice
    })),
    subtotal: order.subtotal,
    discount: order.discount,
    couponCode: order.couponCode,
    tax: order.tax,
    deliveryCharge: order.deliveryCharge,
    totalAmount: order.totalAmount,
    paidAmount: order.paidAmount,
    remainingAmount: order.remainingAmount,
    paymentStatus: order.paymentStatus,
    invoiceDate: new Date(),
    dueDate: order.paymentDueDate,
    generatedBy: generatedBy || order.deliveryPartner || order.customer
  };

  return Invoice.create(invoiceData);
};

export const getInvoiceByOrderId = async (orderId) =>
  Invoice.findOne({ order: orderId })
    .populate('order', 'orderNumber')
    .populate('customer', 'name email phone');

export const getInvoiceByNumber = async (invoiceNumber) =>
  Invoice.findOne({ invoiceNumber })
    .populate('order', 'orderNumber')
    .populate('customer', 'name email phone');
