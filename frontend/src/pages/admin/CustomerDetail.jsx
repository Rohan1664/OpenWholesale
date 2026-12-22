import { useCallback, useEffect, useState } from 'react'
import { FiArrowLeft, FiCamera, FiCreditCard, FiEdit2, FiMapPin, FiPlus, FiShoppingCart } from 'react-icons/fi'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import CustomerFormModal from '../../components/admin/CustomerFormModal'
import PaymentFormModal from '../../components/admin/PaymentFormModal'
import PaymentReceiptModal from '../../components/admin/PaymentReceiptModal'
import DataTable from '../../components/admin/DataTable'
import userService from '../../services/userService'
import orderService from '../../services/orderService'
import paymentService from '../../services/paymentService'
import Loader from '../../components/common/Loader'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDateTime } from '../../utils/formatDate'
import useStaffContext from '../../hooks/useStaffContext'

const pretty = (value = '') => value.replaceAll('_', ' ').replace(/\b\w/g, (character) => character.toUpperCase())
const getOrderCreator = (order) => order?.createdBy || order?.statusHistory?.[0]?.updatedBy || null

const CustomerDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isPartner, basePath } = useStaffContext()
  const [tab, setTab] = useState('details')
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editOpen, setEditOpen] = useState(false)
  const [openCameraOnEdit, setOpenCameraOnEdit] = useState(false)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [receiptPayment, setReceiptPayment] = useState(null)

  const [orders, setOrders] = useState([])
  const [orderPage, setOrderPage] = useState({ page: 1, pageSize: 10, pages: 1, total: 0 })
  const [ordersLoading, setOrdersLoading] = useState(false)

  const [payments, setPayments] = useState([])
  const [paymentPage, setPaymentPage] = useState({ page: 1, pageSize: 10, pages: 1, total: 0 })
  const [paymentsLoading, setPaymentsLoading] = useState(false)

  const [statement, setStatement] = useState({ openingBalance: 0, openingCredit: 0, currentBalance: 0, transactions: [], page: 1, pageSize: 10, pages: 1, total: 0 })
  const [statementLoading, setStatementLoading] = useState(false)

  const loadSummary = useCallback(async () => {
    setLoading(true)
    try { setSummary((await userService.getCustomerSummary(id)).data) }
    catch (error) { toast.error(error?.response?.data?.message || 'Unable to load customer') }
    finally { setLoading(false) }
  }, [id])

  const loadOrders = useCallback(async (page = orderPage.page, pageSize = orderPage.pageSize) => {
    setOrdersLoading(true)
    try {
      const response = await orderService.getAllOrders({ customerId: id, page, pageSize, sortBy: 'createdAt', sortOrder: 'desc', ...(isPartner ? { scope: 'all' } : {}) })
      const data = response.data || {}
      setOrders(data.orders || [])
      setOrderPage({ page: data.page || 1, pageSize: data.pageSize || pageSize, pages: data.pages || 1, total: data.total || 0 })
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to load customer orders') }
    finally { setOrdersLoading(false) }
  }, [id, orderPage.page, orderPage.pageSize, isPartner])

  const loadPayments = useCallback(async (page = paymentPage.page, pageSize = paymentPage.pageSize) => {
    setPaymentsLoading(true)
    try {
      const response = await paymentService.getAllPayments({ customerId: id, page, pageSize, sortBy: 'collectionDate', sortOrder: 'desc' })
      const data = response.data || {}
      setPayments(data.payments || [])
      setPaymentPage({ page: data.page || 1, pageSize: data.pageSize || pageSize, pages: data.pages || 1, total: data.total || 0 })
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to load customer payments') }
    finally { setPaymentsLoading(false) }
  }, [id, paymentPage.page, paymentPage.pageSize])

  const loadStatement = useCallback(async (page = statement.page, pageSize = statement.pageSize) => {
    setStatementLoading(true)
    try {
      const response = await userService.getCustomerStatement(id, { page, pageSize })
      const data = response.data || {}
      setStatement({
        openingBalance: data.openingBalance || 0,
        openingCredit: data.openingCredit || 0,
        currentBalance: data.currentBalance || 0,
        transactions: data.transactions || [],
        page: data.page || 1,
        pageSize: data.pageSize || pageSize,
        pages: data.pages || 1,
        total: data.total || 0,
      })
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to load customer statement') }
    finally { setStatementLoading(false) }
  }, [id, statement.page, statement.pageSize])

  useEffect(() => { loadSummary() }, [loadSummary])
  useEffect(() => { if (tab === 'orders') loadOrders() }, [tab, orderPage.page, orderPage.pageSize])
  useEffect(() => { if (tab === 'payments') loadPayments() }, [tab, paymentPage.page, paymentPage.pageSize])
  useEffect(() => { if (tab === 'statement') loadStatement() }, [tab, statement.page, statement.pageSize])

  if (loading && !summary) return <Loader />
  const customer = summary?.customer
  const stats = summary?.stats || {}
  if (!customer) return <div className="rounded-xl border border-border bg-white p-8 text-center">Customer not found.</div>

  const orderColumns = [
    { key: 'orderNumber', label: 'Order', render: (order) => <b>{order.orderNumber}</b> },
    { key: 'createdAt', label: 'Date', render: (order) => formatDateTime(order.createdAt) },
    { key: 'totalAmount', label: 'Total', render: (order) => formatCurrency(order.totalAmount) },
    { key: 'remainingAmount', label: 'Remaining', render: (order) => <b className={(order.remainingAmount || 0) > 0 ? 'text-red-600' : 'text-green-700'}>{formatCurrency(order.remainingAmount || 0)}</b> },
    { key: 'paymentStatus', label: 'Payment', render: (order) => pretty(order.paymentStatus) },
    { key: 'orderStatus', label: 'Status', render: (order) => pretty(order.orderStatus) },
    { key: 'createdBy', label: 'Created By', render: (order) => getOrderCreator(order)?.name || 'Legacy / Unknown' },
  ]

  const paymentColumns = [
    { key: 'collectionDate', label: 'Date', render: (payment) => formatDateTime(payment.collectionDate) },
    { key: 'receiptNumber', label: 'Receipt', render: (payment) => <b className="text-primary">{payment.receiptNumber || '—'}</b> },
    { key: 'type', label: 'Type', render: (payment) => payment.paymentType === 'credit' ? 'Opening Credit' : payment.paymentType === 'refund' || Number(payment.amount || 0) < 0 ? 'Refund / Debit' : 'Order Payment' },
    { key: 'order', label: 'Order', render: (payment) => payment.order?._id ? <button onClick={() => navigate(`${basePath}/orders/${payment.order._id}`)} className="font-semibold text-primary hover:underline">{payment.order.orderNumber || 'Order'}</button> : <span className="text-secondary">Opening Credit</span> },
    { key: 'paymentMethod', label: 'Method', render: (payment) => pretty(payment.paymentMethod) },
    { key: 'reference', label: 'Reference', render: (payment) => payment.upiReference || payment.transactionId || '—' },
    { key: 'createdBy', label: 'Payment Made By', render: (payment) => payment.createdBy?.name || payment.collectedBy?.name || '—' },
    { key: 'amount', label: 'Amount', render: (payment) => { const isDebit = payment.paymentType === 'refund' || payment.ledgerSide === 'debit' || Number(payment.amount || 0) < 0; return <b className={isDebit ? 'text-red-600' : 'text-green-700'}>{isDebit ? 'Debit ' : ''}{formatCurrency(Math.abs(Number(payment.amount || 0)))}</b> } },
  ]

  const statementColumns = [
    { key: 'date', label: 'Date', render: (row) => formatDateTime(row.date) },
    { key: 'transaction', label: 'Transaction', render: (row) => <b>{row.transaction}</b> },
    { key: 'transactionNo', label: 'Transaction No.', render: (row) => row.transactionNo || '—' },
    { key: 'reference', label: 'Reference / Details', render: (row) => <span className="min-w-56">{row.reference || '—'}</span> },
    { key: 'madeBy', label: 'Made By', render: (row) => <div><p className="font-medium">{row.madeBy?.name || 'Legacy / Unknown'}</p><p className="text-xs text-secondary">{row.madeBy?.role ? pretty(row.madeBy.role === 'delivery' ? 'partner' : row.madeBy.role) : '—'}</p></div> },
    { key: 'debit', label: 'Debit (Invoice)', render: (row) => row.debit ? <span className="font-semibold">{formatCurrency(row.debit)}</span> : '—' },
    { key: 'credit', label: 'Credit (Payment)', render: (row) => row.credit ? <span className="font-semibold text-green-700">{formatCurrency(row.credit)}</span> : '—' },
    { key: 'receivableBalance', label: 'Receivable Balance', render: (row) => <b className={Number(row.receivableBalance || 0) > 0 ? 'text-red-600' : 'text-green-700'}>{formatCurrency(row.receivableBalance || 0)}</b> },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 overflow-hidden">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(`${basePath}/customers`)} className="rounded-lg border border-border p-2 hover:bg-cream"><FiArrowLeft /></button>
          <div><h2 className="text-xl font-bold sm:text-2xl">{customer.shopName || customer.ownerName || customer.name}</h2><p className="text-xs text-secondary">Customer detail, orders, payments and statement</p></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => { setOpenCameraOnEdit(true); setEditOpen(true) }} className="btn-outline flex items-center gap-2"><FiCamera /> Camera</button>
          <button onClick={() => { setOpenCameraOnEdit(false); setEditOpen(true) }} className="btn-outline flex items-center gap-2"><FiEdit2 /> Edit Customer</button>
          <button onClick={() => navigate(`${basePath}/orders/new?customerId=${customer._id}`)} className="btn-outline flex items-center gap-2"><FiPlus /> Create Order</button>
          <button onClick={() => setPaymentOpen(true)} className="btn-primary flex items-center gap-2"><FiCreditCard /> Add Payment</button>
        </div>
      </div>

      <div className="grid shrink-0 grid-cols-2 gap-2 xl:grid-cols-6">
        <Stat label="Receivable" value={formatCurrency(stats.receivable || 0)} note={`${stats.receivableOrders || 0} delivered unpaid orders`} danger={(stats.receivable || 0) > 0} />
        <Stat label="Opening Credit Left" value={formatCurrency(stats.openingCreditRemaining ?? stats.openingCredit ?? 0)} note={`Original ${formatCurrency(stats.openingCredit || 0)}`} danger={(stats.openingCreditRemaining || 0) > 0} />
        <Stat label="Credit Limit" value={stats.unlimitedCredit ? '∞ Unlimited' : formatCurrency(stats.creditLimit || 0)} note={stats.unlimitedCredit ? 'No finite cap' : 'New orders block at/above limit'} />
        <Stat label="Last 30 Days Orders" value={stats.last30DaysOrders || 0} note={formatCurrency(stats.last30DaysOrderValue || 0)} />
        <Stat label="Last 30 Days Order Value" value={formatCurrency(stats.last30DaysOrderValue || 0)} note={`${stats.last30DaysOrders || 0} orders`} />
        <Stat label="Last 30 Days Payments" value={formatCurrency(stats.last30DaysPayments || 0)} note={`${stats.last30DaysPaymentCount || 0} payments`} success />
      </div>

      <div className="flex shrink-0 gap-1 overflow-x-auto rounded-xl border border-border bg-white p-1 shadow-soft">
        {[
          ['details', 'Details'],
          ['orders', `Orders (${stats.allTimeOrders || 0})`],
          ['payments', 'Payments'],
          ['statement', 'Statement'],
        ].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold ${tab === key ? 'bg-primary text-white' : 'text-secondary hover:bg-cream'}`}>{label}</button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        {tab === 'details' && (
          <div className="h-full overflow-auto pb-3">
            <div className="grid gap-4 xl:grid-cols-[.8fr_1.2fr]">
              <section className="rounded-xl border border-border bg-white p-5 shadow-soft">
                <div className="flex items-center gap-4">
                  {customer.shopImage?.url ? <img src={customer.shopImage.url} alt="Shop" className="h-28 w-32 rounded-2xl object-cover" /> : <div className="flex h-28 w-32 items-center justify-center rounded-2xl bg-cream text-4xl">🏪</div>}
                  <div>
                    <h3 className="text-lg font-bold">{customer.shopName}</h3>
                    <p className="text-secondary">{customer.ownerName || customer.name}</p>
                    <span className={`mt-2 inline-block rounded-full px-2 py-1 text-xs font-semibold ${customer.isUrban ? 'bg-blue-50 text-blue-700' : 'bg-green-50 text-green-700'}`}>{customer.isUrban ? 'Urban Pricing' : 'Rural Pricing'}</span>
                  </div>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <Info label="Mobile" value={customer.phone} />
                  <Info label="Email" value={customer.email} />
                  <Info label="GSTIN" value={customer.gstin || 'Not provided'} />
                  <Info label="Refund Method" value={pretty(customer.refundPreference?.preferredMethod || 'cash')} />
                  <Info label="Status" value={customer.isActive ? 'Active' : 'Inactive'} />
                  <Info label="Total Orders" value={customer.totalOrders || 0} />
                  <Info label="Opening Credit" value={formatCurrency(customer.openingCredit || 0)} />
                  <Info label="Receivable" value={formatCurrency(customer.outstandingBalance || 0)} />
                  <Info label="Credit Limit" value={Number(customer.creditLimit || 0) <= 0 ? '∞ Unlimited' : formatCurrency(customer.creditLimit)} />
                </div>
              </section>

              <div className="space-y-4">
                <section className="rounded-xl border border-border bg-white p-5 shadow-soft">
                  <h3 className="mb-3 font-semibold">Registered Location</h3>
                  <div className="flex gap-3"><FiMapPin className="mt-1 shrink-0 text-primary" /><div><p>{customer.registeredLocation?.address || 'No address registered'}</p><p className="text-sm text-secondary">{[customer.registeredLocation?.district, customer.registeredLocation?.state].filter(Boolean).join(', ')}</p>{customer.registeredLocation?.latitude != null && <p className="mt-1 text-xs text-secondary">{customer.registeredLocation.latitude}, {customer.registeredLocation.longitude}</p>}</div></div>
                </section>
                <section className="rounded-xl border border-border bg-white p-5 shadow-soft">
                  <h3 className="mb-3 font-semibold">Contact Persons</h3>
                  {customer.contactPersons?.length ? <div className="grid gap-2 md:grid-cols-2">{customer.contactPersons.map((contact) => <div key={contact._id || `${contact.name}-${contact.phone}`} className="rounded-lg bg-cream-light p-3"><p className="font-semibold">{contact.name}</p><p className="text-xs text-secondary">{contact.phone || '—'}</p><p className="text-xs text-secondary">{contact.email || '—'}</p></div>)}</div> : <p className="text-sm text-secondary">No additional contact persons</p>}
                </section>
              </div>
            </div>
          </div>
        )}

        {tab === 'orders' && <DataTable columns={orderColumns} rows={orders} loading={ordersLoading} pagination={orderPage} onPageChange={(page) => setOrderPage((current) => ({ ...current, page }))} onPageSizeChange={(pageSize) => setOrderPage((current) => ({ ...current, page: 1, pageSize }))} onRowClick={(order) => navigate(`${basePath}/orders/${order._id}`)} />}

        {tab === 'payments' && <DataTable columns={paymentColumns} rows={payments} loading={paymentsLoading} pagination={paymentPage} onPageChange={(page) => setPaymentPage((current) => ({ ...current, page }))} onPageSizeChange={(pageSize) => setPaymentPage((current) => ({ ...current, page: 1, pageSize }))} onRowClick={(payment) => setReceiptPayment(payment)} />}

        {tab === 'statement' && (
          <div className="flex h-full min-h-0 flex-col gap-3">
            <div className="grid shrink-0 grid-cols-1 gap-2 sm:grid-cols-3">
              <Mini label="Opening Balance" value={formatCurrency(statement.openingBalance || 0)} />
              <Mini label="Opening Credit" value={formatCurrency(statement.openingCredit || 0)} />
              <Mini label="Statement Balance" value={formatCurrency(statement.currentBalance || 0)} danger={Number(statement.currentBalance || 0) > 0} />
            </div>
            <DataTable
              columns={statementColumns}
              rows={statement.page === 1 ? [{
                _id: 'opening-balance',
                date: customer.createdAt || new Date(),
                type: 'opening',
                transaction: 'Opening Balance',
                transactionNo: '—',
                reference: 'Customer opening credit / balance',
                debit: 0,
                credit: 0,
                receivableBalance: statement.openingBalance || 0,
              }, ...statement.transactions] : statement.transactions}
              loading={statementLoading}
              pagination={statement}
              onPageChange={(page) => setStatement((current) => ({ ...current, page }))}
              onPageSizeChange={(pageSize) => setStatement((current) => ({ ...current, page: 1, pageSize }))}
              emptyText="No statement transactions yet"
              onRowClick={(row) => row.type === 'payment' ? setReceiptPayment({ _id: row.paymentId }) : row.type === 'invoice' && row.orderId ? navigate(`${basePath}/orders/${row.orderId}`) : undefined}
            />
          </div>
        )}
      </div>

      <CustomerFormModal
        isOpen={editOpen}
        customer={customer}
        openCameraOnOpen={openCameraOnEdit}
        onClose={() => { setEditOpen(false); setOpenCameraOnEdit(false) }}
        onSaved={() => { loadSummary(); if (tab === 'statement') loadStatement() }}
      />
      <PaymentFormModal isOpen={paymentOpen} onClose={() => setPaymentOpen(false)} customerId={customer._id} onSaved={(payment) => {
        loadSummary()
        if (tab === 'payments') loadPayments()
        if (tab === 'orders') loadOrders()
        if (tab === 'statement') loadStatement()
        if (payment) setReceiptPayment(payment)
      }} />
      <PaymentReceiptModal isOpen={Boolean(receiptPayment)} payment={receiptPayment} onClose={() => setReceiptPayment(null)} />
    </div>
  )
}

const Stat = ({ label, value, note, danger, success }) => <div className="rounded-xl border border-border bg-white p-4 shadow-soft"><p className="text-xs font-semibold uppercase tracking-wide text-secondary">{label}</p><p className={`mt-2 text-xl font-bold ${danger ? 'text-red-600' : success ? 'text-green-700' : ''}`}>{value}</p><p className="mt-1 text-xs text-secondary">{note}</p></div>
const Mini = ({ label, value, danger }) => <div className="rounded-xl border border-border bg-white px-4 py-3 shadow-soft"><p className="text-xs uppercase text-secondary">{label}</p><p className={`mt-1 text-lg font-bold ${danger ? 'text-red-600' : ''}`}>{value}</p></div>
const Info = ({ label, value }) => <div className="rounded-lg bg-cream-light p-3"><p className="text-xs text-secondary">{label}</p><p className="mt-1 font-semibold">{value || '—'}</p></div>

export default CustomerDetail
