const money = 'currency'
const date = 'date'
const pretty = 'pretty'
const number = (value) => Number(value || 0)

export const reportGroups = [
  {
    title: 'Sales',
    description: 'Review sales performance by customer, item, partner and owner.',
    icon: 'sales',
    reports: [
      { label: 'Sales by Customer', path: '/admin/reports/sales/sales-by-customer' },
      { label: 'Sales by Item', path: '/admin/reports/sales/sales-by-item' },
      { label: 'Sales by Partner / Owner', path: '/admin/reports/sales/sales-by-delivery-partner' },
    ],
  },
  {
    title: 'Inventory',
    description: 'Understand current inventory position and classify items by sales contribution.',
    icon: 'inventory',
    reports: [
      { label: 'Inventory Summary', path: '/admin/reports/inventory/inventory-summary' },
      { label: 'ABC Classification', path: '/admin/reports/inventory/abc-classification' },
    ],
  },
  {
    title: 'Receivables',
    description: 'Track outstanding customer balances, aging and sales documents.',
    icon: 'receivables',
    reports: [
      { label: 'Customer Balance Summary', path: '/admin/reports/receivables/customer-balance-summary' },
      { label: 'Aging Summary', path: '/admin/reports/receivables/aging-summary' },
      { label: 'Invoice Details', path: '/admin/reports/receivables/invoice-details' },
      { label: 'Sales Order Details', path: '/admin/reports/receivables/sales-order-details' },
    ],
  },
  {
    title: 'Payments Received',
    description: 'Review received payments, credit notes and customer refunds.',
    icon: 'payments',
    reports: [
      { label: 'Payments Received', path: '/admin/reports/payments/payments-received' },
      { label: 'Credit Note Details', path: '/admin/reports/payments/credit-note-details', future: true },
      { label: 'Refund History', path: '/admin/reports/payments/refund-history' },
    ],
  },
  {
    title: 'Activity',
    description: 'Review order activity and status changes.',
    icon: 'activity',
    reports: [
      { label: 'Activity Report', path: '/admin/reports/activity/activity-report' },
    ],
  },
]

export const reportConfigs = {
  'sales/sales-by-customer': {
    title: 'Sales by Customer', section: 'Sales', dateFilter: true, searchPlaceholder: 'Search customer, phone or order...', defaultSort: 'salesWithDeliveryAndGst',
    description: 'Customer-wise sales summary for the selected period.',
    columns: [
      { key: 'customerName', label: 'Customer', sortable: true },
      { key: 'phone', label: 'Phone' },
      { key: 'orderCount', label: 'Orders', sortable: true },
      { key: 'quantitySold', label: 'Qty Sold', sortable: true },
      { key: 'salesWithDeliveryAndGst', label: 'Sales (Incl. Delivery & GST)', sortable: true, type: money },
      { key: 'salesWithoutDeliveryAndGst', label: 'Sales (Excl. Delivery & GST)', sortable: true, type: money },
    ],
    totalRow: (s) => ({ customerName: `Total Customers: ${number(s.customers)}`, orderCount: number(s.orders), quantitySold: number(s.quantitySold), salesWithDeliveryAndGst: number(s.salesWithDeliveryAndGst), salesWithoutDeliveryAndGst: number(s.salesWithoutDeliveryAndGst) }),
  },
  'sales/sales-by-item': {
    title: 'Sales by Item', section: 'Sales', dateFilter: true, searchPlaceholder: 'Search item or brand...', defaultSort: 'salesAmount',
    description: 'Item-wise quantity sold, sales value and average selling price.',
    columns: [
      { key: 'itemName', label: 'Item', sortable: true }, { key: 'brand', label: 'Brand' },
      { key: 'quantitySold', label: 'Qty Sold', sortable: true }, { key: 'averageSellingPrice', label: 'Avg. Selling Price', sortable: true, type: money }, { key: 'salesAmount', label: 'Sales Amount', sortable: true, type: money },
    ],
    totalRow: (s) => ({ itemName: `Total Items: ${number(s.items)}`, quantitySold: number(s.quantitySold), averageSellingPrice: number(s.quantitySold) ? number(s.totalSales) / number(s.quantitySold) : 0, salesAmount: number(s.totalSales) }),
  },
  'sales/sales-by-delivery-partner': {
    title: 'Sales by Partner / Owner', section: 'Sales', dateFilter: true, searchPlaceholder: 'Search partner, owner, phone or order...', defaultSort: 'totalSales',
    description: 'Sales grouped by assigned delivery partner. Orders without an assigned partner remain visible under the staff owner/creator instead of being omitted.',
    columns: [
      { key: 'deliveryPartner', label: 'Partner / Owner', sortable: true }, { key: 'partnerType', label: 'Type', sortable: true }, { key: 'phone', label: 'Phone', sortable: true },
      { key: 'orderCount', label: 'Orders', sortable: true }, { key: 'itemsSold', label: 'Items Sold', sortable: true }, { key: 'totalSales', label: 'Total Sales', sortable: true, type: money },
    ],
    totalRow: (s) => ({ deliveryPartner: `Total Sales Persons: ${number(s.deliveryPartners)}`, orderCount: number(s.orders), itemsSold: number(s.itemsSold), totalSales: number(s.totalSales) }),
  },
  'inventory/inventory-summary': {
    title: 'Inventory Summary', section: 'Inventory', dateFilter: false, searchPlaceholder: 'Search item, brand or category...', defaultSort: 'name', defaultSortOrder: 'asc',
    description: 'Opening inventory, stock movement estimate and current stock position.',
    columns: [
      { key: 'name', label: 'Item', sortable: true }, { key: 'categoryName', label: 'Category', sortable: true },
      { key: 'openingInventory', label: 'Opening Stock', sortable: true }, { key: 'stockAdded', label: 'Stock Added / Adjusted', sortable: true }, { key: 'quantityOut', label: 'Qty Out', sortable: true },
      { key: 'stock', label: 'Stock On Hand', sortable: true }, { key: 'inventoryValue', label: 'Stock Value', sortable: true, type: money },
    ],
    totalRow: (s) => ({ name: `Total Items: ${number(s.products)}`, openingInventory: number(s.openingInventory), stockAdded: number(s.stockAdded), quantityOut: number(s.quantityOut), stock: number(s.stockOnHand), inventoryValue: number(s.inventoryValue) }),
  },
  'inventory/abc-classification': {
    title: 'ABC Classification', section: 'Inventory', dateFilter: true, searchPlaceholder: 'Search item or brand...', defaultSort: 'salesAmount',
    description: 'Classifies items by cumulative sales contribution: A up to 80%, B up to 95%, and C for the remainder.',
    columns: [
      { key: 'itemName', label: 'Item', sortable: true }, { key: 'brand', label: 'Brand' },
      { key: 'quantitySold', label: 'Qty Sold', sortable: true }, { key: 'salesAmount', label: 'Sales Amount', sortable: true, type: money },
      { key: 'contributionPercent', label: 'Contribution %', sortable: true }, { key: 'cumulativePercent', label: 'Cumulative %', sortable: true }, { key: 'classification', label: 'ABC Class', sortable: true },
    ],
    totalRow: (s) => ({ itemName: `Total Items: ${number(s.items)}`, quantitySold: number(s.quantitySold), salesAmount: number(s.totalSales), contributionPercent: number(s.items) ? 100 : 0, cumulativePercent: number(s.items) ? 100 : 0, classification: `A:${number(s.aItems)}  B:${number(s.bItems)}  C:${number(s.cItems)}` }),
  },
  'receivables/customer-balance-summary': {
    title: 'Customer Balance Summary', section: 'Receivables', dateFilter: false, searchPlaceholder: 'Search customer, phone or email...', defaultSort: 'closingBalance',
    description: 'Customer opening credit, invoiced sales, receipts and current closing balance.',
    columns: [
      { key: 'customerName', label: 'Customer', sortable: true }, { key: 'phone', label: 'Phone' }, { key: 'openingCredit', label: 'Opening Credit', sortable: true, type: money },
      { key: 'invoicedAmount', label: 'Invoiced Amount', sortable: true, type: money }, { key: 'amountReceived', label: 'Amount Received', sortable: true, type: money }, { key: 'closingBalance', label: 'Closing Balance', sortable: true, type: money },
    ],
    totalRow: (s) => ({ customerName: `Total Customers: ${number(s.customers)}`, openingCredit: number(s.openingCredit), invoicedAmount: number(s.invoicedAmount), amountReceived: number(s.amountReceived), closingBalance: number(s.closingBalance) }),
  },
  'receivables/aging-summary': {
    title: 'Aging Summary', section: 'Receivables', dateFilter: false, searchPlaceholder: 'Search customer, phone or order...', defaultSort: 'totalOutstanding',
    description: 'Outstanding delivered-order balances grouped by how long they are past due.',
    columns: [
      { key: 'customerName', label: 'Customer', sortable: true }, { key: 'current', label: 'Current', sortable: true, type: money }, { key: 'days1To15', label: '1-15 Days', sortable: true, type: money },
      { key: 'days16To30', label: '16-30 Days', sortable: true, type: money }, { key: 'days31To45', label: '31-45 Days', sortable: true, type: money }, { key: 'over45', label: '>45 Days', sortable: true, type: money }, { key: 'totalOutstanding', label: 'Total Outstanding', sortable: true, type: money },
    ],
    totalRow: (s) => ({ customerName: `Total Customers: ${number(s.customers)}`, current: number(s.current), days1To15: number(s.days1To15), days16To30: number(s.days16To30), days31To45: number(s.days31To45), over45: number(s.over45), totalOutstanding: number(s.totalOutstanding) }),
  },
  'receivables/invoice-details': {
    title: 'Invoice Details', section: 'Receivables', dateFilter: true, searchPlaceholder: 'Search invoice, order, customer or status...', defaultSort: 'invoiceDate',
    description: 'Invoice-level amount, payment and balance details.',
    columns: [
      { key: 'invoiceNumber', label: 'Invoice No.', sortable: true }, { key: 'invoiceDate', label: 'Invoice Date', sortable: true, type: date }, { key: 'dueDate', label: 'Due Date', sortable: true, type: date },
      { key: 'customerName', label: 'Customer', sortable: true }, { key: 'totalAmount', label: 'Total', sortable: true, type: money }, { key: 'paidAmount', label: 'Paid', sortable: true, type: money },
      { key: 'balanceDue', label: 'Balance Due', sortable: true, type: money }, { key: 'paymentStatus', label: 'Status', sortable: true, type: pretty },
    ],
    totalRow: (s) => ({ invoiceNumber: `Total Invoices: ${number(s.invoices)}`, totalAmount: number(s.totalAmount), paidAmount: number(s.paidAmount), balanceDue: number(s.balanceDue) }),
  },
  'receivables/sales-order-details': {
    title: 'Sales Order Details', section: 'Receivables', dateFilter: true, searchPlaceholder: 'Search order, customer or status...', defaultSort: 'orderDate',
    description: 'Sales order quantities, amounts, payment state and outstanding balance.',
    columns: [
      { key: 'orderNumber', label: 'Order No.', sortable: true }, { key: 'orderDate', label: 'Date', sortable: true, type: date }, { key: 'customerName', label: 'Customer', sortable: true },
      { key: 'orderStatus', label: 'Order Status', sortable: true, type: pretty }, { key: 'quantity', label: 'Qty', sortable: true }, { key: 'totalAmount', label: 'Total', sortable: true, type: money },
      { key: 'paidAmount', label: 'Paid', sortable: true, type: money }, { key: 'balanceDue', label: 'Balance', sortable: true, type: money },
    ],
    totalRow: (s) => ({ orderNumber: `Total Orders: ${number(s.orders)}`, quantity: number(s.quantity), totalAmount: number(s.totalAmount), paidAmount: number(s.paidAmount), balanceDue: number(s.balanceDue) }),
  },
  'payments/payments-received': {
    title: 'Payments Received', section: 'Payments Received', dateFilter: true, searchPlaceholder: 'Search receipt, customer, order or reference...', defaultSort: 'collectionDate',
    description: 'Completed customer payments received against orders or opening credit.',
    columns: [
      { key: 'receiptNumber', label: 'Receipt No.', sortable: true }, { key: 'collectionDate', label: 'Date', sortable: true, type: date }, { key: 'customerName', label: 'Customer', sortable: true },
      { key: 'orderNumber', label: 'Order / Ledger', sortable: true }, { key: 'paymentMethod', label: 'Method', sortable: true, type: pretty }, { key: 'reference', label: 'Reference' },
      { key: 'amount', label: 'Amount', sortable: true, type: money }, { key: 'receivedBy', label: 'Received By', sortable: true },
    ],
    totalRow: (s) => ({ receiptNumber: `Total Payments: ${number(s.payments)}`, amount: number(s.totalReceived) }),
  },
  'payments/credit-note-details': {
    title: 'Credit Note Details', section: 'Payments Received', future: true,
    description: 'Credit-note reporting will be enabled when the credit-note module is introduced.',
  },
  'payments/refund-history': {
    title: 'Refund History', section: 'Payments Received', dateFilter: true, searchPlaceholder: 'Search refund reference, customer, order or reason...', defaultSort: 'collectionDate',
    description: 'Customer refunds processed through the existing return/refund payment flow.',
    columns: [
      { key: 'receiptNumber', label: 'Refund Ref.', sortable: true }, { key: 'collectionDate', label: 'Date', sortable: true, type: date }, { key: 'customerName', label: 'Customer', sortable: true },
      { key: 'orderNumber', label: 'Order', sortable: true }, { key: 'refundAmount', label: 'Refund Amount', sortable: true, type: money }, { key: 'paymentMethod', label: 'Method', sortable: true, type: pretty },
      { key: 'reference', label: 'Reference' }, { key: 'processedBy', label: 'Processed By', sortable: true }, { key: 'reason', label: 'Reason' },
    ],
    totalRow: (s) => ({ receiptNumber: `Total Refunds: ${number(s.refunds)}`, refundAmount: number(s.totalRefunded) }),
  },
  'activity/activity-report': {
    title: 'Activity Report', section: 'Activity', dateFilter: true, searchPlaceholder: 'Search order, customer, activity or user...', defaultSort: 'activityDate',
    columns: [
      { key: 'activityDate', label: 'Date', sortable: true, type: date },
      { key: 'orderNumber', label: 'Order No.', sortable: true },
      { key: 'customerName', label: 'Customer', sortable: true },
      { key: 'activityStatus', label: 'Activity', sortable: true, type: pretty },
      { key: 'updatedBy', label: 'Updated By', sortable: true },
      { key: 'activityNote', label: 'Note' },
    ],
    totalRow: (s) => ({ orderNumber: `Activities: ${number(s.activities)}`, customerName: `Orders: ${Array.isArray(s.orders) ? s.orders.length : 0}` }),
  },
}
