import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FiAlertTriangle, FiArrowLeft, FiCheckCircle, FiCreditCard, FiEdit2, FiPackage, FiPhone, FiXCircle } from 'react-icons/fi'
import toast from 'react-hot-toast'
import Modal from './Modal'
import SavedAddressSelector from './SavedAddressSelector'
import RefundPreferenceFields, { normalizeRefundPreference } from './RefundPreferenceFields'
import orderService from '../../services/orderService'
import PaymentReceiptModal from '../admin/PaymentReceiptModal'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDateTime } from '../../utils/formatDate'

const refundSteps = ['return_requested', 'return_assigned', 'return_picked_up', 'refund_pending', 'refunded']
const pretty = (value = '') => String(value || '').replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
const formatAddress = (address = {}) => [address.addressLine1, address.addressLine2, address.landmark, address.city, address.state, address.pincode].filter(Boolean).join(', ') || '—'

const RefundOrderView = ({ order, customerMode = false, isPartner = false, partners = [], adminContact = { name: 'OpenWholesale', phone: '' }, onUpdated, onBack, onOpenOriginal }) => {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [addressPickerOpen, setAddressPickerOpen] = useState(false)
  const [paymentEditOpen, setPaymentEditOpen] = useState(false)
  const [payOpen, setPayOpen] = useState(false)
  const [preference, setPreference] = useState(normalizeRefundPreference({
    ...(order.refundMeta?.refundDetails || {}),
    preferredMethod: order.refundMeta?.refundMethod || order.customer?.refundPreference?.preferredMethod || 'cash',
  }))
  const [fromOrder, setFromOrder] = useState('0')
  const [payAmount, setPayAmount] = useState('0')
  const [reference, setReference] = useState('')
  const [note, setNote] = useState('')
  const [selectedPartner, setSelectedPartner] = useState('')
  const [receiptPayment, setReceiptPayment] = useState(null)
  const [expectedShipmentDate, setExpectedShipmentDate] = useState(order.expectedShipmentDate ? new Date(order.expectedShipmentDate).toISOString().slice(0, 10) : '')
  const [shipmentBusy, setShipmentBusy] = useState(false)

  useEffect(() => {
    setExpectedShipmentDate(order.expectedShipmentDate ? new Date(order.expectedShipmentDate).toISOString().slice(0, 10) : '')
  }, [order.expectedShipmentDate])

  const parent = order.parentOrder || {}
  const status = order.refundMeta?.status || 'return_requested'
  const refundAmount = Number(order.refundMeta?.refundAmount || order.totalAmount || 0)
  const legacySettled = status === 'refunded' && !order.refundMeta?.settlementStartedAt
  const allocationApplied = Boolean(order.refundMeta?.orderAdjustmentApplied || legacySettled)
  const settlementStatus = order.refundMeta?.settlementStatus === 'refunded' || status === 'refunded' ? 'refunded' : (order.refundMeta?.settlementStatus || 'pending')
  const storedAdjustment = Number(order.refundMeta?.orderAdjustmentAmount ?? order.refundMeta?.remainingAdjustmentAmount ?? 0)
  const refundPaid = Number(order.refundMeta?.refundPaidAmount || (legacySettled ? (order.refundMeta?.refundPaymentAmount || order.paidAmount || 0) : 0))
  const settlementStarted = Boolean(order.refundMeta?.settlementStartedAt || allocationApplied || refundPaid > 0 || settlementStatus === 'refunded')
  const cashRefundAmount = allocationApplied
    ? Number((legacySettled && !Number(order.refundMeta?.cashRefundAmount || 0)) ? (order.refundMeta?.refundPaymentAmount || Math.max(0, refundAmount - storedAdjustment)) : (order.refundMeta?.cashRefundAmount ?? Math.max(0, refundAmount - storedAdjustment)))
    : Math.max(0, refundAmount - Math.min(refundAmount, Number(parent.remainingAmount || 0)))
  const refundRemaining = allocationApplied
    ? (settlementStatus === 'refunded' ? 0 : Number(order.refundMeta?.refundRemainingAmount ?? Math.max(0, cashRefundAmount - refundPaid)))
    : cashRefundAmount
  const originalPendingLimit = allocationApplied
    ? Number(order.refundMeta?.orderPendingBeforeAdjustment || (Number(parent.remainingAmount || 0) + storedAdjustment))
    : Number(parent.remainingAmount || 0)
  const maxAdjustment = Math.min(refundAmount, Math.max(0, originalPendingLimit))
  const addressFields = ['fullName', 'phone', 'addressLine1', 'addressLine2', 'landmark', 'city', 'state', 'pincode', 'latitude', 'longitude']
  const normalizeAddressForCompare = (value = {}) => Object.fromEntries(addressFields.map((key) => [key, value?.[key] ?? '']))
  const addressChanged = Boolean(order.refundMeta?.addressUpdatedAt) || JSON.stringify(normalizeAddressForCompare(order.refundMeta?.originalReceivingAddress)) !== JSON.stringify(normalizeAddressForCompare(order.shippingAddress))
  const customerChanged = Boolean(order.refundMeta?.addressUpdatedByCustomer || order.refundMeta?.paymentDetailsUpdatedByCustomer)
  const cancelled = status === 'cancelled'
  const logisticsClosed = ['refunded', 'cancelled'].includes(status)
  const canAssign = !customerMode && !isPartner && !logisticsClosed
  const canProgress = !customerMode && !logisticsClosed
  const canEdit = !cancelled && status !== 'refunded' && settlementStatus !== 'refunded' && !settlementStarted
  const canPayRefund = !customerMode && !cancelled && settlementStatus !== 'refunded'
  const canCancel = !customerMode && !cancelled && status !== 'refunded' && settlementStatus !== 'refunded' && !settlementStarted

  const currentPreference = useMemo(() => normalizeRefundPreference({
    ...(order.refundMeta?.refundDetails || {}),
    preferredMethod: order.refundMeta?.refundMethod || 'cash',
  }), [order])

  const payments = order.refundMeta?.refundPayments || []
  const currentFromOrder = allocationApplied ? storedAdjustment : Number(fromOrder || 0)
  const currentCashRefund = allocationApplied ? cashRefundAmount : Math.max(0, refundAmount - currentFromOrder)
  const currentPayLimit = allocationApplied ? refundRemaining : currentCashRefund
  const currentPayAmount = Number(payAmount || 0)

  const customerId = order.customer?._id || order.customer

  const selectReceivingAddress = async (selectedAddress) => {
    setBusy(true)
    try {
      const response = await orderService.updateRefundDetails(order._id, { receivingAddress: selectedAddress })
      onUpdated?.(response.data)
      setAddressPickerOpen(false)
      toast.success('Receiving address updated')
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to update receiving address') }
    finally { setBusy(false) }
  }

  const openPaymentMethodEdit = () => {
    setPreference(currentPreference)
    setPaymentEditOpen(true)
  }

  const savePaymentMethod = async () => {
    if (preference.preferredMethod === 'upi' && !preference.upiId.trim()) return toast.error('Enter a valid UPI ID')
    if (preference.preferredMethod === 'bank_transfer' && (!preference.accountHolderName.trim() || !preference.accountNumber.trim() || !preference.ifscCode.trim() || !preference.bankName.trim() || !preference.branchName.trim())) return toast.error('Complete and verify bank details')
    setBusy(true)
    try {
      const response = await orderService.updateRefundDetails(order._id, { refundPreference: preference })
      onUpdated?.(response.data)
      setPaymentEditOpen(false)
      toast.success('Refund payment method updated')
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to update refund payment method') }
    finally { setBusy(false) }
  }

  const assignPartner = async () => {
    if (!selectedPartner) return toast.error('Select a partner')
    setBusy(true)
    try {
      const response = await orderService.assignReturnPartner(order._id, selectedPartner)
      onUpdated?.(response.data)
      setSelectedPartner('')
      toast.success('Return partner assigned')
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to assign return partner') }
    finally { setBusy(false) }
  }

  const saveExpectedShipmentDate = async () => {
    setShipmentBusy(true)
    try {
      const response = await orderService.updateExpectedShipmentDate(order._id, expectedShipmentDate || null)
      onUpdated?.(response.data)
      toast.success(expectedShipmentDate ? 'Expected shipment date updated' : 'Expected shipment date cleared')
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to update expected shipment date') }
    finally { setShipmentBusy(false) }
  }

  const progress = async (nextStatus) => {
    setBusy(true)
    try {
      const response = await orderService.updateReturnStatus(order._id, nextStatus)
      onUpdated?.(response.data)
      toast.success(`Refund order moved to ${pretty(nextStatus)}`)
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to update refund order') }
    finally { setBusy(false) }
  }

  const openPayment = () => {
    const defaultAdjustment = allocationApplied ? storedAdjustment : Math.min(refundAmount, Number(parent.remainingAmount || 0))
    const defaultPayable = allocationApplied ? refundRemaining : Math.max(0, refundAmount - defaultAdjustment)
    setFromOrder(String(defaultAdjustment))
    setPayAmount(String(defaultPayable))
    setReference('')
    setNote('')
    setPayOpen(true)
  }

  const changeFromOrder = (value) => {
    setFromOrder(value)
    const numeric = Number(value || 0)
    const nextCashRefund = Math.max(0, refundAmount - (Number.isFinite(numeric) ? numeric : 0))
    if (Number(payAmount || 0) > nextCashRefund) setPayAmount(String(nextCashRefund))
  }

  const payRefund = async (event) => {
    event.preventDefault()
    const adjustment = allocationApplied ? storedAdjustment : Number(fromOrder || 0)
    if (!Number.isFinite(adjustment) || adjustment < 0 || adjustment > maxAdjustment + 0.001) {
      return toast.error(`From Order must be between ${formatCurrency(0)} and ${formatCurrency(maxAdjustment)}`)
    }
    const maxPay = allocationApplied ? refundRemaining : Math.max(0, refundAmount - adjustment)
    const payment = Number(payAmount || 0)
    if (!Number.isFinite(payment) || payment < 0 || payment > maxPay + 0.001) {
      return toast.error(`Pay Refund must be between ${formatCurrency(0)} and ${formatCurrency(maxPay)}`)
    }
    if (allocationApplied && payment <= 0) return toast.error('Pay Refund must be greater than ₹0')
    if (!allocationApplied && adjustment <= 0 && payment <= 0) return toast.error('Enter an amount in From Order or Pay Refund')
    if (payment > 0 && currentPreference.preferredMethod === 'upi' && !currentPreference.upiId.trim()) return toast.error('Customer UPI ID is missing. Edit refund method before starting payment.')
    if (payment > 0 && currentPreference.preferredMethod === 'bank_transfer' && (!currentPreference.accountHolderName.trim() || !currentPreference.accountNumber.trim() || !currentPreference.ifscCode.trim() || !currentPreference.bankName.trim() || !currentPreference.branchName.trim())) return toast.error('Customer bank details are incomplete. Edit refund method before starting payment.')

    setBusy(true)
    try {
      const response = await orderService.payRefund(order._id, {
        ...(!allocationApplied ? { remainingAdjustmentAmount: adjustment } : {}),
        paymentAmount: payment,
        ...(currentPreference.preferredMethod === 'upi' && reference.trim() ? { upiReference: reference.trim() } : reference.trim() ? { transactionId: reference.trim() } : {}),
        note: note.trim() || (payment > 0 ? `Refund payment for ${order.orderNumber}` : `Order pending adjusted for ${order.orderNumber}`),
      })
      onUpdated?.(response.data)
      setPayOpen(false)
      const nextRemaining = Number(response.data?.refundMeta?.refundRemainingAmount || 0)
      toast.success(nextRemaining <= 0 ? 'Refund fully settled' : `Refund payment saved. ${formatCurrency(nextRemaining)} remaining`)
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to save refund payment') }
    finally { setBusy(false) }
  }

  const cancelRefund = async () => {
    const reason = window.prompt('Reason for cancelling this refund order?', 'Refund order cancelled')
    if (reason == null) return
    setBusy(true)
    try {
      const response = await orderService.cancelRefundOrder(order._id, reason)
      onUpdated?.(response.data)
      toast.success('Refund order cancelled')
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to cancel refund order') }
    finally { setBusy(false) }
  }

  const nextAction = status === 'return_assigned'
    ? ['return_picked_up', 'Product Picked Up']
    : status === 'return_picked_up'
      ? ['refund_pending', settlementStatus === 'refunded' ? 'Complete Return' : 'Mark Refund Pending']
      : null

  return <div className="space-y-5 pb-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} className="rounded-lg border border-border p-2 hover:bg-cream"><FiArrowLeft /></button>
        <div>
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold">{order.orderNumber}</h1><span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-bold text-purple-700">Refund Order</span></div>
          <p className="text-xs text-secondary">Created {formatDateTime(order.createdAt)} from {parent.orderNumber || 'original order'}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onOpenOriginal} className="btn-outline">View Original Order</button>
        {canEdit && <button type="button" onClick={() => setAddressPickerOpen(true)} className="btn-outline inline-flex items-center gap-2"><FiEdit2 /> Change Address</button>}
        {canEdit && <button type="button" onClick={openPaymentMethodEdit} className="btn-outline inline-flex items-center gap-2"><FiCreditCard /> Change Payment Method</button>}
        {canPayRefund && <button type="button" onClick={openPayment} className="btn-primary inline-flex items-center gap-2"><FiCreditCard /> Pay Refund</button>}
        {canCancel && <button type="button" disabled={busy} onClick={cancelRefund} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"><FiXCircle className="mr-1 inline" /> Cancel Refund Order</button>}
      </div>
    </div>

    {!customerMode && (addressChanged || customerChanged) && <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"><div className="flex items-start gap-2"><FiAlertTriangle className="mt-0.5 shrink-0" /><div>{addressChanged && <><p className="font-bold">Receiving address has been changed after this refund order was created.</p><p className="mt-1">Changed {order.refundMeta?.addressUpdatedAt ? formatDateTime(order.refundMeta.addressUpdatedAt) : ''}{order.refundMeta?.addressUpdatedBy?.name ? ` by ${order.refundMeta.addressUpdatedBy.name}` : ''}.</p></>}{order.refundMeta?.paymentDetailsUpdatedByCustomer && <p className="mt-1">Customer changed the refund payment method/details {order.refundMeta.paymentDetailsUpdatedAt ? formatDateTime(order.refundMeta.paymentDetailsUpdatedAt) : ''}.</p>}</div></div></div>}

    {settlementStarted && settlementStatus !== 'refunded' && <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800"><b>Refund settlement started.</b> Address, refund method and From Order are now locked. Additional refund payments can still be added until the remaining refund is zero.</div>}

    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat label="Refund Value" value={formatCurrency(refundAmount)} />
      <Stat label="From Order" value={allocationApplied ? formatCurrency(storedAdjustment) : 'Not applied'} />
      <Stat label="Refund Paid" value={formatCurrency(refundPaid)} success={refundPaid > 0} />
      <Stat label="Refund Remaining" value={allocationApplied ? formatCurrency(refundRemaining) : 'Not allocated'} danger={allocationApplied && refundRemaining > 0} success={settlementStatus === 'refunded'} />
    </div>

    <section className="rounded-xl border border-border bg-white p-4 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h3 className="font-semibold">Return & Refund Status</h3><p className="text-xs text-secondary">Return movement and refund settlement are tracked separately.</p></div>
        <div className="flex flex-wrap gap-2"><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">Return: {pretty(status)}</span><span className={`rounded-full px-3 py-1 text-xs font-bold ${settlementStatus === 'refunded' ? 'bg-green-50 text-green-700' : settlementStatus === 'partially_refunded' ? 'bg-amber-50 text-amber-700' : 'bg-gray-100 text-gray-700'}`}>Settlement: {pretty(settlementStatus)}</span></div>
      </div>
      <div className="mt-5 overflow-x-auto pb-2"><div className="flex min-w-[620px] items-start">{refundSteps.map((step, index) => {
        const currentStep = refundSteps.indexOf(status)
        const complete = status === 'refunded' || (currentStep >= index && currentStep >= 0)
        return <div key={step} className="relative flex flex-1 flex-col items-center px-1 text-center">{index < refundSteps.length - 1 && <div className={`absolute left-1/2 top-4 h-0.5 w-full ${complete && currentStep > index ? 'bg-green-500' : 'bg-gray-200'}`} />}<div className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 ${complete ? 'border-green-500 bg-green-500 text-white' : 'border-gray-300 bg-white text-gray-400'}`}>{complete ? <FiCheckCircle /> : index + 1}</div><p className="mt-2 text-xs font-semibold">{pretty(step)}</p></div>
      })}</div></div>
      {!customerMode && <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-border pt-4">
        {canAssign && <><label className="min-w-64 flex-1"><span className="mb-1 block text-xs font-semibold uppercase text-secondary">Return Partner</span><select className="input-field" value={selectedPartner} onChange={(event) => setSelectedPartner(event.target.value)}><option value="">{order.refundMeta?.deliveryPartner ? 'Change partner' : 'Select partner'}</option>{partners.map((partner) => <option key={partner._id} value={partner._id}>{partner.name} · {partner.phone}</option>)}</select></label><button type="button" disabled={busy || !selectedPartner} onClick={assignPartner} className="btn-outline">{order.refundMeta?.deliveryPartner ? 'Change Partner' : 'Assign Partner'}</button></>}
        {order.refundMeta?.deliveryPartner && <div className="rounded-lg border border-border bg-gray-50 px-3 py-2 text-sm"><span className="text-secondary">Return Partner: </span><b>{order.refundMeta.deliveryPartner.name || 'Assigned partner'}</b>{order.refundMeta.deliveryPartner.phone && <span className="text-secondary"> · {order.refundMeta.deliveryPartner.phone}</span>}</div>}
        {nextAction && canProgress && <button type="button" disabled={busy} onClick={() => progress(nextAction[0])} className="btn-outline">{nextAction[1]}</button>}
      </div>}
    </section>

    <div className="grid gap-4 xl:grid-cols-[1.35fr_.8fr]">
      <section className="rounded-xl border border-border bg-white p-4 shadow-soft">
        <div className="mb-3 flex items-center gap-2"><FiPackage className="text-primary" /><h3 className="font-semibold">Returned Products</h3></div>
        <div className="space-y-2">{(order.items || []).map((item) => <div key={item._id} className="flex items-center gap-3 rounded-lg border border-border p-3"><img src={item.image || item.product?.thumbnail?.url || '/placeholder.png'} alt="" className="h-12 w-12 rounded-lg object-cover" /><div className="min-w-0 flex-1"><p className="font-semibold">{item.name}</p><p className="text-xs text-secondary">Quantity {item.quantity} {item.unit || ''}</p></div><div className="text-right"><p className="font-bold">{formatCurrency(item.totalPrice || Number(item.price || 0) * Number(item.quantity || 0))}</p><p className="text-xs text-secondary">{formatCurrency(item.price)} each</p></div></div>)}</div>
        {order.refundMeta?.reason && <div className="mt-4 rounded-lg bg-cream-light p-3"><p className="text-xs font-semibold uppercase text-secondary">Customer Return Reason</p><p className="mt-1 text-sm">{order.refundMeta.reason}</p></div>}
      </section>

      <div className="space-y-4">
        <section className="rounded-xl border border-border bg-white p-4 shadow-soft"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Receiving Address</h3>{canEdit && <div className="flex flex-wrap gap-2"><button type="button" onClick={() => setAddressPickerOpen(true)} className="text-xs font-semibold text-primary">Change Address</button>{customerMode && <button type="button" onClick={() => navigate('/addresses', { state: { returnTo: window.location.pathname } })} className="text-xs font-semibold text-primary">Add Address</button>}</div>}</div><p className="font-semibold">{order.shippingAddress?.fullName || '—'}</p><p className="text-sm text-secondary">{order.shippingAddress?.phone || '—'}</p><p className="mt-2 text-sm">{formatAddress(order.shippingAddress)}</p>{!customerMode && order.refundMeta?.addressUpdatedByCustomer && <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800"><b>Original address:</b> {formatAddress(order.refundMeta.originalReceivingAddress)}</div>}</section>
        <section className="rounded-xl border border-border bg-white p-4 shadow-soft"><div className="mb-3 flex items-center gap-2"><FiPhone className="text-primary" /><h3 className="font-semibold">{order.refundMeta?.deliveryPartner ? 'Assigned Return Partner' : 'Admin Contact'}</h3></div><p className="font-bold">{order.refundMeta?.deliveryPartner?.name || adminContact.name || 'OpenWholesale'}</p><p className="mt-1 text-sm text-secondary">{order.refundMeta?.deliveryPartner?.phone || adminContact.phone || 'Contact number not configured'}</p>{!order.refundMeta?.deliveryPartner && !customerMode && <p className="mt-2 text-xs text-amber-700">No return partner assigned yet. Use Return Partner above to assign one.</p>}</section>
        <section className="rounded-xl border border-border bg-white p-4 shadow-soft"><h3 className="mb-3 font-semibold">Expected Shipment Date</h3>{!customerMode && !isPartner ? <><div className="flex gap-2"><input type="date" className="input-field min-w-0" value={expectedShipmentDate} onChange={(event) => setExpectedShipmentDate(event.target.value)} /><button type="button" disabled={shipmentBusy} onClick={saveExpectedShipmentDate} className="btn-outline shrink-0">{shipmentBusy ? 'Saving...' : 'Save'}</button></div>{order.expectedShipmentDate && <p className="mt-2 text-xs text-secondary">Current: {formatDateTime(order.expectedShipmentDate)}</p>}</> : <p className="text-sm font-semibold">{order.expectedShipmentDate ? formatDateTime(order.expectedShipmentDate) : 'Not set'}</p>}</section>
        <section className="rounded-xl border border-border bg-white p-4 shadow-soft"><div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">Refund Payment Method</h3>{canEdit && <button type="button" onClick={openPaymentMethodEdit} className="text-xs font-semibold text-primary">Change Payment Method</button>}</div><RefundSummary preference={currentPreference} />{!customerMode && order.refundMeta?.paymentDetailsUpdatedByCustomer && <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800">Customer changed these refund payment details after creating the refund order.</p>}</section>
        <section className="rounded-xl border border-border bg-white p-4 shadow-soft"><h3 className="mb-2 font-semibold">Original Order</h3><button type="button" onClick={onOpenOriginal} className="font-bold text-primary hover:underline">{parent.orderNumber || '—'}</button><div className="mt-2 space-y-1 text-sm"><Row label="Current Total" value={formatCurrency(parent.totalAmount || 0)} /><Row label="Paid" value={formatCurrency(parent.paidAmount || 0)} /><Row label="Current Pending" value={formatCurrency(parent.remainingAmount || 0)} />{allocationApplied && <Row label="Pending Before Adjustment" value={formatCurrency(order.refundMeta?.orderPendingBeforeAdjustment || 0)} />}</div></section>
      </div>
    </div>

    {payments.length > 0 && <section className="rounded-xl border border-border bg-white p-4 shadow-soft"><div className="mb-3"><h3 className="font-semibold">Refund Payment History</h3><p className="text-xs text-secondary">Click any refund payment to open its receipt.</p></div><div className="overflow-x-auto"><table className="min-w-full text-sm"><thead><tr className="border-b border-border text-left text-xs uppercase text-secondary"><th className="px-2 py-2">Date</th><th className="px-2 py-2">Receipt</th><th className="px-2 py-2">Method</th><th className="px-2 py-2">Reference</th><th className="px-2 py-2">Paid By</th><th className="px-2 py-2 text-right">Amount</th></tr></thead><tbody>{payments.map((payment) => <tr key={payment._id || payment.payment || `${payment.paidAt}-${payment.amount}`} onClick={() => payment.payment && setReceiptPayment({ _id: payment.payment })} className={`group border-b border-border/60 ${payment.payment ? 'cursor-pointer hover:bg-cream-light' : ''}`}><td className="px-2 py-2">{formatDateTime(payment.paidAt)}</td><td className="px-2 py-2 font-semibold text-primary underline-offset-2 group-hover:underline">{payment.receiptNumber || '—'}</td><td className="px-2 py-2">{pretty(payment.paymentMethod)}</td><td className="px-2 py-2">{payment.upiReference || payment.transactionId || '—'}</td><td className="px-2 py-2">{payment.paidBy?.name || '—'}</td><td className="px-2 py-2 text-right font-bold text-red-600">{formatCurrency(payment.amount || 0)}</td></tr>)}</tbody></table></div></section>}

    <SavedAddressSelector
      isOpen={addressPickerOpen}
      onClose={() => setAddressPickerOpen(false)}
      onSelect={selectReceivingAddress}
      currentAddress={order.shippingAddress}
      customerId={customerMode ? undefined : customerId}
      onAddAddress={customerMode ? () => navigate('/addresses', { state: { returnTo: window.location.pathname } }) : undefined}
      title="Change Receiving Address"
      confirmText="Use This Address"
      busy={busy}
    />

    <Modal isOpen={paymentEditOpen} onClose={() => !busy && setPaymentEditOpen(false)} title="Change Refund Payment Method" size="lg">
      <div className="space-y-4">
        <RefundPreferenceFields value={preference} onChange={setPreference} />
        <div className="flex justify-end gap-2 border-t border-border pt-4"><button disabled={busy} onClick={() => setPaymentEditOpen(false)} className="btn-outline">Cancel</button><button disabled={busy} onClick={savePaymentMethod} className="btn-primary">{busy ? 'Saving...' : 'Save Payment Method'}</button></div>
      </div>
    </Modal>

    <PaymentReceiptModal isOpen={Boolean(receiptPayment)} payment={receiptPayment} onClose={() => setReceiptPayment(null)} />

    <Modal isOpen={payOpen} onClose={() => !busy && setPayOpen(false)} title={`Pay Refund · ${order.orderNumber}`} size="lg">
      <form onSubmit={payRefund} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><MiniStat label="Refund Value" value={formatCurrency(refundAmount)} /><MiniStat label="From Order" value={formatCurrency(currentFromOrder)} /><MiniStat label="Paid Earlier" value={formatCurrency(refundPaid)} /><MiniStat label="Cash Balance" value={formatCurrency(currentPayLimit)} /></div>
        <label className="block"><span className="mb-1 block text-sm font-medium">From Order</span><input type="number" min="0" max={maxAdjustment} step="0.01" value={allocationApplied ? storedAdjustment : fromOrder} disabled={allocationApplied} onChange={(event) => changeFromOrder(event.target.value)} className="input-field disabled:cursor-not-allowed disabled:bg-gray-50" /><span className="mt-1 block text-xs text-secondary">Reduce original order pending. Allowed: {formatCurrency(0)} to {formatCurrency(maxAdjustment)}.{allocationApplied ? ' This amount was already applied and is locked.' : ''}</span></label>
        <label className="block"><span className="mb-1 block text-sm font-medium">Pay Refund</span><input type="number" min="0" max={currentPayLimit} step="0.01" value={payAmount} onChange={(event) => setPayAmount(event.target.value)} className="input-field" /><span className="mt-1 block text-xs text-secondary">You can pay the full balance or a smaller amount. More payments can be added later. Maximum now: {formatCurrency(currentPayLimit)}.</span></label>
        {currentPayAmount > 0 ? <div className="rounded-xl border border-border p-4"><div className="mb-3"><h4 className="font-semibold">Customer Refund Method</h4><p className="text-xs text-secondary">Using the payment method already saved on this refund order.</p></div><RefundSummary preference={currentPreference} /><label className="mt-3 block"><span className="mb-1 block text-sm font-medium">Transaction / UPI Reference</span><input className="input-field" value={reference} onChange={(event) => setReference(event.target.value)} /></label></div> : <div className="rounded-lg bg-gray-50 p-3 text-sm text-secondary">Payment method is shown only when Pay Refund is greater than ₹0.</div>}
        <label className="block"><span className="mb-1 block text-sm font-medium">Note</span><textarea rows="3" className="input-field" value={note} onChange={(event) => setNote(event.target.value)} /></label>
        <div className="rounded-lg bg-cream-light p-3 text-sm"><Row label="Refund Value" value={formatCurrency(refundAmount)} /><Row label="From Order" value={formatCurrency(currentFromOrder)} /><Row label="Cash Refund Total" value={formatCurrency(currentCashRefund)} /><Row label="Pay Now" value={formatCurrency(Math.max(0, currentPayAmount))} /><Row label="Will Remain" value={formatCurrency(Math.max(0, currentPayLimit - Math.max(0, currentPayAmount)))} /></div>
        <div className="flex justify-end gap-2"><button type="button" disabled={busy} onClick={() => setPayOpen(false)} className="btn-outline">Cancel</button><button disabled={busy} className="btn-primary">{busy ? 'Processing...' : allocationApplied ? 'Add Refund Payment' : 'Apply & Pay Refund'}</button></div>
      </form>
    </Modal>
  </div>
}

const RefundSummary = ({ preference }) => <div className="space-y-1 text-sm"><Row label="Method" value={pretty(preference.preferredMethod)} />{preference.preferredMethod === 'upi' && <Row label="UPI ID" value={preference.upiId || '—'} />}{preference.preferredMethod === 'bank_transfer' && <><Row label="Account Holder" value={preference.accountHolderName || '—'} /><Row label="Account" value={preference.accountNumber || '—'} /><Row label="IFSC" value={preference.ifscCode || '—'} /><Row label="Bank / Branch" value={[preference.bankName, preference.branchName].filter(Boolean).join(' · ') || '—'} /></>}</div>
const Stat = ({ label, value, danger, success }) => <div className="rounded-xl border border-border bg-white p-4 shadow-soft"><p className="text-xs font-semibold uppercase text-secondary">{label}</p><p className={`mt-2 text-lg font-bold ${danger ? 'text-red-600' : success ? 'text-green-700' : ''}`}>{value}</p></div>
const MiniStat = ({ label, value }) => <div className="rounded-lg bg-cream-light p-3"><p className="text-[10px] font-semibold uppercase text-secondary">{label}</p><p className="mt-1 font-bold">{value}</p></div>
const Row = ({ label, value }) => <div className="flex justify-between gap-3"><span className="text-secondary">{label}</span><b className="text-right">{value}</b></div>


export default RefundOrderView
