import Order from '../models/Order.js';
import Invoice from '../models/Invoice.js';
import Payment from '../models/Payment.js';
import Product from '../models/Product.js';
import User from '../models/User.js';

const SALES_EXCLUDED_STATUSES = ['cancelled', 'returned', 'refunded'];
const MAX_PAGE_SIZE = 100;
const round = (value) => Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const searchRegex = (value) => value ? new RegExp(escapeRegex(String(value).trim()), 'i') : null;

const parsePaging = (query = {}) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Number.parseInt(query.pageSize, 10) || 20));
  return { page, pageSize };
};

const parseDate = (value, endOfDay = false) => {
  if (!value) return null;
  const date = new Date(`${String(value).slice(0, 10)}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}+05:30`);
  return Number.isNaN(date.getTime()) ? null : date;
};

const dateMatch = (field, query = {}) => {
  const from = parseDate(query.dateFrom);
  const to = parseDate(query.dateTo, true);
  if (!from && !to) return null;
  const range = {};
  if (from) range.$gte = from;
  if (to) range.$lte = to;
  return { [field]: range };
};

const safeSort = (query, sortMap, fallbackField, fallbackOrder = 'desc') => {
  const requested = String(query.sortBy || '');
  const field = sortMap[requested] || sortMap[fallbackField] || fallbackField;
  const direction = String(query.sortOrder || fallbackOrder).toLowerCase() === 'asc' ? 1 : -1;
  return { field, direction };
};

const runPagedAggregate = async ({ model, pipeline, query, sortMap, fallbackSort, fallbackOrder = 'desc', summaryStage }) => {
  const { page, pageSize } = parsePaging(query);
  const { field, direction } = safeSort(query, sortMap, fallbackSort, fallbackOrder);
  const facets = {
    rows: [
      { $sort: { [field]: direction, _id: 1 } },
      { $skip: (page - 1) * pageSize },
      { $limit: pageSize }
    ],
    count: [{ $count: 'total' }]
  };
  if (summaryStage) facets.summary = [summaryStage];
  const [result = {}] = await model.aggregate([...pipeline, { $facet: facets }]);
  const total = result.count?.[0]?.total || 0;
  return {
    rows: result.rows || [],
    pagination: { page, pageSize, pages: Math.max(1, Math.ceil(total / pageSize)), total },
    summary: result.summary?.[0] || {}
  };
};

const runAllAggregate = async ({ model, pipeline, query, sortMap, fallbackSort, fallbackOrder = 'desc' }) => {
  const { field, direction } = safeSort(query, sortMap, fallbackSort, fallbackOrder);
  return model.aggregate([...pipeline, { $sort: { [field]: direction, _id: 1 } }]);
};

const sumOrderQuantity = {
  $reduce: {
    input: { $ifNull: ['$items', []] },
    initialValue: 0,
    in: { $add: ['$$value', { $max: [0, { $subtract: [{ $ifNull: ['$$this.quantity', 0] }, { $ifNull: ['$$this.returnedQuantity', 0] }] }] }] }
  }
};

const buildSalesByCustomer = (query) => {
  const regex = searchRegex(query.search);
  const match = { orderStatus: { $nin: SALES_EXCLUDED_STATUSES } };
  Object.assign(match, dateMatch('createdAt', query) || {});
  const pipeline = [
    { $match: match },
    { $lookup: { from: 'users', localField: 'customer', foreignField: '_id', as: 'customerDoc' } },
    { $unwind: { path: '$customerDoc', preserveNullAndEmptyArrays: true } }
  ];
  if (regex) pipeline.push({ $match: { $or: [{ 'customerDoc.shopName': regex }, { 'customerDoc.name': regex }, { 'customerDoc.phone': regex }, { orderNumber: regex }] } });
  pipeline.push(
    {
      $group: {
        _id: '$customer',
        customerName: { $first: { $ifNull: ['$customerDoc.shopName', '$customerDoc.name'] } },
        phone: { $first: '$customerDoc.phone' },
        orderCount: { $sum: 1 },
        quantitySold: { $sum: sumOrderQuantity },
        salesBeforeTax: { $sum: { $max: [0, { $subtract: [{ $ifNull: ['$subtotal', 0] }, { $ifNull: ['$discount', 0] }] }] } },
        totalSales: { $sum: { $max: [0, { $subtract: [{ $ifNull: ['$subtotal', 0] }, { $ifNull: ['$discount', 0] }] }] } }
      }
    },
    { $project: { customerName: { $ifNull: ['$customerName', 'Unknown Customer'] }, phone: 1, orderCount: 1, quantitySold: 1, salesBeforeTax: { $round: ['$salesBeforeTax', 2] }, totalSales: { $round: ['$totalSales', 2] } } }
  );
  return pipeline;
};

const salesByCustomer = {
  title: 'Sales by Customer',
  section: 'Sales',
  model: Order,
  sortMap: { customerName: 'customerName', orderCount: 'orderCount', quantitySold: 'quantitySold', salesBeforeTax: 'salesBeforeTax', totalSales: 'totalSales' },
  fallbackSort: 'totalSales',
  build: buildSalesByCustomer,
  summary: { $group: { _id: null, customers: { $sum: 1 }, orders: { $sum: '$orderCount' }, quantitySold: { $sum: '$quantitySold' }, salesBeforeTax: { $sum: '$salesBeforeTax' }, totalSales: { $sum: '$totalSales' } } },
  summaryRow: (s) => ({ customerName: `Total Customers: ${s.customers || 0}`, orderCount: s.orders || 0, quantitySold: s.quantitySold || 0, salesBeforeTax: s.salesBeforeTax || 0, totalSales: s.totalSales || 0 }),
  pdfColumns: [
    ['Customer', 'customerName', 185], ['Orders', 'orderCount', 68], ['Qty', 'quantitySold', 65], ['Net Sales (Excl. GST/Delivery)', 'totalSales', 205, 'money']
  ]
};

const buildSalesByItem = (query) => {
  const regex = searchRegex(query.search);
  const match = { orderStatus: { $nin: SALES_EXCLUDED_STATUSES } };
  Object.assign(match, dateMatch('createdAt', query) || {});
  const pipeline = [
    { $match: match },
    { $unwind: '$items' },
    { $set: { netQuantity: { $max: [0, { $subtract: [{ $ifNull: ['$items.quantity', 0] }, { $ifNull: ['$items.returnedQuantity', 0] }] }] } } },
    { $set: { netSales: { $cond: [{ $gt: [{ $ifNull: ['$items.quantity', 0] }, 0] }, { $multiply: [{ $ifNull: ['$items.totalPrice', 0] }, { $divide: ['$netQuantity', '$items.quantity'] }] }, 0] } } }
  ];
  if (regex) pipeline.push({ $match: { $or: [{ 'items.name': regex }, { 'items.sku': regex }, { 'items.brand': regex }] } });
  pipeline.push(
    {
      $group: {
        _id: { product: '$items.product', sku: '$items.sku' },
        itemName: { $first: '$items.name' }, sku: { $first: '$items.sku' }, brand: { $first: '$items.brand' },
        quantitySold: { $sum: '$netQuantity' }, salesAmount: { $sum: '$netSales' }
      }
    },
    { $set: { averageSellingPrice: { $cond: [{ $gt: ['$quantitySold', 0] }, { $divide: ['$salesAmount', '$quantitySold'] }, 0] } } },
    { $project: { itemName: 1, sku: 1, brand: 1, quantitySold: 1, salesAmount: { $round: ['$salesAmount', 2] }, averageSellingPrice: { $round: ['$averageSellingPrice', 2] } } }
  );
  return pipeline;
};

const salesByItem = {
  title: 'Sales by Item', section: 'Sales', model: Order,
  sortMap: { itemName: 'itemName', sku: 'sku', quantitySold: 'quantitySold', salesAmount: 'salesAmount', averageSellingPrice: 'averageSellingPrice' }, fallbackSort: 'salesAmount', build: buildSalesByItem,
  summary: { $group: { _id: null, items: { $sum: 1 }, quantitySold: { $sum: '$quantitySold' }, totalSales: { $sum: '$salesAmount' } } },
  summaryRow: (s) => ({ itemName: `Total Items: ${s.items || 0}`, quantitySold: s.quantitySold || 0, averageSellingPrice: s.quantitySold ? (s.totalSales || 0) / s.quantitySold : 0, salesAmount: s.totalSales || 0 }),
  pdfColumns: [['Item', 'itemName', 170], ['SKU', 'sku', 95], ['Qty Sold', 'quantitySold', 70], ['Avg Price', 'averageSellingPrice', 95, 'money'], ['Sales', 'salesAmount', 98, 'money']]
};

const buildSalesByDeliveryPartner = (query) => {
  const regex = searchRegex(query.search);
  const match = {
    orderStatus: { $nin: SALES_EXCLUDED_STATUSES },
    deliveryPartner: { $ne: null }
  };
  Object.assign(match, dateMatch('createdAt', query) || {});
  const pipeline = [
    { $match: match },
    { $lookup: { from: 'users', localField: 'deliveryPartner', foreignField: '_id', as: 'partner' } },
    { $unwind: { path: '$partner', preserveNullAndEmptyArrays: false } },
    { $set: { deliveryPartnerName: { $ifNull: ['$partner.name', 'Unknown Partner'] }, partnerPhone: '$partner.phone' } }
  ];
  if (regex) pipeline.push({ $match: { $or: [{ deliveryPartnerName: regex }, { partnerPhone: regex }, { orderNumber: regex }] } });
  pipeline.push(
    {
      $group: {
        _id: '$deliveryPartner',
        deliveryPartner: { $first: '$deliveryPartnerName' },
        phone: { $first: '$partnerPhone' },
        orderCount: { $sum: 1 },
        itemsSold: { $sum: sumOrderQuantity },
        totalSales: { $sum: { $ifNull: ['$totalAmount', 0] } }
      }
    },
    { $project: { deliveryPartner: 1, phone: 1, orderCount: 1, itemsSold: 1, totalSales: { $round: ['$totalSales', 2] } } }
  );
  return pipeline;
};

const salesByDeliveryPartner = {
  title: 'Sales by Delivery Partner', section: 'Sales', model: Order,
  sortMap: { deliveryPartner: 'deliveryPartner', phone: 'phone', orderCount: 'orderCount', itemsSold: 'itemsSold', totalSales: 'totalSales' }, fallbackSort: 'totalSales', build: buildSalesByDeliveryPartner,
  summary: { $group: { _id: null, deliveryPartners: { $sum: 1 }, orders: { $sum: '$orderCount' }, itemsSold: { $sum: '$itemsSold' }, totalSales: { $sum: '$totalSales' } } },
  summaryRow: (s) => ({ deliveryPartner: `Total Partners: ${s.deliveryPartners || 0}`, orderCount: s.orders || 0, itemsSold: s.itemsSold || 0, totalSales: s.totalSales || 0 }),
  pdfColumns: [['Delivery Partner', 'deliveryPartner', 165], ['Phone', 'phone', 105], ['Orders', 'orderCount', 70], ['Items', 'itemsSold', 70], ['Total Sales', 'totalSales', 118, 'money']]
};

const buildInventorySummary = (query) => {
  const regex = searchRegex(query.search);
  const pipeline = [
    { $lookup: { from: 'categories', localField: 'category', foreignField: '_id', as: 'categoryDoc' } },
    { $unwind: { path: '$categoryDoc', preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: 'orders', let: { productId: '$_id' }, as: 'movement', pipeline: [
          { $match: { orderStatus: { $nin: SALES_EXCLUDED_STATUSES } } },
          { $unwind: '$items' },
          { $match: { $expr: { $eq: ['$items.product', '$$productId'] } } },
          { $group: { _id: null, quantityOut: { $sum: { $max: [0, { $subtract: [{ $ifNull: ['$items.quantity', 0] }, { $ifNull: ['$items.returnedQuantity', 0] }] }] } } } }
        ]
      }
    },
    { $set: { quantityOut: { $ifNull: [{ $arrayElemAt: ['$movement.quantityOut', 0] }, 0] }, categoryName: { $ifNull: ['$categoryDoc.name', 'Uncategorized'] } } },
    { $set: { stockAdded: { $max: [0, { $subtract: [{ $add: [{ $ifNull: ['$stock', 0] }, '$quantityOut'] }, { $ifNull: ['$openingInventory', 0] }] }] }, inventoryValue: { $multiply: [{ $ifNull: ['$stock', 0] }, { $ifNull: ['$price', 0] }] } } }
  ];
  if (regex) pipeline.push({ $match: { $or: [{ name: regex }, { sku: regex }, { brand: regex }, { categoryName: regex }] } });
  pipeline.push({ $project: { name: 1, sku: 1, brand: 1, categoryName: 1, unit: 1, openingInventory: 1, stockAdded: 1, quantityOut: 1, stock: 1, inventoryValue: { $round: ['$inventoryValue', 2] } } });
  return pipeline;
};

const inventorySummary = {
  title: 'Inventory Summary', section: 'Inventory', model: Product,
  sortMap: { name: 'name', sku: 'sku', categoryName: 'categoryName', openingInventory: 'openingInventory', stockAdded: 'stockAdded', quantityOut: 'quantityOut', stock: 'stock', inventoryValue: 'inventoryValue' }, fallbackSort: 'name', fallbackOrder: 'asc', build: buildInventorySummary,
  summary: { $group: { _id: null, products: { $sum: 1 }, openingInventory: { $sum: '$openingInventory' }, stockAdded: { $sum: '$stockAdded' }, quantityOut: { $sum: '$quantityOut' }, stockOnHand: { $sum: '$stock' }, outOfStock: { $sum: { $cond: [{ $lte: ['$stock', 0] }, 1, 0] } }, inventoryValue: { $sum: '$inventoryValue' } } },
  summaryRow: (s) => ({ name: `Total Items: ${s.products || 0}`, openingInventory: s.openingInventory || 0, stockAdded: s.stockAdded || 0, quantityOut: s.quantityOut || 0, stock: s.stockOnHand || 0, inventoryValue: s.inventoryValue || 0 }),
  pdfColumns: [['Item', 'name', 145], ['SKU', 'sku', 82], ['Opening', 'openingInventory', 62], ['Added', 'stockAdded', 62], ['Out', 'quantityOut', 55], ['On Hand', 'stock', 60], ['Value', 'inventoryValue', 62, 'money']]
};


const buildAbcClassification = (query) => {
  const regex = searchRegex(query.search);
  const match = { orderStatus: { $nin: SALES_EXCLUDED_STATUSES } };
  Object.assign(match, dateMatch('createdAt', query) || {});
  const pipeline = [
    { $match: match },
    { $unwind: '$items' },
    { $set: { netQuantity: { $max: [0, { $subtract: [{ $ifNull: ['$items.quantity', 0] }, { $ifNull: ['$items.returnedQuantity', 0] }] }] } } },
    { $set: { netSales: { $cond: [{ $gt: [{ $ifNull: ['$items.quantity', 0] }, 0] }, { $multiply: [{ $ifNull: ['$items.totalPrice', 0] }, { $divide: ['$netQuantity', '$items.quantity'] }] }, 0] } } },
    {
      $group: {
        _id: { product: '$items.product', sku: '$items.sku' },
        itemName: { $first: '$items.name' },
        sku: { $first: '$items.sku' },
        brand: { $first: '$items.brand' },
        quantitySold: { $sum: '$netQuantity' },
        salesAmount: { $sum: '$netSales' }
      }
    }
  ];
  pipeline.push(
    {
      $setWindowFields: {
        sortBy: { salesAmount: -1 },
        output: {
          cumulativeSales: { $sum: '$salesAmount', window: { documents: ['unbounded', 'current'] } },
          grandSales: { $sum: '$salesAmount', window: { documents: ['unbounded', 'unbounded'] } }
        }
      }
    },
    {
      $set: {
        contributionPercent: { $cond: [{ $gt: ['$grandSales', 0] }, { $multiply: [{ $divide: ['$salesAmount', '$grandSales'] }, 100] }, 0] },
        cumulativePercent: { $cond: [{ $gt: ['$grandSales', 0] }, { $multiply: [{ $divide: ['$cumulativeSales', '$grandSales'] }, 100] }, 0] }
      }
    },
    {
      $set: {
        classification: {
          $switch: {
            branches: [
              { case: { $lt: [{ $subtract: ['$cumulativePercent', '$contributionPercent'] }, 80] }, then: 'A' },
              { case: { $lt: [{ $subtract: ['$cumulativePercent', '$contributionPercent'] }, 95] }, then: 'B' }
            ],
            default: 'C'
          }
        }
      }
    },
    ...(regex ? [{ $match: { $or: [{ itemName: regex }, { sku: regex }, { brand: regex }] } }] : []),
    {
      $project: {
        itemName: { $ifNull: ['$itemName', 'Unknown Item'] }, sku: 1, brand: 1, quantitySold: 1,
        salesAmount: { $round: ['$salesAmount', 2] }, contributionPercent: { $round: ['$contributionPercent', 2] },
        cumulativePercent: { $round: ['$cumulativePercent', 2] }, classification: 1
      }
    }
  );
  return pipeline;
};

const abcClassification = {
  title: 'ABC Classification', section: 'Inventory', model: Order,
  sortMap: { itemName: 'itemName', sku: 'sku', brand: 'brand', quantitySold: 'quantitySold', salesAmount: 'salesAmount', contributionPercent: 'contributionPercent', cumulativePercent: 'cumulativePercent', classification: 'classification' },
  fallbackSort: 'salesAmount', build: buildAbcClassification,
  summary: { $group: { _id: null, items: { $sum: 1 }, quantitySold: { $sum: '$quantitySold' }, totalSales: { $sum: '$salesAmount' }, aItems: { $sum: { $cond: [{ $eq: ['$classification', 'A'] }, 1, 0] } }, bItems: { $sum: { $cond: [{ $eq: ['$classification', 'B'] }, 1, 0] } }, cItems: { $sum: { $cond: [{ $eq: ['$classification', 'C'] }, 1, 0] } } } },
  summaryRow: (s) => ({ itemName: `Total Items: ${s.items || 0}`, quantitySold: s.quantitySold || 0, salesAmount: s.totalSales || 0, contributionPercent: s.items ? 100 : 0, cumulativePercent: s.items ? 100 : 0, classification: `A:${s.aItems || 0} B:${s.bItems || 0} C:${s.cItems || 0}` }),
  pdfColumns: [['Item', 'itemName', 155], ['SKU', 'sku', 82], ['Qty Sold', 'quantitySold', 62], ['Sales', 'salesAmount', 90, 'money'], ['Contribution %', 'contributionPercent', 75], ['Cumulative %', 'cumulativePercent', 75], ['Class', 'classification', 48]]
};

const buildCustomerBalanceSummary = (query) => {
  const regex = searchRegex(query.search);
  const pipeline = [{ $match: { role: 'customer' } }];
  if (regex) pipeline.push({ $match: { $or: [{ shopName: regex }, { name: regex }, { phone: regex }, { email: regex }] } });
  pipeline.push(
    {
      $lookup: {
        from: 'orders', let: { customerId: '$_id' }, as: 'sales', pipeline: [
          { $match: { $expr: { $eq: ['$customer', '$$customerId'] }, orderStatus: 'delivered' } },
          { $group: { _id: null, invoicedAmount: { $sum: '$totalAmount' } } }
        ]
      }
    },
    {
      $lookup: {
        from: 'payments', let: { customerId: '$_id' }, as: 'payments', pipeline: [
          { $match: { $expr: { $eq: ['$customer', '$$customerId'] } } },
          { $group: {
            _id: null,
            amountReceived: { $sum: { $cond: [{ $and: [{ $in: ['$paymentType', ['order', 'credit']] }, { $eq: ['$paymentStatus', 'completed'] }] }, { $abs: '$amount' }, 0] } },
            refundAmount: { $sum: { $cond: [{ $eq: ['$paymentType', 'refund'] }, { $abs: '$amount' }, 0] } }
          } }
        ]
      }
    },
    { $set: { customerName: { $ifNull: ['$shopName', '$name'] }, invoicedAmount: { $ifNull: [{ $arrayElemAt: ['$sales.invoicedAmount', 0] }, 0] }, amountReceived: { $ifNull: [{ $arrayElemAt: ['$payments.amountReceived', 0] }, 0] }, refundAmount: { $ifNull: [{ $arrayElemAt: ['$payments.refundAmount', 0] }, 0] } } },
    { $set: { closingBalance: { $max: [0, { $add: [{ $ifNull: ['$openingCredit', 0] }, '$invoicedAmount', { $multiply: [-1, '$amountReceived'] }, '$refundAmount'] }] } } },
    { $project: { customerName: 1, phone: 1, openingCredit: 1, invoicedAmount: { $round: ['$invoicedAmount', 2] }, amountReceived: { $round: ['$amountReceived', 2] }, closingBalance: { $round: ['$closingBalance', 2] } } }
  );
  return pipeline;
};

const customerBalanceSummary = {
  title: 'Customer Balance Summary', section: 'Receivables', model: User,
  sortMap: { customerName: 'customerName', openingCredit: 'openingCredit', invoicedAmount: 'invoicedAmount', amountReceived: 'amountReceived', closingBalance: 'closingBalance' }, fallbackSort: 'closingBalance', build: buildCustomerBalanceSummary,
  summary: { $group: { _id: null, customers: { $sum: 1 }, openingCredit: { $sum: '$openingCredit' }, invoicedAmount: { $sum: '$invoicedAmount' }, amountReceived: { $sum: '$amountReceived' }, closingBalance: { $sum: '$closingBalance' } } },
  summaryRow: (s) => ({ customerName: `Total Customers: ${s.customers || 0}`, openingCredit: s.openingCredit || 0, invoicedAmount: s.invoicedAmount || 0, amountReceived: s.amountReceived || 0, closingBalance: s.closingBalance || 0 }),
  pdfColumns: [['Customer', 'customerName', 165], ['Opening', 'openingCredit', 90, 'money'], ['Invoiced', 'invoicedAmount', 95, 'money'], ['Received', 'amountReceived', 95, 'money'], ['Balance', 'closingBalance', 83, 'money']]
};

const buildAgingSummary = (query) => {
  const regex = searchRegex(query.search);
  const pipeline = [
    { $match: { orderStatus: 'delivered', remainingAmount: { $gt: 0 } } },
    { $lookup: { from: 'users', localField: 'customer', foreignField: '_id', as: 'customerDoc' } },
    { $unwind: { path: '$customerDoc', preserveNullAndEmptyArrays: true } },
    { $set: { customerName: { $ifNull: ['$customerDoc.shopName', '$customerDoc.name'] }, dueDateValue: { $ifNull: ['$paymentDueDate', '$createdAt'] } } },
    { $set: { daysPastDue: { $floor: { $divide: [{ $subtract: [new Date(), '$dueDateValue'] }, 86400000] } } } }
  ];
  if (regex) pipeline.push({ $match: { $or: [{ customerName: regex }, { 'customerDoc.phone': regex }, { orderNumber: regex }] } });
  pipeline.push(
    {
      $group: {
        _id: '$customer', customerName: { $first: '$customerName' }, phone: { $first: '$customerDoc.phone' },
        current: { $sum: { $cond: [{ $lte: ['$daysPastDue', 0] }, '$remainingAmount', 0] } },
        days1To15: { $sum: { $cond: [{ $and: [{ $gte: ['$daysPastDue', 1] }, { $lte: ['$daysPastDue', 15] }] }, '$remainingAmount', 0] } },
        days16To30: { $sum: { $cond: [{ $and: [{ $gte: ['$daysPastDue', 16] }, { $lte: ['$daysPastDue', 30] }] }, '$remainingAmount', 0] } },
        days31To45: { $sum: { $cond: [{ $and: [{ $gte: ['$daysPastDue', 31] }, { $lte: ['$daysPastDue', 45] }] }, '$remainingAmount', 0] } },
        over45: { $sum: { $cond: [{ $gt: ['$daysPastDue', 45] }, '$remainingAmount', 0] } }, totalOutstanding: { $sum: '$remainingAmount' }
      }
    },
    { $project: { customerName: { $ifNull: ['$customerName', 'Unknown Customer'] }, phone: 1, current: { $round: ['$current', 2] }, days1To15: { $round: ['$days1To15', 2] }, days16To30: { $round: ['$days16To30', 2] }, days31To45: { $round: ['$days31To45', 2] }, over45: { $round: ['$over45', 2] }, totalOutstanding: { $round: ['$totalOutstanding', 2] } } }
  );
  return pipeline;
};

const agingSummary = {
  title: 'Aging Summary', section: 'Receivables', model: Order,
  sortMap: { customerName: 'customerName', current: 'current', days1To15: 'days1To15', days16To30: 'days16To30', days31To45: 'days31To45', over45: 'over45', totalOutstanding: 'totalOutstanding' }, fallbackSort: 'totalOutstanding', build: buildAgingSummary,
  summary: { $group: { _id: null, customers: { $sum: 1 }, current: { $sum: '$current' }, days1To15: { $sum: '$days1To15' }, days16To30: { $sum: '$days16To30' }, days31To45: { $sum: '$days31To45' }, over45: { $sum: '$over45' }, totalOutstanding: { $sum: '$totalOutstanding' } } },
  summaryRow: (s) => ({ customerName: `Total Customers: ${s.customers || 0}`, current: s.current || 0, days1To15: s.days1To15 || 0, days16To30: s.days16To30 || 0, days31To45: s.days31To45 || 0, over45: s.over45 || 0, totalOutstanding: s.totalOutstanding || 0 }),
  pdfColumns: [['Customer', 'customerName', 140], ['Current', 'current', 70, 'money'], ['1-15', 'days1To15', 70, 'money'], ['16-30', 'days16To30', 70, 'money'], ['31-45', 'days31To45', 70, 'money'], ['>45', 'over45', 70, 'money'], ['Total', 'totalOutstanding', 68, 'money']]
};

const buildInvoiceDetails = (query) => {
  const regex = searchRegex(query.search);
  const match = {};
  Object.assign(match, dateMatch('invoiceDate', query) || {});
  const pipeline = [
    { $match: match },
    { $lookup: { from: 'users', localField: 'customer', foreignField: '_id', as: 'customerDoc' } },
    { $unwind: { path: '$customerDoc', preserveNullAndEmptyArrays: true } },
    { $lookup: { from: 'orders', localField: 'order', foreignField: '_id', as: 'orderDoc' } },
    { $unwind: { path: '$orderDoc', preserveNullAndEmptyArrays: true } },
    { $set: { customerName: { $ifNull: ['$customerDoc.shopName', '$customerDoc.name'] }, orderNumber: '$orderDoc.orderNumber' } }
  ];
  if (regex) pipeline.push({ $match: { $or: [{ invoiceNumber: regex }, { orderNumber: regex }, { customerName: regex }, { paymentStatus: regex }] } });
  pipeline.push({ $project: { invoiceNumber: 1, orderNumber: 1, invoiceDate: 1, dueDate: 1, customerName: 1, totalAmount: 1, paidAmount: 1, balanceDue: { $ifNull: ['$remainingAmount', 0] }, paymentStatus: 1 } });
  return pipeline;
};

const invoiceDetails = {
  title: 'Invoice Details', section: 'Receivables', model: Invoice,
  sortMap: { invoiceNumber: 'invoiceNumber', orderNumber: 'orderNumber', invoiceDate: 'invoiceDate', dueDate: 'dueDate', customerName: 'customerName', totalAmount: 'totalAmount', paidAmount: 'paidAmount', balanceDue: 'balanceDue', paymentStatus: 'paymentStatus' }, fallbackSort: 'invoiceDate', build: buildInvoiceDetails,
  summary: { $group: { _id: null, invoices: { $sum: 1 }, totalAmount: { $sum: '$totalAmount' }, paidAmount: { $sum: '$paidAmount' }, balanceDue: { $sum: '$balanceDue' } } },
  summaryRow: (s) => ({ invoiceNumber: `Total Invoices: ${s.invoices || 0}`, totalAmount: s.totalAmount || 0, paidAmount: s.paidAmount || 0, balanceDue: s.balanceDue || 0 }),
  pdfColumns: [['Invoice', 'invoiceNumber', 82], ['Date', 'invoiceDate', 72, 'date'], ['Customer', 'customerName', 135], ['Total', 'totalAmount', 78, 'money'], ['Paid', 'paidAmount', 75, 'money'], ['Balance', 'balanceDue', 78, 'money'], ['Status', 'paymentStatus', 68, 'pretty']]
};

const buildSalesOrderDetails = (query) => {
  const regex = searchRegex(query.search);
  const match = {};
  Object.assign(match, dateMatch('createdAt', query) || {});
  const pipeline = [
    { $match: match },
    { $lookup: { from: 'users', localField: 'customer', foreignField: '_id', as: 'customerDoc' } },
    { $unwind: { path: '$customerDoc', preserveNullAndEmptyArrays: true } },
    { $set: { customerName: { $ifNull: ['$customerDoc.shopName', '$customerDoc.name'] }, quantity: sumOrderQuantity } }
  ];
  if (regex) pipeline.push({ $match: { $or: [{ orderNumber: regex }, { customerName: regex }, { orderStatus: regex }, { paymentStatus: regex }] } });
  pipeline.push({ $project: { orderNumber: 1, orderDate: '$createdAt', customerName: 1, orderStatus: 1, paymentStatus: 1, quantity: 1, totalAmount: 1, paidAmount: 1, balanceDue: { $ifNull: ['$remainingAmount', 0] } } });
  return pipeline;
};

const salesOrderDetails = {
  title: 'Sales Order Details', section: 'Receivables', model: Order,
  sortMap: { orderNumber: 'orderNumber', orderDate: 'orderDate', customerName: 'customerName', orderStatus: 'orderStatus', paymentStatus: 'paymentStatus', quantity: 'quantity', totalAmount: 'totalAmount', paidAmount: 'paidAmount', balanceDue: 'balanceDue' }, fallbackSort: 'orderDate', build: buildSalesOrderDetails,
  summary: { $group: { _id: null, orders: { $sum: 1 }, quantity: { $sum: '$quantity' }, totalAmount: { $sum: '$totalAmount' }, paidAmount: { $sum: '$paidAmount' }, balanceDue: { $sum: '$balanceDue' } } },
  summaryRow: (s) => ({ orderNumber: `Total Orders: ${s.orders || 0}`, quantity: s.quantity || 0, totalAmount: s.totalAmount || 0, paidAmount: s.paidAmount || 0, balanceDue: s.balanceDue || 0 }),
  pdfColumns: [['Order', 'orderNumber', 82], ['Date', 'orderDate', 70, 'date'], ['Customer', 'customerName', 128], ['Qty', 'quantity', 45], ['Total', 'totalAmount', 72, 'money'], ['Paid', 'paidAmount', 65, 'money'], ['Balance', 'balanceDue', 66, 'money']]
};

const buildPaymentsReceived = (query) => {
  const regex = searchRegex(query.search);
  const match = { paymentType: { $in: ['order', 'credit'] }, paymentStatus: 'completed' };
  Object.assign(match, dateMatch('collectionDate', query) || {});
  const pipeline = [
    { $match: match },
    { $lookup: { from: 'users', localField: 'customer', foreignField: '_id', as: 'customerDoc' } },
    { $unwind: { path: '$customerDoc', preserveNullAndEmptyArrays: true } },
    { $lookup: { from: 'orders', localField: 'order', foreignField: '_id', as: 'orderDoc' } },
    { $unwind: { path: '$orderDoc', preserveNullAndEmptyArrays: true } },
    { $lookup: { from: 'users', localField: 'createdBy', foreignField: '_id', as: 'creatorDoc' } },
    { $unwind: { path: '$creatorDoc', preserveNullAndEmptyArrays: true } },
    { $set: { customerName: { $ifNull: ['$customerDoc.shopName', '$customerDoc.name'] }, orderNumber: { $ifNull: ['$orderDoc.orderNumber', 'Opening Credit'] }, reference: { $ifNull: ['$upiReference', '$transactionId'] }, receivedBy: { $ifNull: ['$creatorDoc.name', 'System'] } } }
  ];
  if (regex) pipeline.push({ $match: { $or: [{ receiptNumber: regex }, { customerName: regex }, { orderNumber: regex }, { reference: regex }, { paymentMethod: regex }, { receivedBy: regex }] } });
  pipeline.push({ $project: { receiptNumber: 1, collectionDate: 1, customerName: 1, orderNumber: 1, paymentMethod: 1, reference: 1, amount: { $abs: '$amount' }, receivedBy: 1 } });
  return pipeline;
};

const paymentsReceived = {
  title: 'Payments Received', section: 'Payments Received', model: Payment,
  sortMap: { receiptNumber: 'receiptNumber', collectionDate: 'collectionDate', customerName: 'customerName', orderNumber: 'orderNumber', paymentMethod: 'paymentMethod', amount: 'amount', receivedBy: 'receivedBy' }, fallbackSort: 'collectionDate', build: buildPaymentsReceived,
  summary: { $group: { _id: null, payments: { $sum: 1 }, totalReceived: { $sum: '$amount' } } },
  summaryRow: (s) => ({ receiptNumber: `Total Payments: ${s.payments || 0}`, amount: s.totalReceived || 0 }),
  pdfColumns: [['Receipt', 'receiptNumber', 80], ['Date', 'collectionDate', 72, 'date'], ['Customer', 'customerName', 125], ['Order', 'orderNumber', 82], ['Method', 'paymentMethod', 72, 'pretty'], ['Amount', 'amount', 80, 'money'], ['Received By', 'receivedBy', 95]]
};

const buildRefundHistory = (query) => {
  const regex = searchRegex(query.search);
  const match = { paymentType: 'refund' };
  Object.assign(match, dateMatch('collectionDate', query) || {});
  const pipeline = [
    { $match: match },
    { $lookup: { from: 'users', localField: 'customer', foreignField: '_id', as: 'customerDoc' } },
    { $unwind: { path: '$customerDoc', preserveNullAndEmptyArrays: true } },
    { $lookup: { from: 'orders', localField: 'order', foreignField: '_id', as: 'orderDoc' } },
    { $unwind: { path: '$orderDoc', preserveNullAndEmptyArrays: true } },
    { $lookup: { from: 'users', localField: 'createdBy', foreignField: '_id', as: 'creatorDoc' } },
    { $unwind: { path: '$creatorDoc', preserveNullAndEmptyArrays: true } },
    { $set: { customerName: { $ifNull: ['$customerDoc.shopName', '$customerDoc.name'] }, orderNumber: '$orderDoc.orderNumber', reference: { $ifNull: ['$upiReference', '$transactionId'] }, processedBy: { $ifNull: ['$creatorDoc.name', 'System'] } } }
  ];
  if (regex) pipeline.push({ $match: { $or: [{ receiptNumber: regex }, { customerName: regex }, { orderNumber: regex }, { reference: regex }, { notes: regex }, { processedBy: regex }] } });
  pipeline.push({ $project: { receiptNumber: 1, collectionDate: 1, customerName: 1, orderNumber: 1, refundAmount: { $abs: '$amount' }, paymentMethod: 1, reference: 1, processedBy: 1, reason: '$notes' } });
  return pipeline;
};

const refundHistory = {
  title: 'Refund History', section: 'Payments Received', model: Payment,
  sortMap: { receiptNumber: 'receiptNumber', collectionDate: 'collectionDate', customerName: 'customerName', orderNumber: 'orderNumber', refundAmount: 'refundAmount', paymentMethod: 'paymentMethod', processedBy: 'processedBy' }, fallbackSort: 'collectionDate', build: buildRefundHistory,
  summary: { $group: { _id: null, refunds: { $sum: 1 }, totalRefunded: { $sum: '$refundAmount' } } },
  summaryRow: (s) => ({ receiptNumber: `Total Refunds: ${s.refunds || 0}`, refundAmount: s.totalRefunded || 0 }),
  pdfColumns: [['Refund Ref', 'receiptNumber', 78], ['Date', 'collectionDate', 72, 'date'], ['Customer', 'customerName', 125], ['Order', 'orderNumber', 80], ['Method', 'paymentMethod', 72, 'pretty'], ['Refund', 'refundAmount', 78, 'money'], ['Processed By', 'processedBy', 95]]
};

const buildActivityReport = (query) => {
  const regex = searchRegex(query.search);
  const pipeline = [
    { $unwind: { path: '$statusHistory', preserveNullAndEmptyArrays: false } },
    {
      $set: {
        activityDate: { $ifNull: ['$statusHistory.timestamp', '$createdAt'] },
        activityStatus: { $ifNull: ['$statusHistory.status', 'placed'] },
        activityNote: { $ifNull: ['$statusHistory.note', ''] }
      }
    }
  ];
  const activityDateMatch = dateMatch('activityDate', query);
  if (activityDateMatch) pipeline.push({ $match: activityDateMatch });
  pipeline.push(
    { $lookup: { from: 'users', localField: 'customer', foreignField: '_id', as: 'customerDoc' } },
    { $unwind: { path: '$customerDoc', preserveNullAndEmptyArrays: true } },
    { $lookup: { from: 'users', localField: 'statusHistory.updatedBy', foreignField: '_id', as: 'actorDoc' } },
    { $unwind: { path: '$actorDoc', preserveNullAndEmptyArrays: true } },
    {
      $set: {
        customerName: { $ifNull: ['$customerDoc.shopName', '$customerDoc.name'] },
        updatedBy: { $ifNull: ['$actorDoc.name', 'System'] }
      }
    }
  );
  if (regex) {
    pipeline.push({
      $match: {
        $or: [
          { orderNumber: regex },
          { customerName: regex },
          { activityStatus: regex },
          { activityNote: regex },
          { updatedBy: regex }
        ]
      }
    });
  }
  pipeline.push({
    $project: {
      activityDate: 1,
      orderNumber: 1,
      customerName: { $ifNull: ['$customerName', 'Unknown Customer'] },
      activityStatus: 1,
      updatedBy: 1,
      activityNote: 1
    }
  });
  return pipeline;
};

const activityReport = {
  title: 'Activity Report',
  section: 'Activity',
  model: Order,
  sortMap: {
    activityDate: 'activityDate',
    orderNumber: 'orderNumber',
    customerName: 'customerName',
    activityStatus: 'activityStatus',
    updatedBy: 'updatedBy'
  },
  fallbackSort: 'activityDate',
  build: buildActivityReport,
  summary: {
    $group: {
      _id: null,
      activities: { $sum: 1 },
      orders: { $addToSet: '$orderNumber' }
    }
  },
  summaryRow: (s) => ({
    orderNumber: `Activities: ${s.activities || 0}`,
    customerName: `Orders: ${Array.isArray(s.orders) ? s.orders.length : 0}`
  }),
  pdfColumns: [
    ['Date', 'activityDate', 86, 'date'],
    ['Order', 'orderNumber', 82],
    ['Customer', 'customerName', 135],
    ['Activity', 'activityStatus', 80, 'pretty'],
    ['Updated By', 'updatedBy', 92],
    ['Note', 'activityNote', 120]
  ]
};

const REPORTS = {
  'sales/sales-by-customer': salesByCustomer,
  'sales/sales-by-item': salesByItem,
  'sales/sales-by-delivery-partner': salesByDeliveryPartner,
  'inventory/inventory-summary': inventorySummary,
  'inventory/abc-classification': abcClassification,
  'receivables/customer-balance-summary': customerBalanceSummary,
  'receivables/aging-summary': agingSummary,
  'receivables/invoice-details': invoiceDetails,
  'receivables/sales-order-details': salesOrderDetails,
  'payments/payments-received': paymentsReceived,
  'payments/refund-history': refundHistory,
  'activity/activity-report': activityReport
};

export const getReportDefinition = (section, report) => REPORTS[`${section}/${report}`] || null;

export const fetchReportPage = async (definition, query = {}) => {
  const pipeline = definition.build(query);
  const data = await runPagedAggregate({
    model: definition.model,
    pipeline,
    query,
    sortMap: definition.sortMap,
    fallbackSort: definition.fallbackSort,
    fallbackOrder: definition.fallbackOrder,
    summaryStage: definition.summary
  });
  for (const [key, value] of Object.entries(data.summary || {})) {
    if (typeof value === 'number') data.summary[key] = round(value);
  }
  delete data.summary?._id;
  return data;
};

export const fetchReportRows = async (definition, query = {}) => runAllAggregate({
  model: definition.model,
  pipeline: definition.build(query),
  query,
  sortMap: definition.sortMap,
  fallbackSort: definition.fallbackSort,
  fallbackOrder: definition.fallbackOrder
});

export const fetchReportSummary = async (definition, query = {}) => {
  if (!definition.summary) return {};
  const [summary = {}] = await definition.model.aggregate([...definition.build(query), definition.summary]);
  for (const [key, value] of Object.entries(summary)) {
    if (typeof value === 'number') summary[key] = round(value);
  }
  delete summary._id;
  return summary;
};

export const buildReportSummaryRow = (definition, summary = {}) => definition.summaryRow ? definition.summaryRow(summary) : null;
