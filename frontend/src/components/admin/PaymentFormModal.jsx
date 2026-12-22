import { useEffect, useMemo, useState } from 'react'
import { FiCreditCard, FiDollarSign } from 'react-icons/fi'
import toast from 'react-hot-toast'
import AdminEntityModal from './AdminEntityModal'
import CustomerFilterDropdown from './CustomerFilterDropdown'
import orderService from '../../services/orderService'
import paymentService from '../../services/paymentService'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDateTime } from '../../utils/formatDate'

const pretty = (value = '') => String(value || '').replaceAll('_', ' ').replace(/\b\w/g, (character) => character.toUpperCase())
const emptyForm = { amount: '', paymentMethod: 'cash', reference: '', notes: '' }

const PaymentFormModal = ({ isOpen, onClose, customerId: initialCustomerId = '', orderId: initialOrderId = '', initialMode = 'order', onSaved }) => {
  const [mode, setMode] = useState('order')
  const [customerId, setCustomerId] = useState(initialCustomerId)
  const [orderId, setOrderId] = useState(initialOrderId)
  const [orders, setOrders] = useState([])
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [payments, setPayments] = useState([])
  const [eligibility, setEligibility] = useState(null)
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [loadingContext, setLoadingContext] = useState(false)
  const [saving, setSaving] = useState(false)
  const [paymentSettings, setPaymentSettings] = useState(null)
  const [settingsLoading, setSettingsLoading] = useState(false)
  const [form, setForm] = useState(emptyForm)

  useEffect(() => {
    if (!isOpen) return
    setMode(initialMode === 'credit' ? 'credit' : 'order')
    setCustomerId(initialCustomerId || '')
    setOrderId(initialOrderId || '')
    setSelectedOrder(null)
    setPayments([])
    setEligibility(null)
    setForm(emptyForm)
  }, [isOpen, initialCustomerId, initialOrderId, initialMode])

  useEffect(() => {
    if (!isOpen) return
    let cancelled = false
    setSettingsLoading(true)
    paymentService.getPaymentSettings()
      .then((response) => { if (!cancelled) setPaymentSettings(response?.data || null) })
      .catch(() => { if (!cancelled) setPaymentSettings(null) })
      .finally(() => { if (!cancelled) setSettingsLoading(false) })
    return () => { cancelled = true }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || !customerId || mode !== 'order') {
      if (!customerId) setOrders([])
      return
    }
    let cancelled = false
    setLoadingOrders(true)
    orderService.getAllOrders({ customerId, page: 1, pageSize: 20, sortBy: 'createdAt', sortOrder: 'desc' })
      .then((response) => { if (!cancelled) setOrders(response?.data?.orders || []) })
      .catch((error) => { if (!cancelled) toast.error(error?.response?.data?.message || 'Unable to load customer orders') })
      .finally(() => { if (!cancelled) setLoadingOrders(false) })
    return () => { cancelled = true }
  }, [isOpen, customerId, mode])

  useEffect(() => {
    if (!isOpen || !customerId || mode !== 'credit') { setEligibility(null); return }
    let cancelled = false
    setLoadingContext(true)
    paymentService.getCreditPaymentEligibility(customerId)
      .then((response) => {
        if (cancelled) return
        const next = response?.data || null
        setEligibility(next)
        setForm((current) => ({ ...current, amount: next?.eligible && Number(next?.openingCreditRemaining || 0) > 0 ? String(next.openingCreditRemaining) : '' }))
      })
      .catch((error) => { if (!cancelled) toast.error(error?.response?.data?.message || 'Unable to check credit payment') })
      .finally(() => { if (!cancelled) setLoadingContext(false) })
    return () => { cancelled = true }
  }, [isOpen, customerId, mode])

  useEffect(() => {
    if (!isOpen || !orderId || mode !== 'order') { setSelectedOrder(null); setPayments([]); return }
    let cancelled = false
    const load = async () => {
      setLoadingContext(true)
      try {
        let order = orders.find((item) => item._id === orderId) || null
        if (!order) order = (await orderService.getOrderById(orderId))?.data || null
        if (cancelled) return
        if (customerId && order?.customer?._id && order.customer._id !== customerId) {
          toast.error('This order does not belong to the selected customer')
          setOrderId('')
          return
        }
        setSelectedOrder(order)
        const response = await paymentService.getAllPayments({ orderId, page: 1, pageSize: 20, sortBy: 'collectionDate', sortOrder: 'desc' })
        if (!cancelled) {
          setPayments(response?.data?.payments || [])
          setForm((current) => ({ ...current, amount: Number(order?.remainingAmount || 0) > 0 ? String(order.remainingAmount) : '' }))
        }
      } catch (error) {
        if (!cancelled) toast.error(error?.response?.data?.message || 'Unable to load payment details')
      } finally { if (!cancelled) setLoadingContext(false) }
    }
    load()
    return () => { cancelled = true }
  }, [isOpen, orderId, customerId, orders, mode])

  const orderMax = Number(selectedOrder?.remainingAmount || 0)
  const creditMax = Number(eligibility?.openingCreditRemaining || 0)
  const maxAmount = mode === 'credit' ? creditMax : orderMax
  const canPayOrder = Boolean(customerId && orderId && orderMax > 0 && !['cancelled', 'refunded'].includes(selectedOrder?.orderStatus))
  const canPayCredit = Boolean(customerId && eligibility?.eligible && creditMax > 0)
  const canPay = mode === 'credit' ? canPayCredit : canPayOrder
  const totalPaidFromHistory = useMemo(() => payments.filter((item) => item.paymentStatus === 'completed').reduce((sum, item) => sum + Number(item.amount || 0), 0), [payments])

  const changeMode = (next) => {
    setMode(next)
    setForm(emptyForm)
    if (next === 'credit') { setOrderId(''); setSelectedOrder(null); setPayments([]) }
  }

  const submit = async (event) => {
    event.preventDefault()
    const amount = Number(form.amount)
    if (!customerId) return toast.error('Select a customer')
    if (mode === 'order' && (!orderId || !selectedOrder)) return toast.error('Select an order')
    if (!Number.isFinite(amount) || amount <= 0) return toast.error('Enter a valid payment amount')
    if (!canPay) return toast.error(mode === 'credit' ? 'Credit payment is not available until all orders are fully paid' : 'This order has no payable balance')
    if (amount > maxAmount) return toast.error(`Payment cannot exceed ${formatCurrency(maxAmount)}`)
    if (form.paymentMethod === 'upi' && !form.reference.trim()) return toast.error('UPI reference is required')

    const payload = {
      customerId,
      amount,
      paymentMethod: form.paymentMethod,
      ...(form.paymentMethod === 'upi' ? { upiReference: form.reference.trim() } : form.reference.trim() ? { transactionId: form.reference.trim() } : {}),
      notes: form.notes.trim(),
    }
    setSaving(true)
    try {
      const response = mode === 'credit'
        ? await paymentService.recordCreditPayment(payload)
        : await paymentService.recordPayment({ ...payload, orderId })
      toast.success(mode === 'credit' ? 'Credit payment recorded' : 'Payment recorded')
      onSaved?.(response?.data?.payment || null)
      onClose?.()
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to record payment')
    } finally { setSaving(false) }
  }

  return (
    <AdminEntityModal isOpen={isOpen} onClose={onClose} title="Add Payment" size="2xl" panelClassName="h-[82vh] min-h-[82vh] max-h-[82vh]" bodyClassName="overflow-y-auto">
      <form onSubmit={submit} className="space-y-5">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1">
          <button type="button" onClick={() => changeMode('order')} className={`rounded-lg px-3 py-2 text-sm font-semibold ${mode === 'order' ? 'bg-white text-primary shadow-sm' : 'text-secondary'}`}>Order Payment</button>
          <button type="button" onClick={() => changeMode('credit')} className={`rounded-lg px-3 py-2 text-sm font-semibold ${mode === 'credit' ? 'bg-white text-primary shadow-sm' : 'text-secondary'}`}>Pay Credits</button>
        </div>

        <div className={`grid gap-4 ${mode === 'order' ? 'lg:grid-cols-2' : ''}`}>
          <CustomerFilterDropdown
            label="1. Select Customer"
            value={customerId}
            onChange={(value) => { setCustomerId(value); setOrderId(''); setSelectedOrder(null); setPayments([]); setEligibility(null) }}
            allowClear={false}
            emptyLabel="Select customer"
          />
          {mode === 'order' && <label>
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-secondary">2. Select Order</span>
            <select value={orderId} disabled={!customerId || loadingOrders} onChange={(event) => setOrderId(event.target.value)} className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm disabled:bg-gray-50">
              <option value="">{loadingOrders ? 'Loading orders...' : customerId ? 'Select customer order' : 'Select customer first'}</option>
              {orders.map((order) => <option key={order._id} value={order._id}>{order.orderNumber} • {formatCurrency(order.totalAmount)} • Due {formatCurrency(order.remainingAmount || 0)}{order.paymentStatus === 'fully_paid' ? ' • PAID' : ''}</option>)}
            </select>
          </label>}
        </div>

        {mode === 'credit' && customerId && <section className={`rounded-xl border p-4 ${eligibility?.eligible ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'}`}>
          {loadingContext ? <p className="text-sm text-secondary">Checking customer credits...</p> : <>
            <div className="grid gap-2 sm:grid-cols-3">
              <MiniStat label="Current Credits" value={formatCurrency(eligibility?.currentCredit || 0)} danger={Number(eligibility?.currentCredit || 0) > 0} />
              <MiniStat label="Opening Credit Left" value={formatCurrency(creditMax)} />
              <MiniStat label="Credit Limit" value={eligibility?.unlimitedCredit ? '∞ Unlimited' : formatCurrency(eligibility?.creditLimit || 0)} />
            </div>
            {eligibility?.unpaidOrderCount > 0 && <div className="mt-3 rounded-lg bg-white p-3 text-sm text-amber-800"><b>Pay Credits is locked.</b> All normal orders must be fully paid first. {eligibility.unpaidOrders?.[0] && <>First due: {eligibility.unpaidOrders[0].orderNumber} ({formatCurrency(eligibility.unpaidOrders[0].remainingAmount)}).</>}</div>}
            {eligibility?.unpaidOrderCount === 0 && creditMax <= 0 && <div className="mt-3 rounded-lg bg-white p-3 text-sm text-green-800">No opening credit is pending.</div>}
          </>}
        </section>}

        {mode === 'order' && selectedOrder && <section className="space-y-3 rounded-xl border border-border bg-cream-light p-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-wide text-secondary">Order</p><p className="font-bold">{selectedOrder.orderNumber}</p></div><span className={`rounded-full px-2 py-1 text-xs font-semibold ${orderMax > 0 ? 'bg-amber-50 text-amber-700' : 'bg-green-50 text-green-700'}`}>{pretty(selectedOrder.paymentStatus)}</span></div>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4"><MiniStat label="Order Total" value={formatCurrency(selectedOrder.totalAmount || 0)} /><MiniStat label="Paid" value={formatCurrency(selectedOrder.paidAmount || totalPaidFromHistory || 0)} /><MiniStat label="Remaining" value={formatCurrency(orderMax)} danger={orderMax > 0} /><MiniStat label="Payments" value={payments.length} /></div>
          <div><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-secondary">All Payments For This Order</p><div className="max-h-44 overflow-auto rounded-lg border border-border bg-white">
            {loadingContext ? <p className="p-4 text-sm text-secondary">Loading payment history...</p> : payments.length === 0 ? <p className="p-4 text-sm text-secondary">No payments recorded yet.</p> : payments.map((payment) => <div key={payment._id} className="flex items-center justify-between gap-3 border-b border-border px-3 py-2 last:border-0"><div><p className="text-sm font-semibold">{pretty(payment.paymentMethod)}</p><p className="text-xs text-secondary">{formatDateTime(payment.collectionDate)} {payment.upiReference || payment.transactionId ? `• ${payment.upiReference || payment.transactionId}` : ''}</p><p className="text-xs text-secondary">By {payment.createdBy?.name || payment.collectedBy?.name || 'Unknown'}</p></div><b className={payment.paymentType === 'refund' ? 'text-red-600' : 'text-green-700'}>{formatCurrency(Math.abs(Number(payment.amount || 0)))}</b></div>)}
          </div></div>
        </section>}

        <div className="grid gap-4 md:grid-cols-2">
          <label><span className="mb-1 block text-sm font-medium">Payment Amount *</span><input type="number" min="0.01" step="0.01" max={maxAmount || undefined} disabled={!canPay} value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} className="input-field disabled:bg-gray-50" /></label>
          <label><span className="mb-1 block text-sm font-medium">Payment Method *</span><select disabled={!canPay} value={form.paymentMethod} onChange={(event) => setForm((current) => ({ ...current, paymentMethod: event.target.value, reference: '' }))} className="input-field disabled:bg-gray-50"><option value="cash">Cash</option><option value="upi">UPI</option><option value="bank_transfer">Bank Transfer</option><option value="cheque">Cheque</option></select></label>
        </div>
        <PaymentMethodDetails method={form.paymentMethod} settings={paymentSettings} loading={settingsLoading} />
        <div className="grid gap-4 md:grid-cols-2">
          <label><span className="mb-1 block text-sm font-medium">{form.paymentMethod === 'upi' ? 'UPI Reference *' : 'Transaction / Cheque Reference'}</span><input disabled={!canPay} value={form.reference} onChange={(event) => setForm((current) => ({ ...current, reference: event.target.value }))} className="input-field disabled:bg-gray-50" /></label>
          <label><span className="mb-1 block text-sm font-medium">Notes</span><input disabled={!canPay} value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} className="input-field disabled:bg-gray-50" placeholder={mode === 'credit' ? 'Opening credit payment' : 'Optional note'} /></label>
        </div>
        {mode === 'order' && selectedOrder && !canPay && <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">This order has no payable balance.</div>}
        <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" onClick={onClose} className="btn-outline">Cancel</button><button disabled={!canPay || saving} className="btn-primary flex items-center gap-2">{mode === 'credit' ? <FiDollarSign /> : <FiCreditCard />} {saving ? 'Recording...' : mode === 'credit' ? 'Pay Credits' : 'Record Payment'}</button></div>
      </form>
    </AdminEntityModal>
  )
}

export const PaymentMethodDetails = ({ method, settings, loading }) => {
  if (method === 'cash') return <div className="rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm text-secondary">Cash payment: collect the amount and record the payment after receiving it.</div>
  if (loading) return <div className="rounded-xl border border-border bg-gray-50 px-4 py-3 text-sm text-secondary">Loading payment details...</div>
  if (method === 'upi') return <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4"><p className="mb-3 text-sm font-semibold text-blue-900">UPI Payment Details</p><div className="flex flex-col gap-4 sm:flex-row sm:items-center">{settings?.qrCode?.url ? <img src={settings.qrCode.url} alt="UPI QR" className="h-36 w-36 rounded-xl border border-border bg-white object-contain p-2" /> : <div className="flex h-36 w-36 items-center justify-center rounded-xl border border-dashed border-blue-200 bg-white p-3 text-center text-xs text-secondary">QR code is not configured in Admin Settings.</div>}<div className="min-w-0"><p className="text-xs uppercase tracking-wide text-secondary">UPI ID</p><p className="mt-1 break-all text-lg font-bold text-dark">{settings?.upiId || 'Not configured'}</p><p className="mt-2 text-xs text-secondary">Scan the QR or pay to the UPI ID, then enter the UPI reference below.</p></div></div></div>
  if (method === 'bank_transfer') {
    const missing = !settings?.accountHolderName || !settings?.bankName || !settings?.accountNumber || !settings?.ifscCode
    return <div className={`rounded-xl border p-4 ${missing ? 'border-red-200 bg-red-50' : 'border-green-100 bg-green-50/50'}`}><div className="mb-3 flex items-center justify-between gap-2"><p className="text-sm font-semibold">Bank Transfer Details</p>{missing && <span className="text-xs font-semibold text-red-700">Complete Admin Settings</span>}</div><div className="grid gap-2 text-sm sm:grid-cols-2"><Detail label="Account Holder" value={settings?.accountHolderName} /><Detail label="Bank Name" value={settings?.bankName} /><Detail label="Account Number" value={settings?.accountNumber} /><Detail label="IFSC Code" value={settings?.ifscCode} /><Detail label="Branch" value={settings?.branchName || '—'} /></div></div>
  }
  return <div className="rounded-xl border border-border bg-gray-50 p-4 text-sm"><p className="font-semibold">Cheque Details</p><p className="mt-1 text-secondary">Cheque payable to: <b className="text-dark">{settings?.accountHolderName || settings?.storeName || 'Not configured'}</b></p></div>
}
const Detail = ({ label, value }) => <div className="rounded-lg bg-white px-3 py-2"><p className="text-[10px] font-semibold uppercase tracking-wide text-secondary">{label}</p><p className="mt-0.5 break-all font-semibold text-dark">{value || 'Not configured'}</p></div>
const MiniStat = ({ label, value, danger = false }) => <div className="rounded-lg bg-white p-3"><p className="text-xs text-secondary">{label}</p><p className={`mt-1 font-bold ${danger ? 'text-red-600' : ''}`}>{value}</p></div>
export default PaymentFormModal
