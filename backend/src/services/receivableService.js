import mongoose from 'mongoose';
import Order from '../models/Order.js';
import User from '../models/User.js';
import Payment from '../models/Payment.js';

const roundMoney = (value) => Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

// Credits/receivable rule:
//   remaining opening credit + unpaid balance of DELIVERED orders only.
// An opening-credit payment is a standalone customer-ledger payment and is
// allowed only after every normal order is fully paid.
export const calculateCustomerReceivable = async (customerId) => {
  const id = typeof customerId === 'string' ? new mongoose.Types.ObjectId(customerId) : customerId;
  const customer = await User.findOne({ _id: id, role: 'customer' }).select('openingCredit').lean();
  if (!customer) return 0;

  const [orderResult, creditResult] = await Promise.all([
    Order.aggregate([
      { $match: { customer: id, orderStatus: 'delivered' } },
      {
        $lookup: {
          from: 'payments',
          let: { orderId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$order', '$$orderId'] },
                paymentStatus: { $in: ['completed', 'refunded'] }
              }
            },
            { $group: { _id: null, total: { $sum: '$amount' } } }
          ],
          as: 'ledgerPayments'
        }
      },
      {
        $project: {
          balance: {
            $max: [
              0,
              { $subtract: [{ $ifNull: ['$totalAmount', 0] }, { $ifNull: [{ $arrayElemAt: ['$ledgerPayments.total', 0] }, 0] }] }
            ]
          }
        }
      },
      { $group: { _id: null, total: { $sum: '$balance' } } }
    ]),
    Payment.aggregate([
      { $match: { customer: id, paymentType: 'credit', paymentStatus: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ])
  ]);

  const openingCreditRemaining = Math.max(
    0,
    Number(customer.openingCredit || 0) - Number(creditResult[0]?.total || 0)
  );

  return roundMoney(openingCreditRemaining + Number(orderResult[0]?.total || 0));
};

export const calculateOpeningCreditRemaining = async (customerId) => {
  const id = typeof customerId === 'string' ? new mongoose.Types.ObjectId(customerId) : customerId;
  const customer = await User.findOne({ _id: id, role: 'customer' }).select('openingCredit').lean();
  if (!customer) return 0;
  const paid = await Payment.aggregate([
    { $match: { customer: id, paymentType: 'credit', paymentStatus: 'completed' } },
    { $group: { _id: null, total: { $sum: '$amount' } } }
  ]);
  return roundMoney(Math.max(0, Number(customer.openingCredit || 0) - Number(paid[0]?.total || 0)));
};

export const syncCustomerReceivable = async (customerId) => {
  const outstandingBalance = await calculateCustomerReceivable(customerId);
  await User.findByIdAndUpdate(customerId, { outstandingBalance });
  return outstandingBalance;
};
