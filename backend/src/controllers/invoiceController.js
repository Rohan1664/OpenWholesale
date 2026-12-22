import asyncHandler from 'express-async-handler';
import Invoice from '../models/Invoice.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import { createInvoice } from '../services/invoiceService.js';
import { generateInvoicePdfBuffer } from '../utils/simplePdf.js';

// @desc    Get invoice by order ID
// @route   GET /api/invoices/order/:orderId
// @access  Customer/Admin/Delivery
export const getInvoiceByOrder = asyncHandler(async (req, res) => {
  const deliveredOrder = await Order.findById(req.params.orderId).select('orderStatus customer');
  if (!deliveredOrder) { res.status(404); throw new Error('Order not found'); }
  if (deliveredOrder.orderStatus !== 'delivered') { res.status(409); throw new Error('Invoice is available only after the order is delivered'); }
  let invoice = await Invoice.findOne({ order: req.params.orderId })
    .populate('order', 'orderNumber')
    .populate('customer', 'name email phone');

  // Invoice generation is intentionally lazy so marking an order delivered stays fast.
  if (!invoice) {
    const order = await Order.findById(req.params.orderId).populate('customer', 'name ownerName shopName email phone registeredLocation');
    const customer = await User.findById(order.customer?._id || order.customer);
    invoice = await createInvoice(order, customer, req.user.id);
    order.invoiceGenerated = true;
    order.invoice = invoice._id;
    await order.save();
    invoice = await Invoice.findById(invoice._id)
      .populate('order', 'orderNumber')
      .populate('customer', 'name email phone');
  }

  // Check authorization
  if (req.user.role === 'customer' && invoice.customer._id.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Not authorized to view this invoice');
  }

  res.json({
    success: true,
    data: invoice
  });
});

// @desc    Get all invoices for customer
// @route   GET /api/invoices/my-invoices
// @access  Customer
export const getMyInvoices = asyncHandler(async (req, res) => {
  const deliveredOrderIds = await Order.find({ customer: req.user.id, orderStatus: 'delivered' }).distinct('_id');
  const invoices = await Invoice.find({ customer: req.user.id, order: { $in: deliveredOrderIds } })
    .populate('order', 'orderNumber')
    .sort('-createdAt');

  res.json({
    success: true,
    data: invoices
  });
});


// @desc    Download / preview invoice PDF by order ID
// @route   GET /api/invoices/order/:orderId/pdf
// @access  Customer/Admin/Delivery
export const getInvoicePdfByOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.orderId)
    .populate('customer', 'name ownerName shopName email phone registeredLocation')
    .populate('deliveryPartner', 'name phone');
  if (!order) { res.status(404); throw new Error('Order not found'); }
  if (order.orderStatus !== 'delivered') { res.status(409); throw new Error('Invoice is available only after the order is delivered'); }

  const customer = order.customer;
  if (req.user.role === 'customer' && customer?._id?.toString() !== req.user.id) {
    res.status(403); throw new Error('Not authorized to view this invoice');
  }

  let invoice = await Invoice.findOne({ order: order._id });
  if (!invoice) {
    const fullCustomer = await User.findById(customer?._id || order.customer);
    invoice = await createInvoice(order, fullCustomer, req.user.id);
    order.invoiceGenerated = true;
    order.invoice = invoice._id;
    await order.save();
  }

  const buffer = generateInvoicePdfBuffer({ order, customer, invoice });
  const disposition = String(req.query.download || '').toLowerCase() === 'true' ? 'attachment' : 'inline';
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `${disposition}; filename="${invoice.invoiceNumber}.pdf"`);
  res.setHeader('Content-Length', buffer.length);
  res.send(buffer);
});

// @desc    Get all invoices (admin)
// @route   GET /api/invoices
// @access  Admin
export const getAllInvoices = asyncHandler(async (req, res) => {
  const pageSize = Number(req.query.pageSize) || 20;
  const page = Number(req.query.page) || 1;
  const deliveredOrderIds = await Order.find({ orderStatus: 'delivered' }).distinct('_id');
  const filter = { order: { $in: deliveredOrderIds } };

  const count = await Invoice.countDocuments(filter);
  const invoices = await Invoice.find(filter)
    .populate('order', 'orderNumber')
    .populate('customer', 'name email')
    .sort('-createdAt')
    .limit(pageSize)
    .skip(pageSize * (page - 1));

  res.json({
    success: true,
    data: {
      invoices,
      page,
      pages: Math.ceil(count / pageSize),
      total: count
    }
  });
});