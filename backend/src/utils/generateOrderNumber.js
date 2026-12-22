import Counter from '../models/Counter.js';

const nextSequence = async (key) => {
  const counter = await Counter.findOneAndUpdate(
    { key },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  return counter.seq;
};

export const generateOrderNumber = async () => {
  const seq = await nextSequence('order');
  return `MTO-${String(seq).padStart(4, '0')}`;
};


export const generateRefundOrderNumber = async () => {
  const seq = await nextSequence('refund-order');
  return `REF-${String(seq).padStart(4, '0')}`;
};

export const generateProductId = async () => {
  const seq = await nextSequence('product');
  return `MTP-${String(seq).padStart(4, '0')}`;
};

export const generateInvoiceNumber = async () => {
  const seq = await nextSequence('invoice');
  return `INV-${String(seq).padStart(4, '0')}`;
};
