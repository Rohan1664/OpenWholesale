const escapePdf = (value = '') => String(value)
  .replace(/\\/g, '\\\\')
  .replace(/\(/g, '\\(')
  .replace(/\)/g, '\\)')
  .replace(/[^\x20-\x7E]/g, '?');

const money = (value) => `INR ${Number(value || 0).toFixed(2)}`;

class PdfPage {
  constructor() {
    this.commands = [];
  }

  text(text, x, y, size = 10, bold = false) {
    this.commands.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${x} ${y} Td (${escapePdf(text)}) Tj ET`);
    return this;
  }

  line(x1, y1, x2, y2, width = 0.5) {
    this.commands.push(`${width} w ${x1} ${y1} m ${x2} ${y2} l S`);
    return this;
  }

  rect(x, y, width, height, fillGray = null) {
    if (fillGray != null) {
      this.commands.push(`${fillGray} g ${x} ${y} ${width} ${height} re f 0 g`);
    }
    this.commands.push(`0.5 w ${x} ${y} ${width} ${height} re S`);
    return this;
  }

  content() {
    return this.commands.join('\n');
  }
}

const buildPdf = (pages) => {
  const objects = [];
  const pageObjectIds = [];
  const contentObjectIds = [];
  let nextId = 5;

  pages.forEach(() => {
    pageObjectIds.push(nextId++);
    contentObjectIds.push(nextId++);
  });

  objects[1] = `<< /Type /Catalog /Pages 2 0 R >>`;
  objects[2] = `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`;
  objects[3] = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`;
  objects[4] = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>`;

  pages.forEach((page, index) => {
    const pageId = pageObjectIds[index];
    const contentId = contentObjectIds[index];
    const content = page.content();
    objects[pageId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`;
    objects[contentId] = `<< /Length ${Buffer.byteLength(content, 'utf8')} >>\nstream\n${content}\nendstream`;
  });

  let output = '%PDF-1.4\n%PDFGEN\n';
  const offsets = [0];
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = Buffer.byteLength(output, 'utf8');
    output += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(output, 'utf8');
  output += `xref\n0 ${objects.length}\n`;
  output += '0000000000 65535 f \n';
  for (let id = 1; id < objects.length; id += 1) {
    output += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }
  output += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(output, 'utf8');
};

const truncate = (value, max = 46) => {
  const text = String(value || '');
  return text.length <= max ? text : `${text.slice(0, max - 3)}...`;
};

export const generateInvoicePdfBuffer = ({ order, customer, invoice }) => {
  const pages = [];
  const items = order.items || [];
  const perPage = 18;
  const chunks = items.length ? Array.from({ length: Math.ceil(items.length / perPage) }, (_, index) => items.slice(index * perPage, (index + 1) * perPage)) : [[]];

  chunks.forEach((chunk, pageIndex) => {
    const page = new PdfPage();
    page.text('OPENWHOLESALE', 42, 797, 18, true);
    page.text('WHOLESALE INVOICE', 405, 800, 15, true);
    page.text(`Invoice No: ${invoice?.invoiceNumber || 'Pending'}`, 405, 781, 9);
    page.text(`Order No: ${order.orderNumber}`, 405, 766, 9);
    page.text(`Date: ${new Date(invoice?.invoiceDate || order.createdAt || Date.now()).toLocaleDateString('en-IN')}`, 405, 751, 9);
    page.line(42, 735, 553, 735);

    page.text('CUSTOMER DETAILS', 42, 714, 10, true);
    page.text(truncate(customer?.shopName || customer?.name || 'Customer', 55), 42, 697, 10, true);
    page.text(truncate(customer?.ownerName || customer?.name || ''), 42, 682, 9);
    page.text(`Phone: ${customer?.phone || '-'}`, 42, 667, 9);
    page.text(`Email: ${customer?.email || '-'}`, 42, 652, 9);

    const address = order.shippingAddress || {};
    page.text('DELIVERY / REFERENCE', 315, 714, 10, true);
    page.text(truncate([address.addressLine1, address.city, address.state, address.pincode].filter(Boolean).join(', '), 48), 315, 697, 9);
    page.text(`Payment: ${String(order.paymentMethod || '').toUpperCase()}`, 315, 682, 9);
    page.text(`Status: ${String(order.paymentStatus || '').replaceAll('_', ' ').toUpperCase()}`, 315, 667, 9);

    const top = 620;
    const rowH = 24;
    const cols = [42, 68, 315, 365, 440, 553];
    page.rect(42, top, 511, rowH, 0.92);
    ['#', 'Item / Description', 'Qty', 'Rate', 'Amount'].forEach((label, index) => {
      page.text(label, cols[index] + 5, top + 8, 8, true);
    });

    chunk.forEach((item, index) => {
      const y = top - (index + 1) * rowH;
      page.rect(42, y, 511, rowH);
      page.text(String(pageIndex * perPage + index + 1), 47, y + 8, 8);
      page.text(truncate(`${item.name || ''}${item.sku ? ` (${item.sku})` : ''}`, 42), 73, y + 8, 8);
      page.text(`${item.quantity || 0} ${item.unit || ''}`, 320, y + 8, 8);
      page.text(money(item.price), 370, y + 8, 8);
      page.text(money(item.totalPrice), 445, y + 8, 8, true);
    });

    const endY = top - (chunk.length + 1) * rowH - 16;
    if (pageIndex === chunks.length - 1) {
      const totalsX = 350;
      page.text('Subtotal', totalsX, endY, 9);
      page.text(money(order.subtotal), 445, endY, 9, true);
      page.text(order.couponCode ? `Coupon ${order.couponCode}` : 'Discount', totalsX, endY - 17, 9);
      page.text(money(order.discount), 445, endY - 17, 9, true);
      page.text('Taxes', totalsX, endY - 34, 9);
      page.text('Included', 445, endY - 34, 9, true);
      page.text('Delivery', totalsX, endY - 51, 9);
      page.text(money(order.deliveryCharge), 445, endY - 51, 9, true);
      page.line(350, endY - 58, 553, endY - 58);
      page.text('TOTAL', totalsX, endY - 76, 11, true);
      page.text(money(order.totalAmount), 445, endY - 76, 11, true);
      page.text('Paid', totalsX, endY - 96, 9);
      page.text(money(order.paidAmount), 445, endY - 96, 9);
      page.text('Receivable', totalsX, endY - 113, 9, true);
      page.text(money(order.remainingAmount), 445, endY - 113, 9, true);

      page.text('Thank you for your business.', 42, 108, 9);
      page.text('Authorised Signature', 420, 82, 9, true);
    } else {
      page.text(`Continued on page ${pageIndex + 2}`, 410, 90, 9);
    }
    page.text(`Page ${pageIndex + 1} of ${chunks.length}`, 270, 35, 8);
    pages.push(page);
  });

  return buildPdf(pages);
};


export const generateQuotationPdfBuffer = ({ quotationNumber = 'QUOTATION', order = null, items = [], subtotal = 0, discount = 0, deliveryCharge = 0, customer = null }) => {
  const pages = [];
  const rows = items.length ? items : (order?.items || []);
  const totalSubtotal = Number(order?.subtotal ?? subtotal ?? 0);
  const totalDiscount = Number(order?.discount ?? discount ?? 0);
  const totalDelivery = Number(order?.deliveryCharge ?? deliveryCharge ?? 0);
  const totalAmount = Number(order?.totalAmount ?? (totalSubtotal - totalDiscount + totalDelivery));
  const perPage = 18;
  const chunks = rows.length ? Array.from({ length: Math.ceil(rows.length / perPage) }, (_, index) => rows.slice(index * perPage, (index + 1) * perPage)) : [[]];

  chunks.forEach((chunk, pageIndex) => {
    const page = new PdfPage();
    page.text('OPENWHOLESALE', 42, 797, 18, true);
    page.text('WHOLESALE QUOTATION', 392, 800, 14, true);
    page.text(`Quotation: ${quotationNumber}`, 392, 781, 9);
    if (order?.orderNumber) page.text(`Order No: ${order.orderNumber}`, 392, 766, 9);
    page.text(`Date: ${new Date().toLocaleDateString('en-IN')}`, 392, 751, 9);
    page.line(42, 735, 553, 735);
    page.text('CUSTOMER', 42, 714, 10, true);
    page.text(truncate(customer?.shopName || customer?.name || 'Customer', 58), 42, 697, 10, true);
    page.text(truncate(customer?.ownerName || customer?.name || ''), 42, 682, 9);
    page.text(`Phone: ${customer?.phone || '-'}`, 42, 667, 9);

    const top = 620, rowH = 24, cols = [42, 68, 315, 365, 440, 553];
    page.rect(42, top, 511, rowH, 0.92);
    ['#', 'Item / Description', 'Qty', 'Rate', 'Amount'].forEach((label, index) => page.text(label, cols[index] + 5, top + 8, 8, true));
    chunk.forEach((item, index) => {
      const y = top - (index + 1) * rowH;
      page.rect(42, y, 511, rowH);
      page.text(String(pageIndex * perPage + index + 1), 47, y + 8, 8);
      page.text(truncate(`${item.name || ''}${item.sku ? ` (${item.sku})` : ''}`, 42), 73, y + 8, 8);
      page.text(`${item.quantity || 0} ${item.unit || ''}`, 320, y + 8, 8);
      page.text(money(item.price), 370, y + 8, 8);
      page.text(money(item.totalPrice ?? (Number(item.price || 0) * Number(item.quantity || 0))), 445, y + 8, 8, true);
    });
    const endY = top - (chunk.length + 1) * rowH - 16;
    if (pageIndex === chunks.length - 1) {
      page.text('Subtotal', 350, endY, 9); page.text(money(totalSubtotal), 445, endY, 9, true);
      page.text(order?.couponCode ? `Coupon ${order.couponCode}` : 'Discount', 350, endY - 17, 9); page.text(money(totalDiscount), 445, endY - 17, 9, true);
      page.text('Delivery', 350, endY - 34, 9); page.text(money(totalDelivery), 445, endY - 34, 9, true);
      page.text('Taxes', 350, endY - 51, 9); page.text('Included in product price', 425, endY - 51, 8);
      page.line(350, endY - 58, 553, endY - 58);
      page.text('TOTAL', 350, endY - 76, 11, true); page.text(money(totalAmount), 445, endY - 76, 11, true);
      page.text('Quotation only - final availability and delivery are subject to confirmation.', 42, 108, 8);
    }
    page.text(`Page ${pageIndex + 1} of ${chunks.length}`, 270, 35, 8);
    pages.push(page);
  });
  return buildPdf(pages);
};
