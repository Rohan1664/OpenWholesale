import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { FiDownload } from 'react-icons/fi'
import toast from 'react-hot-toast'
import DataTable from '../../../components/admin/DataTable'
import ReportPageHeader from '../../../components/admin/reports/ReportPageHeader'
import useDebouncedValue from '../../../hooks/useDebouncedValue'
import reportService from '../../../services/reportService'
import { formatCurrency } from '../../../utils/formatCurrency'
import { formatDate } from '../../../utils/formatDate'
import { reportConfigs } from './reportConfig'
import FutureReport from './FutureReport'

const pretty = (value = '') => String(value || '').replaceAll('_', ' ').replace(/\b\w/g, (character) => character.toUpperCase())
const renderValue = (value, type) => {
  if (type === 'currency') return <span className="whitespace-nowrap font-semibold">{formatCurrency(value)}</span>
  if (type === 'date') return <span className="whitespace-nowrap">{value ? formatDate(value) : '—'}</span>
  if (type === 'pretty') return <span className="whitespace-nowrap">{pretty(value) || '—'}</span>
  return value === undefined || value === null || value === '' ? '—' : value
}

const pad = (value) => String(value).padStart(2, '0')
const dateValue = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const monthValue = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
const weekValue = (date) => {
  const value = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = value.getDay() || 7
  value.setDate(value.getDate() + 4 - day)
  const yearStart = new Date(value.getFullYear(), 0, 1)
  const week = Math.ceil((((value - yearStart) / 86400000) + 1) / 7)
  return `${value.getFullYear()}-W${pad(week)}`
}

const getDateRange = ({ dateMode, selectedMonth, selectedWeek, selectedYear, selectedQuarter, dateFrom, dateTo }) => {
  const now = new Date()
  const year = Number(selectedYear) || now.getFullYear()

  if (dateMode === 'all') return { dateFrom: '', dateTo: '' }
  if (dateMode === 'custom') return { dateFrom, dateTo }
  if (dateMode === 'this_month') {
    return {
      dateFrom: dateValue(new Date(now.getFullYear(), now.getMonth(), 1)),
      dateTo: dateValue(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
    }
  }
  if (dateMode === 'this_week') {
    const start = new Date(now)
    const weekday = start.getDay() || 7
    start.setDate(start.getDate() - weekday + 1)
    const end = new Date(start)
    end.setDate(start.getDate() + 6)
    return { dateFrom: dateValue(start), dateTo: dateValue(end) }
  }
  if (dateMode === 'week') {
    const match = String(selectedWeek || weekValue(now)).match(/^(\d{4})-W(\d{2})$/)
    const weekYear = Number(match?.[1]) || now.getFullYear()
    const weekNumber = Number(match?.[2]) || 1
    const jan4 = new Date(weekYear, 0, 4)
    const jan4Day = jan4.getDay() || 7
    const start = new Date(weekYear, 0, 4 - jan4Day + 1 + (weekNumber - 1) * 7)
    const end = new Date(start)
    end.setDate(start.getDate() + 6)
    return { dateFrom: dateValue(start), dateTo: dateValue(end) }
  }
  if (dateMode === 'month') {
    const [monthYear, month] = String(selectedMonth || monthValue(now)).split('-').map(Number)
    const safeYear = monthYear || now.getFullYear()
    const safeMonth = (month || now.getMonth() + 1) - 1
    return {
      dateFrom: dateValue(new Date(safeYear, safeMonth, 1)),
      dateTo: dateValue(new Date(safeYear, safeMonth + 1, 0)),
    }
  }
  if (dateMode === 'quarter') {
    const quarter = Math.min(4, Math.max(1, Number(selectedQuarter) || 1))
    const startMonth = (quarter - 1) * 3
    return {
      dateFrom: dateValue(new Date(year, startMonth, 1)),
      dateTo: dateValue(new Date(year, startMonth + 3, 0)),
    }
  }
  if (dateMode === 'year') {
    return { dateFrom: `${year}-01-01`, dateTo: `${year}-12-31` }
  }
  return { dateFrom: '', dateTo: '' }
}

const getInitialQuery = (config) => {
  const now = new Date()
  return {
    search: '',
    dateMode: config?.dateFilter ? 'this_month' : 'all',
    selectedMonth: monthValue(now),
    selectedWeek: weekValue(now),
    selectedYear: String(now.getFullYear()),
    selectedQuarter: String(Math.floor(now.getMonth() / 3) + 1),
    dateFrom: '',
    dateTo: '',
    page: 1,
    pageSize: 20,
    sortBy: config?.defaultSort || '',
    sortOrder: config?.defaultSortOrder || 'desc',
  }
}

const ReportDetail = () => {
  const { section, reportName } = useParams()
  const config = reportConfigs[`${section}/${reportName}`]
  const [query, setQuery] = useState(() => getInitialQuery(config))
  const search = useDebouncedValue(query.search)
  const [rows, setRows] = useState([])
  const [summary, setSummary] = useState({})
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, pages: 1, total: 0 })
  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    if (!config) return
    setQuery(getInitialQuery(config))
  }, [section, reportName]) // eslint-disable-line react-hooks/exhaustive-deps

  const range = useMemo(() => getDateRange(query), [query.dateMode, query.selectedMonth, query.selectedWeek, query.selectedYear, query.selectedQuarter, query.dateFrom, query.dateTo])

  const params = useMemo(() => ({
    search: search || undefined,
    dateFrom: config?.dateFilter && range.dateFrom ? range.dateFrom : undefined,
    dateTo: config?.dateFilter && range.dateTo ? range.dateTo : undefined,
    sortBy: query.sortBy || undefined,
    sortOrder: query.sortOrder,
    page: query.page,
    pageSize: query.pageSize,
  }), [search, config?.dateFilter, range.dateFrom, range.dateTo, query.sortBy, query.sortOrder, query.page, query.pageSize])

  const load = useCallback(async () => {
    if (!config || config.future) return
    setLoading(true)
    try {
      const response = await reportService.getReport(section, reportName, params)
      const data = response.data || {}
      setRows(data.rows || [])
      setSummary(data.summary || {})
      setPagination(data.pagination || { page: 1, pageSize: query.pageSize, pages: 1, total: 0 })
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to load report')
    } finally {
      setLoading(false)
    }
  }, [config, section, reportName, params, query.pageSize])

  useEffect(() => { load() }, [load])
  useEffect(() => { setQuery((current) => ({ ...current, page: 1 })) }, [search])

  if (!config) return <div className="border border-border bg-white p-8 text-center text-secondary">Report not found.</div>
  if (config.future) return <FutureReport config={config} />

  const columns = config.columns.map((column) => ({
    ...column,
    render: (row) => renderValue(row?.[column.key], column.type),
  }))
  const totalRow = config.totalRow ? { _isSummary: true, ...config.totalRow(summary) } : null

  const patch = (key, value) => setQuery((current) => ({ ...current, [key]: value, ...(key !== 'page' ? { page: 1 } : {}) }))

  const download = async () => {
    setDownloading(true)
    try {
      const response = await reportService.downloadReport(section, reportName, {
        search: search || undefined,
        dateFrom: config.dateFilter && range.dateFrom ? range.dateFrom : undefined,
        dateTo: config.dateFilter && range.dateTo ? range.dateTo : undefined,
        sortBy: query.sortBy || undefined,
        sortOrder: query.sortOrder,
      })
      const url = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }))
      const disposition = response.headers?.['content-disposition'] || ''
      const match = disposition.match(/filename="?([^";]+)"?/i)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = match?.[1] || `${reportName}.pdf`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(url)
      toast.success('Report downloaded')
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to download report')
    } finally {
      setDownloading(false)
    }
  }

  const controls = <>
    <label className="min-w-[180px] flex-1 sm:max-w-[320px]">
      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-secondary">Search</span>
      <input
        value={query.search}
        onChange={(event) => patch('search', event.target.value)}
        placeholder={config.searchPlaceholder}
        className="h-9 w-full rounded border border-border bg-white px-2.5 text-sm outline-none focus:border-primary"
      />
    </label>

    {config.dateFilter && <>
      <SelectInput label="Date" value={query.dateMode} onChange={(value) => patch('dateMode', value)}>
        <option value="this_month">This Month</option>
        <option value="this_week">This Week</option>
        <option value="week">Select Week</option>
        <option value="month">Select Month</option>
        <option value="quarter">Quarter</option>
        <option value="year">Year</option>
        <option value="custom">From - To</option>
        <option value="all">All Time</option>
      </SelectInput>

      {query.dateMode === 'week' && (
        <FieldInput label="Week" type="week" value={query.selectedWeek} onChange={(value) => patch('selectedWeek', value)} />
      )}

      {query.dateMode === 'month' && (
        <FieldInput label="Month" type="month" value={query.selectedMonth} onChange={(value) => patch('selectedMonth', value)} />
      )}

      {query.dateMode === 'quarter' && <>
        <SelectInput label="Quarter" value={query.selectedQuarter} onChange={(value) => patch('selectedQuarter', value)}>
          <option value="1">Q1</option><option value="2">Q2</option><option value="3">Q3</option><option value="4">Q4</option>
        </SelectInput>
        <YearInput value={query.selectedYear} onChange={(value) => patch('selectedYear', value)} />
      </>}

      {query.dateMode === 'year' && <YearInput value={query.selectedYear} onChange={(value) => patch('selectedYear', value)} />}

      {query.dateMode === 'custom' && <>
        <FieldInput label="From" type="date" value={query.dateFrom} onChange={(value) => patch('dateFrom', value)} />
        <FieldInput label="To" type="date" value={query.dateTo} onChange={(value) => patch('dateTo', value)} />
      </>}
    </>}
  </>

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 overflow-hidden">
      <ReportPageHeader
        title={config.title}
        controls={controls}
        actions={(
          <button
            type="button"
            onClick={download}
            disabled={downloading}
            className="flex h-9 items-center gap-1.5 rounded border border-primary bg-primary px-3 text-xs font-semibold text-white disabled:opacity-60"
          >
            <FiDownload /> {downloading ? 'Preparing...' : 'Download PDF'}
          </button>
        )}
      />

      <DataTable
        columns={columns}
        rows={rows}
        summaryRow={totalRow}
        loading={loading}
        sortBy={query.sortBy}
        sortOrder={query.sortOrder}
        onSort={(sortBy, sortOrder) => setQuery((current) => ({ ...current, sortBy, sortOrder, page: 1 }))}
        pagination={pagination}
        onPageChange={(page) => patch('page', page)}
        onPageSizeChange={(pageSize) => setQuery((current) => ({ ...current, pageSize, page: 1 }))}
        emptyText="No report records found"
      />
    </div>
  )
}

const FieldInput = ({ label, type = 'text', value, onChange }) => (
  <label className="shrink-0">
    <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-secondary">{label}</span>
    <input type={type} value={value} onChange={(event) => onChange(event.target.value)} className="h-9 rounded border border-border bg-white px-2 text-sm outline-none focus:border-primary" />
  </label>
)

const SelectInput = ({ label, value, onChange, children }) => (
  <label className="shrink-0">
    <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-secondary">{label}</span>
    <select value={value} onChange={(event) => onChange(event.target.value)} className="h-9 rounded border border-border bg-white px-2 text-sm outline-none focus:border-primary">
      {children}
    </select>
  </label>
)

const YearInput = ({ value, onChange }) => (
  <FieldInput label="Year" type="number" value={value} onChange={onChange} />
)

export default ReportDetail
