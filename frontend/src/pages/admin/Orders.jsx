import { useCallback, useEffect, useState } from 'react'
import { FiCreditCard, FiPlus } from 'react-icons/fi'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import DataTable from '../../components/admin/DataTable'
import AdminListToolbar, { FilterSelect } from '../../components/admin/AdminListToolbar'
import CustomerFilterDropdown from '../../components/admin/CustomerFilterDropdown'
import PaymentFormModal from '../../components/admin/PaymentFormModal'
import orderService from '../../services/orderService'
import useDebouncedValue from '../../hooks/useDebouncedValue'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDateTime } from '../../utils/formatDate'
import useStaffContext from '../../hooks/useStaffContext'

const baseInitial = {
  search: '', customerId: '', status: '', paymentStatus: '', attention: '', view: '',
  dateFrom: '', dateTo: '', sortBy: 'createdAt', sortOrder: 'desc', page: 1, pageSize: 20,
}
const orderStatuses = ['placed', 'confirmed', 'packed', 'assigned', 'picked_up', 'out_for_delivery', 'delivered', 'cancelled', 'returned', 'refunded']
const paymentStatuses = ['pending', 'partially_paid', 'fully_paid', 'refunded']
const pretty = (value = '') => value.replaceAll('_', ' ').replace(/\b\w/g, (character) => character.toUpperCase())
const getOrderCreator = (order) => order?.createdBy || order?.statusHistory?.[0]?.updatedBy || null
const getTrackingStatus = (order) => order?.orderType === 'refund' ? (order?.refundMeta?.status || 'return_requested') : order?.orderStatus
const isOpenOperationalOrder = (order) => order?.orderType === 'refund'
  ? !['refunded', 'cancelled'].includes(order?.refundMeta?.status)
  : ['placed', 'confirmed', 'packed', 'assigned', 'picked_up', 'out_for_delivery'].includes(order?.orderStatus)
const isDelayedOrder = (order) => {
  if (!isOpenOperationalOrder(order)) return false
  if (order?.expectedShipmentDate) return new Date(order.expectedShipmentDate).getTime() < Date.now()
  return order?.createdAt ? new Date(order.createdAt).getTime() < Date.now() - (48 * 60 * 60 * 1000) : false
}

const Orders = () => {
  const navigate = useNavigate()
  const { isPartner, basePath } = useStaffContext()
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState(() => ({
    ...baseInitial,
    search: searchParams.get('search') || '',
    customerId: searchParams.get('customerId') || '',
    status: searchParams.get('status') || '',
    paymentStatus: searchParams.get('paymentStatus') || '',
    attention: searchParams.get('pending') === 'true' ? 'pending' : searchParams.get('receivable') === 'true' ? 'receivable' : searchParams.get('overdue') === 'true' ? 'overdue' : '',
    view: searchParams.get('view') || '',
  }))
  const search = useDebouncedValue(query.search)
  const [rows, setRows] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, pages: 1, total: 0 })
  const [loading, setLoading] = useState(false)
  const [paymentTarget, setPaymentTarget] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const response = await orderService.getAllOrders({
        search: search || undefined,
        customerId: query.customerId || undefined,
        status: query.status || undefined,
        paymentStatus: query.paymentStatus || undefined,
        view: isPartner ? (query.view || undefined) : undefined,
        pending: query.attention === 'pending' ? true : undefined,
        receivable: query.attention === 'receivable' ? true : undefined,
        overdue: query.attention === 'overdue' ? true : undefined,
        dateFrom: query.dateFrom || undefined,
        dateTo: query.dateTo || undefined,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
        page: query.page,
        pageSize: query.pageSize,
      })
      const data = response.data || {}
      setRows(data.orders || [])
      setPagination({ page: data.page || 1, pageSize: data.pageSize || query.pageSize, pages: data.pages || 1, total: data.total || 0 })
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to load orders')
    } finally { setLoading(false) }
  }, [search, query.customerId, query.status, query.paymentStatus, query.view, query.attention, query.dateFrom, query.dateTo, query.sortBy, query.sortOrder, query.page, query.pageSize, isPartner])

  useEffect(() => { load() }, [load])
  useEffect(() => { setQuery((current) => ({ ...current, page: 1 })) }, [search])
  useEffect(() => { if (isPartner) setQuery((current) => ({ ...current, view: searchParams.get('view') || '', page: 1 })) }, [isPartner, searchParams])

  const patch = (key, value) => setQuery((current) => ({ ...current, [key]: value, ...(key !== 'page' ? { page: 1 } : {}) }))
  const reset = () => setQuery({ ...baseInitial, view: isPartner ? (searchParams.get('view') || '') : '' })


  const columns = [
    { key: 'orderNumber', label: 'Order No.', sortable: true, render: (order) => <div className="flex min-w-32 items-center gap-2"><b className="whitespace-nowrap text-primary">{order.orderNumber}</b>{order.orderType === 'refund' && <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-700">Return</span>}</div> },
    { key: 'customer', label: 'Customer', render: (order) => <div className="min-w-44 text-left"><button type="button" onClick={(event) => { event.stopPropagation(); navigate(`${basePath}/customers/${order.customer?._id}`) }} className="font-semibold text-left hover:text-primary hover:underline">{order.customer?.shopName || order.customer?.name || '—'}</button><p className="text-xs text-secondary">{order.customer?.phone || ''}</p></div> },
    { key: 'totalAmount', label: 'Amount', sortable: true, render: (order) => formatCurrency(order.totalAmount) },
    { key: 'remainingAmount', label: 'Remaining', sortable: true, render: (order) => <span className={(order.remainingAmount || 0) > 0 ? 'font-semibold text-red-600' : 'text-green-700'}>{formatCurrency(order.remainingAmount || 0)}</span> },
    { key: 'paymentStatus', label: 'Payment', sortable: true, render: (order) => { const paymentState = order.orderType === 'refund' ? (order.refundMeta?.settlementStatus || order.paymentStatus) : order.paymentStatus; return <span className={`whitespace-nowrap rounded-full px-2 py-1 text-xs font-semibold ${['fully_paid', 'refunded'].includes(paymentState) ? 'bg-green-50 text-green-700' : ['partially_paid', 'partially_refunded'].includes(paymentState) ? 'bg-amber-50 text-amber-700' : 'bg-gray-100 text-gray-700'}`}>{pretty(paymentState)}</span> } },
    { key: 'orderStatus', label: 'Tracking', sortable: true, render: (order) => { const tracking = getTrackingStatus(order); return <span className={`inline-flex min-w-32 justify-center rounded-full px-3 py-1.5 text-xs font-bold ${['cancelled'].includes(tracking) ? 'bg-red-50 text-red-700' : ['delivered', 'refunded'].includes(tracking) ? 'bg-green-50 text-green-700' : order.orderType === 'refund' ? 'bg-purple-50 text-purple-700' : 'bg-blue-50 text-blue-700'}`}>{tracking === 'delivered' ? 'Product Delivered' : pretty(tracking)}</span> } },
    { key: 'expectedShipmentDate', label: 'Expected Shipment', sortable: true, render: (order) => <div className="whitespace-nowrap"><span className={isDelayedOrder(order) ? 'font-semibold text-red-600' : ''}>{order.expectedShipmentDate ? formatDateTime(order.expectedShipmentDate) : 'Not set'}</span>{isDelayedOrder(order) && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700">Delayed</span>}</div> },
  ]



  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-xl font-bold sm:text-2xl">Orders</h2><p className="text-xs text-secondary">Create customer orders, review payment status and record payments against orders.</p></div>
        <button onClick={() => navigate(`${basePath}/orders/new`)} className="btn-primary flex items-center gap-2"><FiPlus /> Create Order</button>
      </div>

      <AdminListToolbar search={query.search} onSearchChange={(value) => patch('search', value)} onReset={reset} searchPlaceholder="Search order no., shop, owner, mobile...">
        <CustomerFilterDropdown value={query.customerId} onChange={(value) => patch('customerId', value)} />
        {isPartner && <FilterSelect label="Partner View" value={query.view || 'all'} onChange={(value) => patch('view', value)}><option value="all">All Orders</option><option value="assigned">Assigned Orders</option><option value="pending">Pending Delivery</option><option value="completed">Completed Orders</option></FilterSelect>}
        <FilterSelect label="Quick Filter" value={query.attention} onChange={(value) => patch('attention', value)}><option value="">All orders</option><option value="pending">Pending orders</option><option value="receivable">Receivable money</option><option value="overdue">Delayed / overdue orders</option></FilterSelect>
        <FilterSelect label="Order Status" value={query.status} onChange={(value) => patch('status', value)}><option value="">All order status</option>{orderStatuses.map((status) => <option key={status} value={status}>{pretty(status)}</option>)}</FilterSelect>
        <FilterSelect label="Payment" value={query.paymentStatus} onChange={(value) => patch('paymentStatus', value)}><option value="">All payments</option>{paymentStatuses.map((status) => <option key={status} value={status}>{pretty(status)}</option>)}</FilterSelect>
        <DateInput label="From" value={query.dateFrom} onChange={(value) => patch('dateFrom', value)} />
        <DateInput label="To" value={query.dateTo} onChange={(value) => patch('dateTo', value)} />
      </AdminListToolbar>

      <DataTable columns={columns} rows={rows} loading={loading} sortBy={query.sortBy} sortOrder={query.sortOrder} onSort={(sortBy, sortOrder) => setQuery((current) => ({ ...current, sortBy, sortOrder, page: 1 }))} pagination={pagination} onPageChange={(page) => patch('page', page)} onPageSizeChange={(pageSize) => setQuery((current) => ({ ...current, pageSize, page: 1 }))} onRowClick={(order) => navigate(`${basePath}/orders/${order._id}`)} />

      <PaymentFormModal isOpen={Boolean(paymentTarget)} onClose={() => setPaymentTarget(null)} customerId={paymentTarget?.customer?._id || ''} orderId={paymentTarget?._id || ''} onSaved={load} />
    </div>
  )
}

const DateInput = ({ label, value, onChange }) => <label><span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-secondary">{label}</span><input type="date" value={value} onChange={(event) => onChange(event.target.value)} className="h-10 rounded-lg border border-border px-2 text-sm" /></label>
export default Orders
