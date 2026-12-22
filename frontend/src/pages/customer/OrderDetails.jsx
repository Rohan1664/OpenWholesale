import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FiArrowLeft, FiCheckCircle, FiDownload, FiEdit2, FiPackage, FiRotateCcw, FiShoppingBag, FiXCircle, FiPhone } from 'react-icons/fi'
import toast from 'react-hot-toast'
import orderService from '../../services/orderService'
import invoiceService from '../../services/invoiceService'
import pageContentService from '../../services/pageContentService'
import Loader from '../../components/common/Loader'
import Modal from '../../components/common/Modal'
import RefundPreferenceFields, { emptyRefundPreference, normalizeRefundPreference } from '../../components/common/RefundPreferenceFields'
import RefundOrderView from '../../components/common/RefundOrderView'
import SavedAddressSelector from '../../components/common/SavedAddressSelector'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDateTime } from '../../utils/formatDate'
import { downloadBlobResponse } from '../../utils/downloadFile'

const trackingSteps = ['placed', 'confirmed', 'packed', 'assigned', 'picked_up', 'out_for_delivery', 'delivered']
const pretty = (value = '') => value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())

const OrderDetails = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [returnOpen, setReturnOpen] = useState(false)
  const [returnStep, setReturnStep] = useState(1)
  const [returnAddressPickerOpen, setReturnAddressPickerOpen] = useState(false)
  const [returnItems, setReturnItems] = useState({})
  const [returnReason, setReturnReason] = useState('')
  const [receivingAddress, setReceivingAddress] = useState({})
  const [addressEditOpen, setAddressEditOpen] = useState(false)
  const [refundPreference, setRefundPreference] = useState(emptyRefundPreference())
  const [adminContact, setAdminContact] = useState({ name: 'OpenWholesale', phone: '' })

  const load = async (showLoader = false) => {
    if (showLoader) setLoading(true)
    try { const response = await orderService.getOrderById(id); setOrder(response.data) }
    catch (error) { toast.error(error?.response?.data?.message || 'Unable to load order') }
    finally { setLoading(false) }
  }
  useEffect(() => { load(true) }, [id])
  useEffect(() => {
    let active = true
    pageContentService.getPageContent('contact').then((response) => {
      if (!active) return
      const content = response?.data?.content || {}
      const primary = content.contactPersons?.[0]
      setAdminContact({ name: primary?.name || content.whatsappLabel || content.companyName || 'OpenWholesale', phone: primary?.phone || content.whatsappNumber || '' })
    }).catch(() => {})
    return () => { active = false }
  }, [])

  const merge = (response) => setOrder((current) => ({ ...current, ...(response?.data || response) }))

  const cancel = async () => {
    if (!window.confirm('Cancel this order? You can restore it with Uncancel while stock is available.')) return
    setBusy(true)
    try { merge(await orderService.cancelOrder(id, 'Customer cancelled')); toast.success('Order cancelled') }
    catch (error) { toast.error(error?.response?.data?.message || 'Unable to cancel order') }
    finally { setBusy(false) }
  }
  const uncancel = async () => {
    setBusy(true)
    try { merge(await orderService.uncancelOrder(id)); toast.success('Order restored') }
    catch (error) { toast.error(error?.response?.data?.message || 'Unable to restore order') }
    finally { setBusy(false) }
  }

  const refundableLines = useMemo(() => (order?.items || []).filter((item) => {
    const available = Number(item.quantity || 0) - Number(item.returnedQuantity || 0)
    return available > 0 && item.product?.isRefundable === true
  }), [order])

  const openReturn = () => {
    setReturnStep(1)
    setReturnItems({})
    setReturnReason('')
    setReceivingAddress({ ...(order?.shippingAddress || {}) })
    setRefundPreference(normalizeRefundPreference(order?.customer?.refundPreference))
    setReturnOpen(true)
  }

  const openAddressEdit = () => setAddressEditOpen(true)

  const selectDeliveryAddress = async (selectedAddress) => {
    setBusy(true)
    try {
      merge(await orderService.updateShippingAddress(id, selectedAddress))
      setAddressEditOpen(false)
      toast.success('Delivery address updated')
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to update delivery address') }
    finally { setBusy(false) }
  }
  const toggleReturn = (item, checked) => setReturnItems((current) => {
    const next = { ...current }
    if (!checked) delete next[item._id]
    else next[item._id] = Math.max(1, Number(item.quantity || 0) - Number(item.returnedQuantity || 0))
    return next
  })
  const updateReturnQty = (item, value) => {
    const max = Math.max(1, Number(item.quantity || 0) - Number(item.returnedQuantity || 0))
    setReturnItems((current) => ({ ...current, [item._id]: Math.max(1, Math.min(max, Number(value) || 1)) }))
  }
  const continueReturn = () => {
    if (!Object.keys(returnItems).length) return toast.error('Select at least one refundable product')
    setReturnStep(2)
  }

  const selectReturnAddress = (selectedAddress) => {
    setReceivingAddress({ ...selectedAddress })
    setReturnAddressPickerOpen(false)
  }

  const sendReturn = async () => {
    const items = Object.entries(returnItems).map(([item, quantity]) => ({ item, quantity }))
    if (!items.length) return toast.error('Select at least one refundable product')
    if (refundPreference.preferredMethod === 'upi' && !refundPreference.upiId.trim()) return toast.error('Enter UPI ID for refund')
    if (refundPreference.preferredMethod === 'bank_transfer' && (!refundPreference.accountHolderName.trim() || !refundPreference.accountNumber.trim() || !refundPreference.ifscCode.trim() || !refundPreference.bankName.trim() || !refundPreference.branchName.trim())) return toast.error('Complete and verify bank details for refund')
    const requiredAddress = ['fullName', 'phone', 'addressLine1', 'city', 'state', 'pincode']
    if (requiredAddress.some((key) => !String(receivingAddress?.[key] || '').trim())) return toast.error('Complete the receiving address')
    setBusy(true)
    try {
      const response = await orderService.requestReturn(id, returnReason, items, refundPreference, receivingAddress)
      setReturnOpen(false)
      toast.success(`Refund order ${response.data?.orderNumber || ''} created`)
      if (response.data?._id) navigate(`/orders/${response.data._id}`)
      else load()
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to send return') }
    finally { setBusy(false) }
  }

  const downloadInvoice = async () => {
    try { downloadBlobResponse(await invoiceService.getInvoicePdf(id, true), `${order.orderNumber}-invoice.pdf`) }
    catch (error) { toast.error(error?.response?.data?.message || 'Invoice download failed') }
  }
  const downloadQuotation = async () => {
    try { downloadBlobResponse(await orderService.downloadQuotation(id), `${order.orderNumber}-quotation.pdf`) }
    catch (error) { toast.error(error?.response?.data?.message || 'Quotation download failed') }
  }

  if (loading) return <Loader />
  if (!order) return <div className="container-custom py-16 text-center"><p className="mb-4 text-secondary">Order not found.</p><Link to="/orders" className="btn-primary">Back to Orders</Link></div>
  if (order.orderType === 'refund') {
    const parentId = order.parentOrder?._id || order.parentOrder
    return <div className="container-custom py-6 sm:py-8"><RefundOrderView order={order} customerMode adminContact={adminContact} onUpdated={setOrder} onBack={() => navigate(parentId ? `/orders/${parentId}` : '/orders')} onOpenOriginal={() => navigate(parentId ? `/orders/${parentId}` : '/orders')} /></div>
  }

  const current = order.orderStatus
  const currentIndex = trackingSteps.indexOf(current)
  const cancelledIndex = current === 'cancelled'
    ? Math.max(0, trackingSteps.indexOf([...(order.statusHistory || [])].reverse().find((entry) => trackingSteps.includes(entry.status))?.status || 'placed'))
    : -1
  const canCancel = ['placed', 'confirmed', 'packed', 'assigned'].includes(current) && Number(order.paidAmount || 0) <= 0
  const canEditAddress = ['placed', 'confirmed', 'packed', 'assigned'].includes(current)
  const linkedRefundOrders = order.refundOrders || []
  const hasActiveRefund = linkedRefundOrders.some((refundOrder) => !['refunded', 'cancelled'].includes(refundOrder.refundMeta?.status))
  const canRequestReturn = current === 'delivered' && refundableLines.length > 0 && !hasActiveRefund
  const displayOrderAddress = order.shippingAddress
  const deliveryContact = order.deliveryPartner?.name ? { name: order.deliveryPartner.name, phone: order.deliveryPartner.phone || '' } : adminContact

  return <div className="container-custom space-y-5 py-6 sm:py-8">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3"><button onClick={() => navigate('/orders')} className="rounded-lg border border-border p-2"><FiArrowLeft /></button><div><h1 className="text-2xl font-bold">{order.orderNumber}</h1><p className="text-xs text-secondary">Placed {formatDateTime(order.createdAt)}</p></div></div>
      <div className="flex flex-wrap gap-2">
        <button onClick={downloadQuotation} className="btn-outline inline-flex items-center gap-2"><FiDownload /> Quotation</button>
        {current === 'delivered' && <button onClick={downloadInvoice} className="btn-outline inline-flex items-center gap-2"><FiDownload /> Invoice</button>}
        {current === 'cancelled' && <button disabled={busy} onClick={uncancel} className="btn-outline inline-flex items-center gap-2"><FiRotateCcw /> Uncancel</button>}
      </div>
    </div>

    <section className="rounded-xl border border-border bg-white p-4 shadow-soft">
      <div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold">Order Tracking</h2><p className="text-xs text-secondary">Same tracking stages used by Admin and Delivery Partner.</p></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${current === 'cancelled' ? 'bg-red-50 text-red-700' : current === 'delivered' ? 'bg-green-50 text-green-700' : 'bg-blue-50 text-blue-700'}`}>{pretty(current)}</span></div>
      <div className="mt-5 overflow-x-auto pb-2"><div className="flex min-w-[760px] items-start">{trackingSteps.map((step, index) => {
        const complete = current !== 'cancelled' && currentIndex >= index
        const cancelledHere = current === 'cancelled' && cancelledIndex === index
        const history = [...(order.statusHistory || [])].reverse().find((entry) => entry.status === step)
        return <div key={step} className="relative flex flex-1 flex-col items-center px-1 text-center">{index < trackingSteps.length - 1 && <div className={`absolute left-1/2 top-4 h-0.5 w-full ${complete && currentIndex > index ? 'bg-green-500' : 'bg-gray-200'}`} />}<div className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 ${cancelledHere ? 'border-red-500 bg-red-50 text-red-600' : complete ? 'border-green-500 bg-green-500 text-white' : 'border-gray-300 bg-white text-gray-400'}`}>{cancelledHere ? <FiXCircle /> : complete ? <FiCheckCircle /> : index + 1}</div><p className="mt-2 text-xs font-semibold">{step === 'delivered' ? 'Product Delivered' : pretty(step)}</p>{history?.timestamp && <p className="mt-1 text-[10px] text-secondary">{formatDateTime(history.timestamp)}</p>}</div>
      })}</div></div>
      {current === 'cancelled' && <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"><b>Cancelled:</b> {order.cancellationReason || 'Order cancelled.'} Use Uncancel to restore the previous step if stock is still available.</div>}
    </section>


    <div className="grid gap-5 xl:grid-cols-[1.45fr_.75fr]">
      <section className="flex min-h-[50vh] max-h-[60vh] flex-col overflow-hidden rounded-xl border border-border bg-white shadow-soft">
        <div className="flex shrink-0 items-center justify-between border-b border-border p-4"><div><h2 className="flex items-center gap-2 font-semibold"><FiShoppingBag className="text-primary" /> Order Products</h2><p className="text-xs text-secondary">{order.items?.length || 0} product lines</p></div>{order.couponCode && <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">Coupon {order.couponCode} applied</span>}</div>
        <div className="min-h-0 flex-1 overflow-auto"><table className="min-w-full text-sm"><thead className="sticky top-0 bg-cream-light text-left text-xs uppercase text-secondary"><tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Qty</th><th className="px-4 py-3">Unit</th><th className="px-4 py-3">Returned</th><th className="px-4 py-3">Refundable</th><th className="px-4 py-3 text-right">Amount</th></tr></thead><tbody>{(order.items || []).map((item) => <tr key={item._id} className="border-t border-border"><td className="px-4 py-3"><div className="flex min-w-52 items-center gap-3"><img src={item.image || item.product?.thumbnail?.url || '/placeholder.png'} alt="" className="h-11 w-11 rounded-lg object-cover" /><div><b>{item.name}</b><p className="text-xs text-secondary">{item.sku || item.product?.sku || '—'}</p></div></div></td><td className="px-4 py-3">{formatCurrency(item.price)}</td><td className="px-4 py-3 font-semibold">{item.quantity}</td><td className="px-4 py-3 text-secondary">{item.unit || item.product?.unit || '—'}</td><td className="px-4 py-3">{item.returnedQuantity || 0}</td><td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${item.product?.isRefundable ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{item.product?.isRefundable ? 'Yes' : 'No'}</span></td><td className="px-4 py-3 text-right font-bold">{formatCurrency(item.totalPrice)}</td></tr>)}</tbody></table></div>
      </section>

      <div className="space-y-4">
        <section className="rounded-xl border border-border bg-white p-4 shadow-soft"><h3 className="mb-3 font-semibold">Order Summary</h3><div className="space-y-2 text-sm"><Row label="Subtotal" value={formatCurrency(order.subtotal)} />{Number(order.discount || 0) > 0 && <Row label={order.couponCode ? `Coupon ${order.couponCode}` : 'Discount'} value={`-${formatCurrency(order.discount)}`} />}<Row label="Delivery" value={order.deliveryCharge ? formatCurrency(order.deliveryCharge) : 'FREE'} /><div className="flex justify-between border-t border-border pt-2 text-lg font-bold"><span>Total</span><span>{formatCurrency(order.totalAmount)}</span></div></div></section>
        <section className="rounded-xl border border-border bg-white p-4 shadow-soft"><h3 className="mb-3 font-semibold">Payment</h3><div className="space-y-2 text-sm"><Row label="Paid" value={formatCurrency(order.paidAmount)} /><Row label="Remaining" value={formatCurrency(order.remainingAmount)} /><Row label="Status" value={pretty(order.paymentStatus)} /></div></section>
        <section className="rounded-xl border border-border bg-white p-4 shadow-soft">
          <div className="mb-3 flex items-center justify-between gap-3"><h3 className="font-semibold">Delivery Address</h3>{canEditAddress && <button type="button" onClick={openAddressEdit} className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold hover:bg-cream"><FiEdit2 /> Edit Address</button>}</div>
          <p className="font-semibold">{displayOrderAddress?.fullName || '—'}</p>
          <p className="mt-0.5 text-sm text-secondary">{displayOrderAddress?.phone || '—'}</p>
          <p className="mt-2 text-sm">{formatAddress(displayOrderAddress)}</p>
        </section>
        <section className="rounded-xl border border-border bg-white p-4 shadow-soft"><div className="mb-3 flex items-center gap-2"><FiPhone className="text-primary" /><h3 className="font-semibold">{order.deliveryPartner ? 'Assigned Partner' : 'Admin Contact'}</h3></div><p className="font-bold">{deliveryContact.name}</p><p className="mt-1 text-sm text-secondary">{deliveryContact.phone || 'Contact number not configured'}</p></section>
      </div>
    </div>

    {linkedRefundOrders.length > 0 && <section className="rounded-xl border border-purple-100 bg-purple-50/40 p-4 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold text-purple-900">Refund Orders</h3><p className="text-xs text-purple-700">Refund orders are linked here and do not appear in My Orders.</p></div><div className="flex flex-wrap gap-2">{linkedRefundOrders.map((refundOrder) => <button key={refundOrder._id} type="button" onClick={() => navigate(`/orders/${refundOrder._id}`)} className="rounded-lg border border-purple-200 bg-white px-3 py-2 text-sm font-semibold text-purple-800 hover:bg-purple-50">{refundOrder.orderNumber} · {pretty(refundOrder.refundMeta?.status || refundOrder.orderStatus)}</button>)}</div></div>
    </section>}

    {(canCancel || canRequestReturn) && <section className="rounded-xl border border-border bg-white p-4 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold">Order Actions</h3><p className="text-xs text-secondary">Cancel an eligible delivery or return refundable products after delivery.</p></div><div className="flex flex-wrap gap-2">{canCancel && <button disabled={busy} onClick={cancel} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"><FiXCircle className="mr-1 inline" /> Cancel Delivery Order</button>}{canRequestReturn && <button disabled={busy} onClick={openReturn} className="btn-primary inline-flex items-center gap-2"><FiPackage /> Return Product</button>}</div></div>
    </section>}

    <SavedAddressSelector
      isOpen={addressEditOpen}
      onClose={() => setAddressEditOpen(false)}
      onSelect={selectDeliveryAddress}
      currentAddress={order.shippingAddress}
      onAddAddress={() => navigate('/addresses', { state: { returnTo: `/orders/${id}` } })}
      title="Change Delivery Address"
      confirmText="Use This Address"
      busy={busy}
    />

    <SavedAddressSelector
      isOpen={returnAddressPickerOpen}
      onClose={() => setReturnAddressPickerOpen(false)}
      onSelect={selectReturnAddress}
      currentAddress={receivingAddress}
      onAddAddress={() => navigate('/addresses', { state: { returnTo: `/orders/${id}` } })}
      title="Select Return Address"
      confirmText="Use This Return Address"
      busy={busy}
    />

    <Modal isOpen={returnOpen} onClose={() => !busy && setReturnOpen(false)} title="Return Products" size="2xl">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-cream-light p-2">
          <div className={`rounded-lg px-3 py-2 ${returnStep === 1 ? 'bg-white shadow-sm' : ''}`}><p className="text-[10px] font-bold uppercase text-secondary">Step 1</p><p className="text-sm font-semibold">Return Products</p></div>
          <div className={`rounded-lg px-3 py-2 ${returnStep === 2 ? 'bg-white shadow-sm' : ''}`}><p className="text-[10px] font-bold uppercase text-secondary">Step 2</p><p className="text-sm font-semibold">Address & Refund</p></div>
        </div>

        {returnStep === 1 ? <>
          <p className="text-sm text-secondary">Select the products and quantities you want to return. Non-refundable products cannot be selected.</p>
          <div className="max-h-[38vh] overflow-auto rounded-xl border border-border">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="sticky top-0 z-10 bg-gray-50 text-xs uppercase text-secondary"><tr><th className="w-14 px-3 py-2">Return</th><th className="px-3 py-2">Product</th><th className="w-28 px-3 py-2 text-center">Ordered</th><th className="w-28 px-3 py-2 text-center">Available</th><th className="w-32 px-3 py-2 text-center">Return Qty</th></tr></thead>
              <tbody className="divide-y divide-border">{(order.items || []).map((item) => {
                const available = Math.max(0, Number(item.quantity || 0) - Number(item.returnedQuantity || 0))
                const refundable = item.product?.isRefundable === true && available > 0
                const checked = returnItems[item._id] != null
                return <tr key={item._id} className={!refundable ? 'bg-gray-50 opacity-60' : 'bg-white'}>
                  <td className="px-3 py-2 text-center"><input type="checkbox" disabled={!refundable} checked={checked} onChange={(event) => toggleReturn(item, event.target.checked)} /></td>
                  <td className="px-3 py-2"><div className="flex items-center gap-3"><img src={item.image || item.product?.thumbnail?.url || '/placeholder.png'} alt="" className="h-10 w-10 shrink-0 rounded-md object-cover" /><div className="min-w-0"><p className="max-w-[360px] truncate font-semibold">{item.name}</p><p className="text-[11px] text-secondary">{refundable ? 'Refundable' : 'Not refundable'}</p></div></div></td>
                  <td className="px-3 py-2 text-center">{Number(item.quantity || 0)}</td>
                  <td className="px-3 py-2 text-center font-semibold">{available}</td>
                  <td className="px-3 py-2 text-center">{checked ? <input type="number" min="1" max={available} value={returnItems[item._id]} onChange={(event) => updateReturnQty(item, event.target.value)} className="h-8 w-20 rounded-lg border border-border px-2 text-center text-sm" /> : <span className="text-secondary">—</span>}</td>
                </tr>
              })}</tbody>
            </table>
          </div>
          {refundableLines.length === 0 && <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">No refundable products remain in this order.</div>}
          <label className="block"><span className="mb-1 block text-sm font-medium">Return Reason</span><textarea rows="3" className="input-field" value={returnReason} onChange={(e) => setReturnReason(e.target.value)} placeholder="Reason for return" /></label>
          <div className="flex justify-end gap-2 border-t border-border pt-4"><button disabled={busy} onClick={() => setReturnOpen(false)} className="btn-outline">Cancel</button><button disabled={busy || !Object.keys(returnItems).length} onClick={continueReturn} className="btn-primary">Next: Address & Refund</button></div>
        </> : <>
          <div className="rounded-xl border border-border bg-cream-light/40 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h4 className="font-semibold">Receiving Address</h4><p className="text-xs text-secondary">The return partner will collect the selected products from this address.</p></div><div className="flex gap-2"><button type="button" onClick={() => setReturnAddressPickerOpen(true)} className="btn-outline text-xs">Change Address</button><button type="button" onClick={() => navigate('/addresses', { state: { returnTo: `/orders/${id}` } })} className="btn-outline text-xs">Add Address</button></div></div>
            <p className="font-semibold">{receivingAddress?.fullName || '—'}</p><p className="text-sm text-secondary">{receivingAddress?.phone || '—'}</p><p className="mt-2 text-sm">{formatAddress(receivingAddress)}</p>
          </div>
          <div className="rounded-xl border border-border bg-cream-light/40 p-4"><div className="mb-3"><h4 className="font-semibold">Refund Payment</h4><p className="text-xs text-secondary">Choose where the refund should be paid. These details are saved to your profile for future returns.</p></div><RefundPreferenceFields value={refundPreference} onChange={setRefundPreference} /></div>
          <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-4"><button disabled={busy} onClick={() => setReturnStep(1)} className="btn-outline">Back to Products</button><div className="flex gap-2"><button disabled={busy} onClick={() => setReturnOpen(false)} className="btn-outline">Cancel</button><button disabled={busy} onClick={sendReturn} className="btn-primary">{busy ? 'Placing...' : 'Place Return Order'}</button></div></div>
        </>}
      </div>
    </Modal>
  </div>
}

const formatAddress = (address = {}) => [address.addressLine1, address.addressLine2, address.landmark, address.city, address.state, address.pincode].filter(Boolean).join(', ') || '—'

const AddressFields = ({ value = {}, onChange }) => {
  const update = (key, next) => {
    const locationFields = ['addressLine1', 'addressLine2', 'landmark', 'city', 'state', 'pincode']
    onChange?.({ ...value, [key]: next, ...(locationFields.includes(key) ? { latitude: undefined, longitude: undefined } : {}) })
  }
  return <div className="grid gap-3 sm:grid-cols-2">
    <label className="block"><span className="mb-1 block text-xs font-medium">Contact Name *</span><input className="input-field" value={value.fullName || ''} onChange={(e) => update('fullName', e.target.value)} /></label>
    <label className="block"><span className="mb-1 block text-xs font-medium">Phone *</span><input className="input-field" value={value.phone || ''} onChange={(e) => update('phone', e.target.value)} /></label>
    <label className="block sm:col-span-2"><span className="mb-1 block text-xs font-medium">Address *</span><input className="input-field" value={value.addressLine1 || ''} onChange={(e) => update('addressLine1', e.target.value)} /></label>
    <label className="block sm:col-span-2"><span className="mb-1 block text-xs font-medium">Address Line 2</span><input className="input-field" value={value.addressLine2 || ''} onChange={(e) => update('addressLine2', e.target.value)} /></label>
    <label className="block"><span className="mb-1 block text-xs font-medium">City *</span><input className="input-field" value={value.city || ''} onChange={(e) => update('city', e.target.value)} /></label>
    <label className="block"><span className="mb-1 block text-xs font-medium">State *</span><input className="input-field" value={value.state || ''} onChange={(e) => update('state', e.target.value)} /></label>
    <label className="block"><span className="mb-1 block text-xs font-medium">Pincode *</span><input className="input-field" value={value.pincode || ''} onChange={(e) => update('pincode', e.target.value)} /></label>
    <label className="block"><span className="mb-1 block text-xs font-medium">Landmark</span><input className="input-field" value={value.landmark || ''} onChange={(e) => update('landmark', e.target.value)} /></label>
  </div>
}

const Row = ({ label, value }) => <div className="flex justify-between gap-3"><span className="text-secondary">{label}</span><b className="text-right">{value}</b></div>
export default OrderDetails
