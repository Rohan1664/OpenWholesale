import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOGO_PATH = path.resolve(__dirname, '../assets/logo2.png');

const escapePdf = (value = '') => String(value)
  .replace(/\\/g, '\\\\')
  .replace(/\(/g, '\\(')
  .replace(/\)/g, '\\)')
  .replace(/[^\x20-\x7E]/g, '?');

const truncate = (value, max = 32) => {
  const text = String(value ?? '');
  return text.length <= max ? text : `${text.slice(0, Math.max(1, max - 3))}...`;
};

const pretty = (value = '') => String(value || '').replaceAll('_', ' ').replace(/\b\w/g, (char) => char.toUpperCase());
const money = (value) => `INR ${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const date = (value) => value ? new Date(value).toLocaleDateString('en-IN') : '-';

const formatCell = (value, type) => {
  if (type === 'money') return money(value);
  if (type === 'date') return date(value);
  if (type === 'pretty') return pretty(value);
  return value == null || value === '' ? '-' : String(value);
};

class PdfPage {
  constructor() { this.commands = []; }
  text(value, x, y, size = 8, bold = false) {
    this.commands.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${x} ${y} Td (${escapePdf(value)}) Tj ET`);
  }
  line(x1, y1, x2, y2, width = 0.5) { this.commands.push(`${width} w ${x1} ${y1} m ${x2} ${y2} l S`); }
  rect(x, y, width, height, fillGray = null) {
    if (fillGray != null) this.commands.push(`${fillGray} g ${x} ${y} ${width} ${height} re f 0 g`);
    this.commands.push(`0.45 w ${x} ${y} ${width} ${height} re S`);
  }
  image(x, y, width, height) { this.commands.push(`q ${width} 0 0 ${height} ${x} ${y} cm /Im1 Do Q`); }
  content() { return this.commands.join('\n'); }
}

const buildPdf = ({ pages, jpeg, imageWidth, imageHeight }) => {
  const objects = [];
  const pageObjectIds = [];
  const contentObjectIds = [];
  let nextId = 6;
  pages.forEach(() => { pageObjectIds.push(nextId++); contentObjectIds.push(nextId++); });

  objects[1] = Buffer.from('<< /Type /Catalog /Pages 2 0 R >>');
  objects[2] = Buffer.from(`<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  objects[3] = Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  objects[4] = Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
  objects[5] = Buffer.concat([
    Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${imageWidth} /Height ${imageHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`),
    jpeg,
    Buffer.from('\nendstream')
  ]);

  pages.forEach((page, index) => {
    const pageId = pageObjectIds[index];
    const contentId = contentObjectIds[index];
    const content = Buffer.from(page.content(), 'utf8');
    objects[pageId] = Buffer.from(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /Im1 5 0 R >> >> /Contents ${contentId} 0 R >>`);
    objects[contentId] = Buffer.concat([Buffer.from(`<< /Length ${content.length} >>\nstream\n`), content, Buffer.from('\nendstream')]);
  });

  const chunks = [Buffer.from('%PDF-1.4\n%MTREPORT\n')];
  const offsets = [0];
  let position = chunks[0].length;
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = position;
    const part = Buffer.concat([Buffer.from(`${id} 0 obj\n`), objects[id], Buffer.from('\nendobj\n')]);
    chunks.push(part);
    position += part.length;
  }
  const xrefOffset = position;
  let xref = `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id += 1) xref += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  xref += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  chunks.push(Buffer.from(xref));
  return Buffer.concat(chunks);
};

let logoCache = null;
const loadLogo = async () => {
  if (logoCache) return logoCache;
  const source = await fs.readFile(LOGO_PATH);
  const jpeg = await sharp(source).flatten({ background: '#ffffff' }).resize({ width: 520, withoutEnlargement: true }).jpeg({ quality: 88 }).toBuffer();
  const metadata = await sharp(jpeg).metadata();
  logoCache = { jpeg, width: metadata.width || 520, height: metadata.height || 210 };
  return logoCache;
};

const drawHeader = ({ page, companyName, title, dateFrom, dateTo, pageNumber, pageCount }) => {
  page.image(36, 770, 105, 44);
  page.text(truncate(companyName || 'OpenWholesale', 42), 155, 800, 14, true);
  page.text(title, 155, 780, 12, true);
  const range = dateFrom || dateTo ? `Period: ${dateFrom || 'Beginning'} to ${dateTo || 'Today'}` : 'Period: All records';
  page.text(range, 155, 763, 8);
  page.text(`Generated: ${new Date().toLocaleString('en-IN')}`, 390, 800, 7);
  page.text(`Page ${pageNumber} of ${pageCount}`, 470, 763, 7);
  page.line(36, 752, 559, 752);
};

export const generateReportPdfBuffer = async ({ title, companyName, rows = [], summaryRow = null, columns = [], dateFrom, dateTo }) => {
  const logo = await loadLogo();
  const usableWidth = 523;
  const providedWidth = columns.reduce((sum, column) => sum + Number(column[2] || 0), 0) || usableWidth;
  const scaled = columns.map((column) => ({ label: column[0], key: column[1], width: usableWidth * Number(column[2] || 1) / providedWidth, type: column[3] }));
  const rowHeight = 22;
  const startY = 718;
  const bottomY = 62;
  const rowsPerPage = Math.max(1, Math.floor((startY - bottomY - (summaryRow ? rowHeight * 2 : rowHeight)) / rowHeight));
  const chunks = rows.length ? Array.from({ length: Math.ceil(rows.length / rowsPerPage) }, (_, index) => rows.slice(index * rowsPerPage, (index + 1) * rowsPerPage)) : [[]];
  const pages = [];

  chunks.forEach((chunk, pageIndex) => {
    const page = new PdfPage();
    drawHeader({ page, companyName, title, dateFrom, dateTo, pageNumber: pageIndex + 1, pageCount: chunks.length });
    let x = 36;
    page.rect(36, startY, usableWidth, rowHeight, 0.92);
    scaled.forEach((column) => {
      page.text(column.label, x + 3, startY + 8, 7, true);
      x += column.width;
    });

    if (summaryRow) {
      const y = startY - rowHeight;
      page.rect(36, y, usableWidth, rowHeight, 0.96);
      let cellX = 36;
      scaled.forEach((column) => {
        const raw = summaryRow?.[column.key];
        const maxChars = Math.max(5, Math.floor(column.width / 4.6));
        page.text(truncate(formatCell(raw, column.type), maxChars), cellX + 3, y + 8, 6.8, true);
        cellX += column.width;
      });
    }

    chunk.forEach((row, index) => {
      const y = startY - (index + (summaryRow ? 2 : 1)) * rowHeight;
      page.rect(36, y, usableWidth, rowHeight);
      let cellX = 36;
      scaled.forEach((column) => {
        const raw = row?.[column.key];
        const maxChars = Math.max(5, Math.floor(column.width / 4.6));
        page.text(truncate(formatCell(raw, column.type), maxChars), cellX + 3, y + 8, 6.8);
        cellX += column.width;
      });
    });

    if (!rows.length) page.text('No records found for the selected report filters.', 180, summaryRow ? 650 : 675, 9);
    pages.push(page);
  });

  return buildPdf({ pages, jpeg: logo.jpeg, imageWidth: logo.width, imageHeight: logo.height });
};
