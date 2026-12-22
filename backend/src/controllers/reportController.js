import asyncHandler from 'express-async-handler';
import Settings from '../models/Settings.js';
import { buildReportSummaryRow, fetchReportPage, fetchReportRows, fetchReportSummary, getReportDefinition } from '../services/reportService.js';
import { generateReportPdfBuffer } from '../utils/reportPdf.js';

const getDefinition = (req, res) => {
  const definition = getReportDefinition(req.params.section, req.params.report);
  if (!definition) {
    res.status(404);
    throw new Error('Report not found');
  }
  return definition;
};

const getCompanyName = async () => {
  const settings = await Settings.findOne({ key: 'store' }).select('storeName').lean();
  return settings?.storeName || 'OpenWholesale';
};

export const getReport = asyncHandler(async (req, res) => {
  const definition = getDefinition(req, res);
  const [data, companyName] = await Promise.all([fetchReportPage(definition, req.query), getCompanyName()]);
  res.json({
    success: true,
    data: {
      ...data,
      meta: { title: definition.title, section: definition.section, companyName }
    }
  });
});

export const downloadReport = asyncHandler(async (req, res) => {
  const definition = getDefinition(req, res);
  const [rows, summary, companyName] = await Promise.all([fetchReportRows(definition, req.query), fetchReportSummary(definition, req.query), getCompanyName()]);
  const buffer = await generateReportPdfBuffer({
    title: definition.title,
    companyName,
    rows,
    summaryRow: buildReportSummaryRow(definition, summary),
    columns: definition.pdfColumns,
    dateFrom: req.query.dateFrom,
    dateTo: req.query.dateTo
  });
  const filename = `${req.params.report}-${new Date().toISOString().slice(0, 10)}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', buffer.length);
  res.send(buffer);
});
