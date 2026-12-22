import { useCallback, useEffect, useState } from 'react'
import { FiAlertCircle, FiCheckCircle, FiClock, FiCreditCard, FiPlus } from 'react-icons/fi'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import DataTable from '../../components/admin/DataTable'
import AdminListToolbar, { FilterSelect } from '../../components/admin/AdminListToolbar'
import CustomerFilterDropdown from '../../components/admin/CustomerFilterDropdown'
import PaymentFormModal from '../../components/admin/PaymentFormModal'
import PaymentReceiptModal from '../../components/admin/PaymentReceiptModal'
import paymentService from '../../services/paymentService'
import useDebouncedValue from '../../hooks/useDebouncedValue'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDateTime } from '../../utils/formatDate'
import useStaffContext from '../../hooks/useStaffContext'

const baseInitial = { search: '', customerId: '', status: '', method: '', type: '', dateFrom: '', dateTo: '', sortBy: 'collectionDate', sortOrder: 'desc', page: 1, pageSize: 20 }
const pretty = (value = '') => value.replaceAll('_', ' ').replace(/\b\w/g, (character) => character.toUpperCase())

const Payments = () => {
  const navigate = useNavigate()
  const { basePath, isPartner } = useStaffContext()
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState(() => ({ ...baseInitial, customerId: searchParams.get('customerId') || '' }))
  const search = useDebouncedValue(query.search)
  const [rows, setRows] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, pages: 1, total: 0 })
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState(null)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [paymentMode, setPaymentMode] = useState('order')
  const [receiptPayment, setReceiptPayment] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const response = await paymentService.getAllPayments({
        search: search || undefined,
        customerId: query.customerId || undefined,
        status: query.status || undefined,
        method: query.method || undefined,
        type: query.type || undefined,
        dateFrom: query.dateFrom || undefined,
        dateTo: query.dateTo || undefined,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
        page: query.page,
        pageSize: query.pageSize,
      })
      const data = response.data || {}
      setRows(data.payments || [])
      setPagination({ page: data.page || 1, pageSize: data.pageSize || query.pageSize, pages: data.pages || 1, total: data.total || 0 })
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to load payments')
    } finally {
      setLoading(false)
    }
  }, [search, query.customerId, query.status, query.method, query.type, query.dateFrom, query.dateTo, query.sortBy, query.sortOrder, query.page, query.pageSize])

  useEffect(() => { load() }, [load])
  useEffect(() => { setQuery((current) => ({ ...current, page: 1 })) }, [search])
  useEffect(() => { paymentService.getPaymentStats().then((response) => setStats(response.data)).catch(() => {}) }, [])

  const patch = (key, value) => setQuery((current) => ({ ...current, [key]: value, ...(key !== 'page' ? { page: 1 } : {}) }))
  const pending = stats?.paymentsByStatus?.find((item) => item._id === 'pending')?.totalAmount || 0
  const completed = stats?.paymentsByStatus?.find((item) => item._id === 'completed')?.totalAmount || 0

  const columns = [
    { key: 'customer', label: 'Customer', render: (payment) => <button onClick={() => navigate(`${basePath}/customers/${payment.customer?._id}`)} className="min-w-44 text-left hover:text-primary"><p className="font-semibold">{payment.customer?.shopName || payment.customer?.name || '—'}</p><p className="text-xs text-secondary">{payment.customer?.phone || ''}</p></button> },
    { key: 'paymentType', label: 'Type', render: (payment) => <span className={`whitespace-nowrap rounded-full px-2 py-1 text-xs font-semibold ${(payment.paymentType === 'refund' || Number(payment.amount || 0) < 0) ? 'bg-red-50 text-red-700' : payment.paymentType === 'credit' ? 'bg-purple-50 text-purple-700' : 'bg-blue-50 text-blue-700'}`}>{payment.paymentType === 'credit' ? 'Credit Payment' : (payment.paymentType === 'refund' || Number(payment.amount || 0) < 0) ? 'Refund / Debit' : 'Order Payment'}</span> },
    { key: 'order', label: 'Order', render: (payment) => payment.order?._id ? <button onClick={() => navigate(`${basePath}/orders/${payment.order._id}`)} className="font-semibold text-primary hover:underline">{payment.order.orderNumber}</button> : <span className="font-semibold text-purple-700">Opening Credit</span> },
    { key: 'amount', label: 'Amount', sortable: true, render: (payment) => <b className={payment.paymentType === 'refund' || payment.ledgerSide === 'debit' || Number(payment.amount || 0) < 0 ? 'text-red-600' : 'text-green-700'}>{payment.paymentType === 'refund' || payment.ledgerSide === 'debit' || Number(payment.amount || 0) < 0 ? `Debit ${formatCurrency(Math.abs(Number(payment.amount || 0)))}` : formatCurrency(payment.amount)}</b> },
    { key: 'paymentMethod', label: 'Method', sortable: true, render: (payment) => <span className="whitespace-nowrap rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">{pretty(payment.paymentMethod)}</span> },
    { key: 'paymentStatus', label: 'Status', sortable: true, render: (payment) => <span className={`rounded-full px-2 py-1 text-xs font-semibold ${payment.paymentStatus === 'completed' ? 'bg-green-50 text-green-700' : payment.paymentStatus === 'pending' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>{pretty(payment.paymentStatus)}</span> },
    { key: 'reference', label: 'Reference', render: (payment) => payment.upiReference || payment.transactionId || '—' },
    { key: 'createdBy', label: 'Payment Made By', render: (payment) => <div><p className="font-semibold">{payment.createdBy?.name || payment.collectedBy?.name || '—'}</p><p className="text-xs text-secondary">{pretty((payment.createdBy?.role || payment.collectedBy?.role) === 'delivery' ? 'partner' : (payment.createdBy?.role || payment.collectedBy?.role || '')) || '—'}</p></div> },
    { key: 'collectionDate', label: 'Date', sortable: true, render: (payment) => <span className="whitespace-nowrap">{formatDateTime(payment.collectionDate)}</span> },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold sm:text-2xl">Payments</h2><p className="text-xs text-secondary">{isPartner ? 'Assigned-order collections, customer credit payments and refunds are shown here.' : 'Record order payments, opening-credit payments and return refunds.'}</p></div><div className="flex flex-wrap gap-2"><button onClick={() => { setPaymentMode('credit'); setPaymentOpen(true) }} className="btn-outline flex items-center gap-2"><FiCreditCard /> Pay Credits</button><button onClick={() => { setPaymentMode('order'); setPaymentOpen(true) }} className="btn-primary flex items-center gap-2"><FiPlus /> Add Payment</button></div></div>
      <div className="grid shrink-0 grid-cols-2 gap-2 lg:grid-cols-4">
        <Card icon={FiCreditCard} label="Total Collected" value={formatCurrency(stats?.totalPayments?.totalAmount || 0)} />
        <Card icon={FiCheckCircle} label="Completed" value={formatCurrency(completed)} />
        <Card icon={FiClock} label="Pending" value={formatCurrency(pending)} />
        <Card icon={FiAlertCircle} label="Overdue Orders" value={stats?.overduePayments || 0} />
      </div>
      <AdminListToolbar search={query.search} onSearchChange={(value) => patch('search', value)} onReset={() => setQuery(baseInitial)} searchPlaceholder="Search shop, order, transaction, UPI reference...">
        <CustomerFilterDropdown value={query.customerId} onChange={(value) => patch('customerId', value)} />
        <FilterSelect label="Status" value={query.status} onChange={(value) => patch('status', value)}><option value="">All status</option>{['completed', 'pending', 'failed', 'refunded'].map((status) => <option key={status} value={status}>{pretty(status)}</option>)}</FilterSelect>
        <FilterSelect label="Type" value={query.type} onChange={(value) => patch('type', value)}><option value="">All payment types</option><option value="order">Order Payment</option><option value="credit">Credit Payment</option><option value="refund">Refund / Debit</option></FilterSelect>
        <FilterSelect label="Method" value={query.method} onChange={(value) => patch('method', value)}><option value="">All methods</option>{['cash', 'upi', 'bank_transfer', 'cheque'].map((method) => <option key={method} value={method}>{pretty(method)}</option>)}</FilterSelect>
        <DateInput label="From" value={query.dateFrom} onChange={(value) => patch('dateFrom', value)} />
        <DateInput label="To" value={query.dateTo} onChange={(value) => patch('dateTo', value)} />
      </AdminListToolbar>
      <DataTable columns={columns} rows={rows} loading={loading} sortBy={query.sortBy} sortOrder={query.sortOrder} onSort={(sortBy, sortOrder) => setQuery((current) => ({ ...current, sortBy, sortOrder, page: 1 }))} pagination={pagination} onPageChange={(page) => patch('page', page)} onPageSizeChange={(pageSize) => setQuery((current) => ({ ...current, pageSize, page: 1 }))} onRowClick={(payment) => setReceiptPayment(payment)} />
      <PaymentFormModal isOpen={paymentOpen} onClose={() => setPaymentOpen(false)} customerId={query.customerId || ''} initialMode={paymentMode} onSaved={(payment) => { load(); paymentService.getPaymentStats().then((response) => setStats(response.data)).catch(() => {}); if (payment) setReceiptPayment(payment) }} />
      <PaymentReceiptModal isOpen={Boolean(receiptPayment)} payment={receiptPayment} onClose={() => setReceiptPayment(null)} />
    </div>
  )
}

const DateInput = ({ label, value, onChange }) => <label><span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-secondary">{label}</span><input type="date" value={value} onChange={(event) => onChange(event.target.value)} className="h-8 w-full rounded-lg border border-border px-2 text-xs" /></label>
const Card = ({ icon: Icon, label, value }) => <div className="rounded-xl border border-border bg-white px-4 py-3 shadow-soft"><div className="flex items-center gap-2 text-secondary"><Icon /><span className="text-[11px] uppercase tracking-wide">{label}</span></div><p className="mt-1 text-lg font-bold">{value}</p></div>

export default Payments
