import { useCallback, useEffect, useMemo, useState } from 'react'
import { FiArrowLeft, FiEdit2, FiExternalLink, FiFileText, FiTruck } from 'react-icons/fi'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import userService from '../../services/userService'
import orderService from '../../services/orderService'
import paymentService from '../../services/paymentService'
import DataTable from '../../components/admin/DataTable'
import DeliveryPartnerFormModal from '../../components/admin/DeliveryPartnerFormModal'
import PaymentReceiptModal from '../../components/admin/PaymentReceiptModal'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'

const DeliveryPartnerDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('details')
  const [editOpen, setEditOpen] = useState(false)
  const [receipt, setReceipt] = useState(null)
  const [orders, setOrders] = useState([])
  const [ordersPage, setOrdersPage] = useState({ page: 1, pageSize: 10, pages: 1, total: 0 })
  const [payments, setPayments] = useState([])
  const [paymentsPage, setPaymentsPage] = useState({ page: 1, pageSize: 10, pages: 1, total: 0 })
  const [tableLoading, setTableLoading] = useState(false)

  const loadSummary = useCallback(async () => {
    setLoading(true)
    try {
      const response = await userService.getDeliveryPartnerSummary(id)
      setSummary(response.data)
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to load delivery partner')
    } finally { setLoading(false) }
  }, [id])

  const loadOrders = useCallback(async (page = ordersPage.page, pageSize = ordersPage.pageSize) => {
    setTableLoading(true)
    try {
      const response = await orderService.getAllOrders({ deliveryPartnerId: id, page, pageSize, sortBy: 'createdAt', sortOrder: 'desc' })
      const data = response.data || {}
      setOrders(data.orders || [])
      setOrdersPage({ page: data.page || page, pageSize: data.pageSize || pageSize, pages: data.pages || 1, total: data.total || 0 })
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to load partner orders') }
    finally { setTableLoading(false) }
  }, [id, ordersPage.page, ordersPage.pageSize])

  const loadPayments = useCallback(async (page = paymentsPage.page, pageSize = paymentsPage.pageSize) => {
    setTableLoading(true)
    try {
      const response = await paymentService.getAllPayments({ deliveryPartnerId: id, page, pageSize, sortBy: 'collectionDate', sortOrder: 'desc' })
      const data = response.data || {}
      setPayments(data.payments || [])
      setPaymentsPage({ page: data.page || page, pageSize: data.pageSize || pageSize, pages: data.pages || 1, total: data.total || 0 })
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to load partner payments') }
    finally { setTableLoading(false) }
  }, [id, paymentsPage.page, paymentsPage.pageSize])

  useEffect(() => { loadSummary() }, [loadSummary])
  useEffect(() => { if (tab === 'orders') loadOrders() }, [tab, id])
  useEffect(() => { if (tab === 'payments') loadPayments() }, [tab, id])

  const partner = summary?.partner
  const stats = summary?.stats || {}
  const documents = useMemo(() => partner ? [
    { label: 'Aadhaar', value: partner.deliveryProfile?.aadhaarNumber, document: partner.deliveryProfile?.aadhaarPhoto },
    { label: 'PAN', value: partner.deliveryProfile?.panNumber, document: partner.deliveryProfile?.panPhoto },
    { label: 'Licence', value: '', document: partner.deliveryProfile?.licencePhoto },
  ] : [], [partner])

  const orderColumns = [
    { key: 'orderNumber', label: 'Order', render: (order) => <b>{order.orderNumber}</b> },
    { key: 'customer', label: 'Customer', render: (order) => order.customer?.shopName || order.customer?.ownerName || order.customer?.name || '—' },
    { key: 'createdAt', label: 'Date', render: (order) => formatDate(order.createdAt) },
    { key: 'totalAmount', label: 'Order Total', render: (order) => formatCurrency(order.totalAmount) },
    { key: 'paidAmount', label: 'Paid', render: (order) => formatCurrency(order.paidAmount) },
    { key: 'remainingAmount', label: 'Remaining', render: (order) => <b className={Number(order.remainingAmount) > 0 ? 'text-amber-700' : 'text-green-700'}>{formatCurrency(order.remainingAmount)}</b> },
    { key: 'orderStatus', label: 'Status', render: (order) => <span className="rounded-full bg-cream px-2 py-1 text-xs font-semibold capitalize">{String(order.orderStatus || '').replaceAll('_', ' ')}</span> },
  ]

  const paymentColumns = [
    { key: 'receiptNumber', label: 'Receipt', render: (payment) => <b>{payment.receiptNumber || payment._id?.slice(-8)?.toUpperCase()}</b> },
    { key: 'order', label: 'Order', render: (payment) => payment.order?.orderNumber || '—' },
    { key: 'customer', label: 'Customer', render: (payment) => payment.customer?.shopName || payment.customer?.ownerName || payment.customer?.name || '—' },
    { key: 'collectionDate', label: 'Date', render: (payment) => formatDate(payment.collectionDate || payment.createdAt) },
    { key: 'paymentMethod', label: 'Method', render: (payment) => String(payment.paymentMethod || '').replaceAll('_', ' ').toUpperCase() },
    { key: 'amount', label: 'Amount', render: (payment) => <b>{formatCurrency(payment.amount)}</b> },
  ]

  if (loading) return <div className="flex h-full items-center justify-center text-secondary">Loading delivery partner...</div>
  if (!partner) return <div className="p-6">Delivery partner not found.</div>

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-hidden">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/admin/delivery-partners')} className="rounded-lg border border-border p-2 hover:bg-cream"><FiArrowLeft /></button>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cream text-primary"><FiTruck /></div>
          <div><h2 className="text-xl font-bold sm:text-2xl">{partner.name}</h2><p className="text-xs text-secondary">{partner.phone} · {partner.email}</p></div>
        </div>
        <button onClick={() => setEditOpen(true)} className="btn-outline flex items-center gap-2"><FiEdit2 /> Edit Partner</button>
      </div>

      <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Assigned Orders" value={stats.assignedOrders || 0} />
        <Stat label="Completed" value={stats.completedOrders || 0} />
        <Stat label="Pending" value={stats.pendingOrders || 0} />
        <Stat label="Order Payments" value={stats.paymentCount || 0} />
        <Stat label="Payment Value" value={formatCurrency(stats.totalCollected || 0)} />
      </div>

      <div className="flex shrink-0 gap-2 border-b border-border">
        {['details', 'orders', 'payments'].map((item) => <button key={item} onClick={() => setTab(item)} className={`border-b-2 px-4 py-2 text-sm font-semibold capitalize ${tab === item ? 'border-primary text-primary' : 'border-transparent text-secondary'}`}>{item}</button>)}
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        {tab === 'details' && <div className="no-scrollbar h-full overflow-y-auto rounded-xl border border-border bg-white p-5 shadow-soft">
          <div className="grid gap-5 xl:grid-cols-2">
            <section><h3 className="mb-3 font-semibold">Partner Details</h3><div className="grid gap-3 sm:grid-cols-2"><Field label="Name" value={partner.name} /><Field label="Email" value={partner.email} /><Field label="Phone" value={partner.phone} /><Field label="Status" value={partner.isActive ? 'Active' : 'Inactive'} /><div className="sm:col-span-2"><Field label="Address" value={partner.deliveryProfile?.address || '—'} /></div></div></section>
            <section><h3 className="mb-3 font-semibold">Documents</h3><div className="space-y-2">{documents.map((item) => <div key={item.label} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3"><div className="flex min-w-0 items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-cream text-primary"><FiFileText /></div><div className="min-w-0"><p className="font-semibold">{item.label}</p><p className="truncate text-xs text-secondary">{item.value || item.document?.originalName || 'Document'}</p></div></div>{item.document?.url ? <a href={item.document.url} target="_blank" rel="noreferrer" className="btn-outline flex items-center gap-2 text-xs">Open <FiExternalLink /></a> : <span className="text-xs text-amber-700">Missing</span>}</div>)}</div></section>
          </div>
        </div>}

        {tab === 'orders' && <DataTable columns={orderColumns} rows={orders} loading={tableLoading} onRowClick={(order) => navigate(`/admin/orders/${order._id}`)} pagination={ordersPage} onPageChange={(page) => { setOrdersPage((current) => ({ ...current, page })); loadOrders(page, ordersPage.pageSize) }} onPageSizeChange={(pageSize) => { setOrdersPage((current) => ({ ...current, page: 1, pageSize })); loadOrders(1, pageSize) }} emptyText="No orders assigned to this delivery partner." />}

        {tab === 'payments' && <DataTable columns={paymentColumns} rows={payments} loading={tableLoading} onRowClick={setReceipt} pagination={paymentsPage} onPageChange={(page) => { setPaymentsPage((current) => ({ ...current, page })); loadPayments(page, paymentsPage.pageSize) }} onPageSizeChange={(pageSize) => { setPaymentsPage((current) => ({ ...current, page: 1, pageSize })); loadPayments(1, pageSize) }} emptyText="No payments for this partner's orders." />}
      </div>

      <DeliveryPartnerFormModal isOpen={editOpen} partner={partner} onClose={() => setEditOpen(false)} onSaved={loadSummary} />
      <PaymentReceiptModal isOpen={Boolean(receipt)} payment={receipt} onClose={() => setReceipt(null)} />
    </div>
  )
}

const Stat = ({ label, value }) => <div className="rounded-xl border border-border bg-white p-4 shadow-soft"><p className="text-xs text-secondary">{label}</p><p className="mt-1 text-xl font-bold">{value}</p></div>
const Field = ({ label, value }) => <div className="rounded-lg bg-cream-light p-3"><p className="text-[11px] font-semibold uppercase tracking-wide text-secondary">{label}</p><p className="mt-1 text-sm font-semibold">{value || '—'}</p></div>
export default DeliveryPartnerDetail
