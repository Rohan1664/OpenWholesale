import { generateInvoiceNumber } from './generateOrderNumber.js';

export const generateInvoiceData = async (order, customer) => {
  return {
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
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    dueDate: order.paymentDueDate,
    generatedBy: order.deliveryPartner || order.customer
  };
};