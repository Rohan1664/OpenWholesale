import { useCallback, useEffect, useMemo, useState } from 'react'
import { FiAlertTriangle, FiArrowLeft, FiCheckCircle, FiCreditCard, FiDownload, FiExternalLink, FiFileText, FiMap, FiPackage, FiPlus, FiRotateCcw, FiTrash2, FiTruck, FiUser, FiXCircle } from 'react-icons/fi'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import orderService from '../../services/orderService'
import paymentService from '../../services/paymentService'
import userService from '../../services/userService'
import invoiceService from '../../services/invoiceService'
import PaymentFormModal from '../../components/admin/PaymentFormModal'
import PaymentReceiptModal from '../../components/admin/PaymentReceiptModal'
import ProductPickerModal from '../../components/admin/ProductPickerModal'
import DocumentDropzone from '../../components/admin/DocumentDropzone'
import DataTable from '../../components/admin/DataTable'
import Loader from '../../components/common/Loader'
import Modal from '../../components/common/Modal'
import LocationPickerModal from '../../components/common/LocationPickerModal'
import RefundOrderView from '../../components/common/RefundOrderView'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDateTime } from '../../utils/formatDate'
import useStaffContext from '../../hooks/useStaffContext'

const trackingSteps = ['placed', 'confirmed', 'packed', 'assigned', 'picked_up', 'out_for_delivery', 'delivered']
const pretty = (value = '') => value.replaceAll('_', ' ').replace(/\b\w/g, (character) => character.toUpperCase())
const getOrderCreator = (order) => order?.createdBy || order?.statusHistory?.[0]?.updatedBy || null

const OrderDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, isPartner, basePath } = useStaffContext()
  const [searchParams, setSearchParams] = useSearchParams()
  const [order, setOrder] = useState(null)
  const [payments, setPayments] = useState([])
  const [partners, setPartners] = useState([])
  const [loading, setLoading] = useState(true)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [receiptPayment, setReceiptPayment] = useState(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [addingItems, setAddingItems] = useState(false)
  const [deliveryFiles, setDeliveryFiles] = useState([])
  const [uploadingDocs, setUploadingDocs] = useState(false)
  const [invoiceBusy, setInvoiceBusy] = useState(false)
  const [statusBusy, setStatusBusy] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [startReturnOpen, setStartReturnOpen] = useState(false)
  const [startReturnItems, setStartReturnItems] = useState({})
  const [startReturnReason, setStartReturnReason] = useState('')
  const [expectedShipmentDate, setExpectedShipmentDate] = useState('')
  const [shipmentBusy, setShipmentBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [orderResponse, paymentResponse, partnerResponse] = await Promise.all([
        orderService.getOrderById(id),
        paymentService.getAllPayments({ orderId: id, page: 1, pageSize: 20, sortBy: 'collectionDate', sortOrder: 'desc' }),
        isPartner ? Promise.resolve({ data: { users: [] } }) : userService.getAllUsers({ role: 'delivery', isActive: true, page: 1, pageSize: 100, sortBy: 'name', sortOrder: 'asc' }),
      ])
      setOrder(orderResponse.data)
      setExpectedShipmentDate(orderResponse.data?.expectedShipmentDate ? new Date(orderResponse.data.expectedShipmentDate).toISOString().slice(0, 10) : '')
      setPayments(paymentResponse?.data?.payments || [])
      setPartners(partnerResponse?.data?.users || [])
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to load order')
    } finally { setLoading(false) }
  }, [id, isPartner])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (searchParams.get('payment') === '1' && order) {
      setPaymentOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('payment')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams, order])

  const mergeOrderResponse = (data, overrides = {}) => {
    if (!data) return
    setOrder((current) => ({
      ...current,
      ...data,
      customer: data.customer && typeof data.customer === 'object' ? data.customer : current.customer,
      deliveryPartner: data.deliveryPartner && typeof data.deliveryPartner === 'object' ? data.deliveryPartner : (overrides.deliveryPartner || current.deliveryPartner),
      items: Array.isArray(data.items) ? data.items.map((item, index) => ({ ...current.items?.[index], ...item })) : current.items,
      ...overrides,
    }))
  }

  const updateStatus = async (status) => {
    setStatusBusy(true)
    try {
      const response = await orderService.updateOrderStatus(id, status)
      mergeOrderResponse(response.data)
      toast.success(`Order moved to ${pretty(status)}`)
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to update order') }
    finally { setStatusBusy(false) }
  }

  const cancelTracking = async () => {
    if (!window.confirm('Cancel this order at the current tracking stage?')) return
    setStatusBusy(true)
    try {
      const response = await orderService.cancelOrder(id, 'Cancelled from order tracking')
      mergeOrderResponse(response.data)
      toast.success('Order cancelled')
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to cancel order') }
    finally { setStatusBusy(false) }
  }

  const uncancelTracking = async () => {
    setStatusBusy(true)
    try {
      const response = await orderService.uncancelOrder(id)
      mergeOrderResponse(response.data)
      toast.success('Order restored from cancelled status')
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to restore order') }
    finally { setStatusBusy(false) }
  }

  const assignPartner = async (deliveryPartnerId) => {
    if (!deliveryPartnerId) return
    setStatusBusy(true)
    try {
      const response = await orderService.assignDeliveryPartner(id, deliveryPartnerId)
      const selected = partners.find((partner) => partner._id === deliveryPartnerId)
      mergeOrderResponse(response.data, { deliveryPartner: selected || response.data.deliveryPartner })
      toast.success('Delivery partner assigned')
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to assign delivery partner') }
    finally { setStatusBusy(false) }
  }

  const saveExpectedShipmentDate = async () => {
    setShipmentBusy(true)
    try {
      const response = await orderService.updateExpectedShipmentDate(id, expectedShipmentDate || null)
      mergeOrderResponse(response.data)
      toast.success(expectedShipmentDate ? 'Expected shipment date updated' : 'Expected shipment date cleared')
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to update expected shipment date') }
    finally { setShipmentBusy(false) }
  }

  const openStartReturn = () => {
    setStartReturnItems({})
    setStartReturnReason('')
    setStartReturnOpen(true)
  }

  const toggleStartReturnItem = (item, checked) => {
    setStartReturnItems((current) => {
      const next = { ...current }
      if (!checked) delete next[item._id]
      else next[item._id] = Math.max(1, Number(item.quantity || 0) - Number(item.returnedQuantity || 0))
      return next
    })
  }

  const updateStartReturnQty = (item, value) => {
    const available = Math.max(0, Number(item.quantity || 0) - Number(item.returnedQuantity || 0))
    const quantity = Math.max(1, Math.min(available, Math.floor(Number(value) || 1)))
    setStartReturnItems((current) => ({ ...current, [item._id]: quantity }))
  }

  const startReturn = async () => {
    const items = Object.entries(startReturnItems).map(([item, quantity]) => ({ item, quantity: Number(quantity) }))
    if (!items.length) return toast.error('Select at least one refundable product')
    setStatusBusy(true)
    try {
      const response = await orderService.requestReturn(
        id,
        startReturnReason.trim() || 'Return started by admin',
        items,
        { preferredMethod: 'cash' },
        order?.shippingAddress || null,
      )
      setStartReturnOpen(false)
      toast.success(`Refund order ${response.data?.orderNumber || ''} created`)
      if (response.data?._id) navigate(`${basePath}/orders/${response.data._id}`)
      else load()
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to start return') }
    finally { setStatusBusy(false) }
  }

  const addProducts = async (selectedItems) => {
    if (!selectedItems.length) return
    setAddingItems(true)
    try {
      await orderService.addOrderItems(id, selectedItems.map((item) => ({ product: item.product._id, quantity: item.quantity })))
      toast.success('Products added to order')
      load()
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to add products') }
    finally { setAddingItems(false) }
  }

  const uploadDocuments = async () => {
    if (!deliveryFiles.length) { toast.error('Select PDF or image document'); return }
    setUploadingDocs(true)
    try {
      await orderService.uploadDeliveryDocuments(id, deliveryFiles)
      toast.success('Delivery document uploaded')
      setDeliveryFiles([])
      load()
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to upload document') }
    finally { setUploadingDocs(false) }
  }

  const deleteDocument = async (documentId) => {
    try {
      await orderService.deleteDeliveryDocument(id, documentId)
      toast.success('Document removed')
      load()
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to delete document') }
  }

  const invoicePdf = async (download = false) => {
    setInvoiceBusy(true)
    try {
      const response = await invoiceService.getInvoicePdf(id, download)
      const url = URL.createObjectURL(response.data)
      if (download) {
        const link = document.createElement('a')
        link.href = url
        link.download = `${order.orderNumber}-invoice.pdf`
        document.body.appendChild(link)
        link.click()
        link.remove()
      } else {
        window.open(url, '_blank', 'noopener,noreferrer')
      }
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to open invoice PDF') }
    finally { setInvoiceBusy(false) }
  }

  if (loading && !order) return <Loader />
  if (!order) return <div className="rounded-xl border border-border bg-white p-8 text-center">Order not found.</div>
  if (order.orderType === 'refund') {
    const parentId = order.parentOrder?._id || order.parentOrder
    return <RefundOrderView order={order} isPartner={isPartner} basePath={basePath} partners={partners} onUpdated={setOrder} onBack={() => navigate(parentId ? `${basePath}/orders/${parentId}` : `${basePath}/orders`)} onOpenOriginal={() => navigate(parentId ? `${basePath}/orders/${parentId}` : `${basePath}/orders`)} />
  }

  const customer = order.customer || {}
  const orderCreator = getOrderCreator(order)
  const linkedRefundOrders = order.refundOrders || []
  const hasActiveRefund = linkedRefundOrders.some((refundOrder) => !['refunded', 'cancelled'].includes(refundOrder.refundMeta?.status))
  const partnerCanEditOrder = !isPartner || orderCreator?._id === user?._id || order.deliveryPartner?._id === user?._id
  const partnerCanCollectPayment = !isPartner || order.deliveryPartner?._id === user?._id
  const canPay = partnerCanCollectPayment && Number(order.remainingAmount || 0) > 0 && !['cancelled', 'refunded'].includes(order.orderStatus)
  const canAddProducts = partnerCanEditOrder && !['delivered', 'cancelled', 'returned', 'refunded'].includes(order.orderStatus)
  const canManageDelivery = !isPartner
  const canUploadDeliveryDocs = partnerCanEditOrder
  const activeReturnAddress = ['return_requested', 'return_assigned', 'return_picked_up', 'refund_pending', 'refunded'].includes(order.returnFlow?.status)
  const displayDeliveryAddress = activeReturnAddress && order.returnFlow?.receivingAddress?.addressLine1 ? order.returnFlow.receivingAddress : order.shippingAddress
  const shopLatitude = displayDeliveryAddress?.latitude ?? (activeReturnAddress ? undefined : customer.registeredLocation?.latitude)
  const shopLongitude = displayDeliveryAddress?.longitude ?? (activeReturnAddress ? undefined : customer.registeredLocation?.longitude)
  const hasShopLocation = shopLatitude != null && shopLongitude != null
  const itemRows = (order.items || []).map((item, index) => ({ ...item, __rowKey: `${item._id || item.product?._id || item.product}-${index}` }))
  const itemColumns = [
    { key: 'product', label: 'Product', render: (item) => <div className="flex min-w-56 items-center gap-3">{item.image ? <img src={item.image} alt="" className="h-11 w-11 rounded-lg object-cover" /> : <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-cream">📦</div>}<div><p className="font-semibold">{item.name}</p><p className="text-xs text-secondary">SKU: {item.sku || item.product?.sku || '—'}</p></div></div> },
    { key: 'inventory', label: 'Current Inventory', render: (item) => item.product?.stock != null ? `${item.product.stock} ${item.product.unit || item.unit || ''}` : '—' },
    { key: 'price', label: 'Price', render: (item) => formatCurrency(item.price) },
    { key: 'quantity', label: 'Qty', render: (item) => <b>{item.quantity}</b> },
    { key: 'unit', label: 'Unit', render: (item) => item.unit || '—' },
    { key: 'totalPrice', label: 'Amount', render: (item) => <b>{formatCurrency(item.totalPrice)}</b> },
  ]

  const paymentColumns = [
    { key: 'collectionDate', label: 'Date', render: (payment) => formatDateTime(payment.collectionDate) },
    { key: 'receiptNumber', label: 'Receipt', render: (payment) => <b className="text-primary">{payment.receiptNumber || '—'}</b> },
    { key: 'paymentMethod', label: 'Method', render: (payment) => pretty(payment.paymentMethod) },
    { key: 'reference', label: 'Reference', render: (payment) => payment.upiReference || payment.transactionId || '—' },
    { key: 'createdBy', label: 'Payment Made By', render: (payment) => payment.createdBy?.name || payment.collectedBy?.name || '—' },
    { key: 'amount', label: 'Amount', render: (payment) => { const isDebit = payment.paymentType === 'refund' || payment.ledgerSide === 'debit' || Number(payment.amount || 0) < 0; return <b className={isDebit ? 'text-red-600' : 'text-green-700'}>{isDebit ? 'Debit ' : ''}{formatCurrency(Math.abs(Number(payment.amount || 0)))}</b> } },
  ]

  const selectedPartnerId = order.deliveryPartner?._id || order.deliveryPartner || ''
  const documents = order.deliveryDocuments || []
  const docsExisting = documents.map((document) => ({ ...document, originalName: document.name }))
  const refundableReturnLines = (order.items || []).filter((item) => Math.max(0, Number(item.quantity || 0) - Number(item.returnedQuantity || 0)) > 0 && item.product?.isRefundable === true)

  return (
    <div className="space-y-4 pb-6">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(`${basePath}/orders`)} className="rounded-lg border border-border p-2 hover:bg-cream"><FiArrowLeft /></button>
          <div><h2 className="text-xl font-bold sm:text-2xl">{order.orderNumber}</h2><p className="text-xs text-secondary">Created {formatDateTime(order.createdAt)} • By <b>{orderCreator?.name || 'Legacy / Unknown'}</b>{orderCreator?.role ? ` (${pretty(orderCreator.role === 'delivery' ? 'partner' : orderCreator.role)})` : ''}</p></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => navigate(`${basePath}/customers/${customer._id}`)} className="btn-outline flex items-center gap-2"><FiUser /> Customer</button>
          {canAddProducts && <button disabled={addingItems} onClick={() => setPickerOpen(true)} className="btn-outline flex items-center gap-2"><FiPlus /> Add Products</button>}
          {canPay && <button onClick={() => setPaymentOpen(true)} className="btn-primary flex items-center gap-2"><FiCreditCard /> Add Payment</button>}
        </div>
      </div>

      <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Order Total" value={formatCurrency(order.totalAmount || 0)} />
        <Stat label="Paid" value={formatCurrency(order.paidAmount || 0)} success />
        <Stat label="Remaining" value={formatCurrency(order.remainingAmount || 0)} danger={Number(order.remainingAmount || 0) > 0} />
        <Stat label="Products" value={order.items?.length || 0} />
      </div>

      <OrderTrackingPanel
        order={order}
        busy={statusBusy}
        canManage={!isPartner}
        canProgress={partnerCanEditOrder}
        onProgress={updateStatus}
        onCancel={cancelTracking}
        onUncancel={uncancelTracking}
        onStartReturn={openStartReturn}
        hasActiveRefund={hasActiveRefund}
      />

      {order.addressChangeMeta?.changed && <section className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 shadow-soft">
        <div className="flex items-start gap-2"><FiAlertTriangle className="mt-0.5 shrink-0" /><div><p className="font-bold">Delivery address has been changed after this order was created.</p><p className="mt-1">Changed {order.addressChangeMeta?.updatedAt ? formatDateTime(order.addressChangeMeta.updatedAt) : ''}{order.addressChangeMeta?.updatedBy?.name ? ` by ${order.addressChangeMeta.updatedBy.name}` : ''}.</p>{order.addressChangeMeta?.originalAddress?.addressLine1 && <p className="mt-2 text-xs"><b>Original address:</b> {[order.addressChangeMeta.originalAddress.addressLine1, order.addressChangeMeta.originalAddress.addressLine2, order.addressChangeMeta.originalAddress.landmark, order.addressChangeMeta.originalAddress.city, order.addressChangeMeta.originalAddress.state, order.addressChangeMeta.originalAddress.pincode].filter(Boolean).join(', ')}</p>}</div></div>
      </section>}

      {linkedRefundOrders.length > 0 && <section className="rounded-xl border border-purple-100 bg-purple-50/40 p-4 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold text-purple-900">Refund Orders</h3><p className="text-xs text-purple-700">Refund orders are hidden from the normal order list and opened from this original order.</p></div><div className="flex flex-wrap gap-2">{linkedRefundOrders.map((refundOrder) => <button key={refundOrder._id} type="button" onClick={() => navigate(`${basePath}/orders/${refundOrder._id}`)} className="rounded-lg border border-purple-200 bg-white px-3 py-2 text-sm font-semibold text-purple-800 hover:bg-purple-50">{refundOrder.orderNumber} · {pretty(refundOrder.refundMeta?.status || refundOrder.orderStatus)}</button>)}</div></div>
      </section>}

      <div className="grid shrink-0 gap-4 xl:grid-cols-2">
        <section className="rounded-xl border border-border bg-white p-4 shadow-soft">
          <h3 className="mb-3 font-semibold">Customer</h3>
          <div className="flex items-center gap-3 rounded-lg text-left">
            {customer.shopImage?.url ? <img src={customer.shopImage.url} alt="" className="h-14 w-14 rounded-xl object-cover" /> : <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-cream">🏪</div>}
            <div className="min-w-0 flex-1"><button type="button" onClick={() => navigate(`${basePath}/customers/${customer._id}`)} className="font-bold text-left hover:text-primary hover:underline">{customer.shopName || customer.name}</button><p className="text-sm text-secondary">{customer.ownerName || customer.name}</p><p className="text-xs text-secondary">{customer.phone}</p><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs"><span><span className="text-secondary">Credits: </span><b className={Number(customer.outstandingBalance || 0) > 0 ? 'text-red-600' : ''}>{formatCurrency(customer.outstandingBalance || 0)}</b></span><span><span className="text-secondary">Credit Limit: </span><b>{Number(customer.creditLimit || 0) <= 0 ? '∞ Unlimited' : formatCurrency(customer.creditLimit)}</b></span></div></div>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-white p-4 shadow-soft">
          <div className="mb-3 flex items-center gap-2"><FiTruck className="text-primary" /><h3 className="font-semibold">Delivery Assignment</h3></div>
          <label><span className="mb-1 block text-xs font-semibold uppercase text-secondary">Assigned Partner</span>
            {canManageDelivery ? <select disabled={statusBusy} value={selectedPartnerId} onChange={(event) => assignPartner(event.target.value)} className="input-field disabled:cursor-not-allowed disabled:bg-gray-50">
              <option value="">Not assigned</option>
              {partners.map((partner) => <option key={partner._id} value={partner._id}>{partner.name} · {partner.phone}</option>)}
            </select> : <div className="rounded-lg border border-border bg-gray-50 px-3 py-2 text-sm">{order.deliveryPartner?.name || 'Not assigned'}</div>}
          </label>
          {order.assignedAt && <p className="mt-2 text-xs text-secondary">Assigned {formatDateTime(order.assignedAt)}</p>}
          {canManageDelivery && <div className="mt-4 border-t border-border pt-3"><span className="mb-1 block text-xs font-semibold uppercase text-secondary">Expected Shipment Date</span><div className="flex gap-2"><input type="date" className="input-field min-w-0" value={expectedShipmentDate} onChange={(event) => setExpectedShipmentDate(event.target.value)} /><button type="button" disabled={shipmentBusy} onClick={saveExpectedShipmentDate} className="btn-outline shrink-0">{shipmentBusy ? 'Saving...' : 'Save'}</button></div>{order.expectedShipmentDate && <p className="mt-1 text-xs text-secondary">Current: {formatDateTime(order.expectedShipmentDate)}</p>}</div>}
          {canManageDelivery && order.deliveryPartner?._id && <button onClick={() => navigate(`/admin/delivery-partners/${order.deliveryPartner._id}`)} className="mt-2 text-sm font-semibold text-primary hover:underline">View partner details</button>}
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.45fr_.75fr]">
        <section className="flex min-h-[50vh] max-h-[60vh] flex-col overflow-hidden">
          <div className="mb-2 flex shrink-0 items-center justify-between">
            <div><h3 className="font-semibold">Order Products</h3><p className="text-xs text-secondary">Products selected for this order</p></div>
            {canAddProducts && <button onClick={() => setPickerOpen(true)} className="btn-outline flex items-center gap-2"><FiPlus /> Add More</button>}
          </div>
          <DataTable columns={itemColumns} rows={itemRows} rowKey="__rowKey" pagination={{ page: 1, pages: 1, total: itemRows.length, pageSize: Math.max(10, itemRows.length || 10) }} />
        </section>

        <div className="space-y-4 pr-1">
          <section className="rounded-xl border border-border bg-white p-4 shadow-soft">
            <h3 className="mb-3 font-semibold">Order Summary</h3>
            <div className="space-y-2 text-sm"><Row label="Subtotal" value={formatCurrency(order.subtotal || 0)} /><Row label={order.couponCode ? `Coupon ${order.couponCode}` : "Discount"} value={order.discount ? `-${formatCurrency(order.discount)}` : formatCurrency(0)} /><div className="rounded-lg bg-green-50 px-3 py-2 text-xs font-medium text-green-700">All taxes included in product prices</div><Row label="Delivery" value={formatCurrency(order.deliveryCharge || 0)} /><div className="flex justify-between border-t border-border pt-2 text-base font-bold"><span>Total</span><span>{formatCurrency(order.totalAmount || 0)}</span></div></div>
          </section>

          <section className="rounded-xl border border-border bg-white p-4 shadow-soft">
            <div className="mb-3 flex items-center justify-between gap-2"><div className="flex items-center gap-2"><FiFileText className="text-primary" /><h3 className="font-semibold">Invoice PDF</h3></div><span className="text-xs text-secondary">{order.invoiceGenerated ? 'Generated' : 'Available'}</span></div>
            <div className="grid grid-cols-2 gap-2">
              <button disabled={invoiceBusy} onClick={() => invoicePdf(false)} className="btn-outline flex items-center justify-center gap-2"><FiFileText /> Preview</button>
              <button disabled={invoiceBusy} onClick={() => invoicePdf(true)} className="btn-primary flex items-center justify-center gap-2"><FiDownload /> Download</button>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-white p-4 shadow-soft">
            <h3 className="mb-3 font-semibold">Delivery Documents</h3>
            {canUploadDeliveryDocs && <DocumentDropzone label="" files={deliveryFiles} onFilesChange={setDeliveryFiles} multiple maxFiles={8} existing={docsExisting} hint="Drop delivery PDF or image documents" />}
            {canUploadDeliveryDocs && deliveryFiles.length > 0 && <button disabled={uploadingDocs} onClick={uploadDocuments} className="btn-primary mt-3 w-full">{uploadingDocs ? 'Uploading...' : `Upload ${deliveryFiles.length} Document${deliveryFiles.length === 1 ? '' : 's'}`}</button>}
            {documents.length > 0 && <div className="mt-3 space-y-2">{documents.map((document) => <div key={document._id} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"><a href={document.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-sm font-semibold text-primary hover:underline">{document.name || 'Delivery document'}</a>{!isPartner && <button onClick={() => deleteDocument(document._id)} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><FiTrash2 /></button>}</div>)}</div>}
          </section>

          <section className="rounded-xl border border-border bg-white p-4 shadow-soft">
            <h3 className="mb-3 font-semibold">{activeReturnAddress ? 'Receiving Address' : 'Delivery Address'}</h3>
            <p className="text-sm font-semibold">{displayDeliveryAddress?.fullName || customer.name || '—'}</p>
            <p className="mt-1 text-sm">{[displayDeliveryAddress?.addressLine1, displayDeliveryAddress?.addressLine2, displayDeliveryAddress?.landmark, displayDeliveryAddress?.city, displayDeliveryAddress?.state, displayDeliveryAddress?.pincode].filter(Boolean).join(', ') || '—'}</p>
            <p className="mt-2 text-xs text-secondary">{displayDeliveryAddress?.phone || customer.phone}</p>
            {hasShopLocation && <div className="mt-3 grid grid-cols-2 gap-2"><button type="button" onClick={() => setMapOpen(true)} className="btn-outline flex items-center justify-center gap-2 text-xs"><FiMap /> Open Map</button><button type="button" onClick={() => window.open(`https://www.google.com/maps?q=${shopLatitude},${shopLongitude}`, '_blank', 'noopener,noreferrer')} className="btn-outline flex items-center justify-center gap-2 text-xs"><FiExternalLink /> Google Maps</button></div>}
          </section>
        </div>
      </div>

      <section className="flex min-h-[320px] max-h-[45vh] flex-col overflow-hidden">
        <div className="mb-2 flex items-center justify-between"><div><h3 className="font-semibold">Payment History</h3><p className="text-xs text-secondary">Click a payment to open its receipt.</p></div></div>
        <DataTable columns={paymentColumns} rows={payments} pagination={{ page: 1, pages: 1, total: payments.length, pageSize: Math.max(10, payments.length || 10) }} onRowClick={(payment) => setReceiptPayment(payment)} />
      </section>

      <Modal isOpen={startReturnOpen} onClose={() => !statusBusy && setStartReturnOpen(false)} title="Start Return" size="2xl">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-cream-light p-2"><div className="rounded-lg bg-white px-3 py-2 shadow-sm"><p className="text-[10px] font-bold uppercase text-secondary">Step 1</p><p className="text-sm font-semibold">Return Products</p></div><div className="rounded-lg px-3 py-2"><p className="text-[10px] font-bold uppercase text-secondary">Step 2 · Auto</p><p className="text-sm font-semibold">Address & Refund</p><p className="text-[10px] text-secondary">Bypassed: order address + Cash</p></div></div>
          <div><h4 className="font-semibold">Select Refund Products</h4><p className="text-xs text-secondary">Choose exactly which products and quantities will be included. Admin Step 2 is applied automatically when the refund order is created.</p></div>
          <div className="max-h-[36vh] overflow-auto rounded-xl border border-border">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="sticky top-0 z-10 bg-gray-50 text-xs uppercase text-secondary"><tr><th className="w-14 px-3 py-2">Return</th><th className="px-3 py-2">Product</th><th className="w-28 px-3 py-2 text-center">Ordered</th><th className="w-28 px-3 py-2 text-center">Available</th><th className="w-32 px-3 py-2 text-center">Return Qty</th></tr></thead>
              <tbody className="divide-y divide-border">{(order.items || []).map((item) => {
                const available = Math.max(0, Number(item.quantity || 0) - Number(item.returnedQuantity || 0))
                const refundable = item.product?.isRefundable === true && available > 0
                const checked = startReturnItems[item._id] != null
                return <tr key={item._id} className={!refundable ? 'bg-gray-50 opacity-60' : 'bg-white'}>
                  <td className="px-3 py-2 text-center"><input type="checkbox" disabled={!refundable} checked={checked} onChange={(event) => toggleStartReturnItem(item, event.target.checked)} /></td>
                  <td className="px-3 py-2"><div className="flex items-center gap-3"><img src={item.image || item.product?.thumbnail?.url || '/placeholder.png'} alt="" className="h-10 w-10 shrink-0 rounded-md object-cover" /><div className="min-w-0"><p className="max-w-[360px] truncate font-semibold">{item.name}</p><p className="text-[11px] text-secondary">{refundable ? 'Refundable' : 'Not refundable'}</p></div></div></td>
                  <td className="px-3 py-2 text-center">{Number(item.quantity || 0)}</td>
                  <td className="px-3 py-2 text-center font-semibold">{available}</td>
                  <td className="px-3 py-2 text-center">{checked ? <input type="number" min="1" max={available} value={startReturnItems[item._id]} onChange={(event) => updateStartReturnQty(item, event.target.value)} className="h-8 w-20 rounded-lg border border-border px-2 text-center text-sm" /> : <span className="text-secondary">—</span>}</td>
                </tr>
              })}</tbody>
            </table>
          </div>
          {refundableReturnLines.length === 0 && <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">No refundable products remain in this order.</div>}
          <label className="block"><span className="mb-1 block text-sm font-medium">Return Reason</span><textarea rows="3" className="input-field" value={startReturnReason} onChange={(event) => setStartReturnReason(event.target.value)} placeholder="Reason for return" /></label>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-border bg-cream-light/40 p-4"><h4 className="font-semibold">Receiving Address</h4><p className="mt-1 text-xs text-secondary">Using the same address from this order.</p><p className="mt-3 text-sm font-semibold">{order.shippingAddress?.fullName || customer.name || '—'} · {order.shippingAddress?.phone || customer.phone || '—'}</p><p className="mt-1 text-sm">{[order.shippingAddress?.addressLine1, order.shippingAddress?.addressLine2, order.shippingAddress?.landmark, order.shippingAddress?.city, order.shippingAddress?.state, order.shippingAddress?.pincode].filter(Boolean).join(', ') || '—'}</p></div>
            <div className="rounded-xl border border-border bg-cream-light/40 p-4"><h4 className="font-semibold">Refund Method</h4><p className="mt-1 text-xs text-secondary">Default refund option for an admin-started return.</p><div className="mt-3 rounded-lg border border-border bg-white px-3 py-2 text-sm font-semibold">Cash</div></div>
          </div>
          <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" disabled={statusBusy} onClick={() => setStartReturnOpen(false)} className="btn-outline">Cancel</button><button type="button" disabled={statusBusy || !Object.keys(startReturnItems).length} onClick={startReturn} className="btn-primary">{statusBusy ? 'Creating...' : 'Create Refund Order'}</button></div>
        </div>
      </Modal>

      <PaymentFormModal isOpen={paymentOpen} onClose={() => setPaymentOpen(false)} customerId={customer._id} orderId={order._id} onSaved={(payment) => { load(); if (payment) setReceiptPayment(payment) }} />
      <PaymentReceiptModal isOpen={Boolean(receiptPayment)} payment={receiptPayment} onClose={() => setReceiptPayment(null)} />
      <LocationPickerModal isOpen={mapOpen} onClose={() => setMapOpen(false)} latitude={shopLatitude} longitude={shopLongitude} readOnly title="Shop Location" />
      <ProductPickerModal isOpen={pickerOpen} onClose={() => setPickerOpen(false)} customer={customer} initialItems={[]} onConfirm={addProducts} title="Add Products To Order" />
    </div>
  )
}

const OrderTrackingPanel = ({ order, busy, canManage, canProgress, onProgress, onCancel, onUncancel, onStartReturn, hasActiveRefund }) => {
  const current = order.orderStatus
  const cancelledIndex = current === 'cancelled'
    ? Math.max(0, trackingSteps.indexOf([...order.statusHistory].reverse().find((entry) => trackingSteps.includes(entry.status))?.status || 'placed'))
    : -1
  const currentIndex = trackingSteps.indexOf(current)
  const deliveredRevertOpen = current === 'delivered' && order.deliveryRevertUntil && Date.now() <= new Date(order.deliveryRevertUntil).getTime()

  const action = {
    placed: { label: 'Confirm Order', next: 'confirmed' },
    confirmed: { label: 'Mark Packed', next: 'packed' },
    packed: { label: 'Move to Assigned', next: 'assigned' },
    assigned: { label: 'Mark Picked Up', next: 'picked_up' },
    picked_up: { label: 'Out for Delivery', next: 'out_for_delivery' },
    out_for_delivery: { label: 'Mark Delivered', next: 'delivered' },
  }[current]

  return <section className="shrink-0 rounded-xl border border-border bg-white p-4 shadow-soft">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h3 className="font-semibold">Order Tracking</h3><p className="text-xs text-secondary">Every step updates the API immediately; the page is not reloaded.</p></div>
      <span className={`rounded-full px-3 py-1 text-xs font-bold ${current === 'cancelled' ? 'bg-red-50 text-red-700' : current === 'delivered' ? 'bg-green-50 text-green-700' : current === 'refunded' ? 'bg-purple-50 text-purple-700' : 'bg-blue-50 text-blue-700'}`}>{pretty(current)}</span>
    </div>

    <div className="mt-5 overflow-x-auto pb-2">
      <div className="flex min-w-[760px] items-start">
        {trackingSteps.map((step, index) => {
          const complete = current !== 'cancelled' && currentIndex >= index
          const cancelledHere = current === 'cancelled' && cancelledIndex === index
          const history = [...(order.statusHistory || [])].reverse().find((entry) => entry.status === step)
          return <div key={step} className="relative flex flex-1 flex-col items-center px-1 text-center">
            {index < trackingSteps.length - 1 && <div className={`absolute left-1/2 top-4 h-0.5 w-full ${complete && currentIndex > index ? 'bg-green-500' : 'bg-gray-200'}`} />}
            <div className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 ${cancelledHere ? 'border-red-500 bg-red-50 text-red-600' : complete ? 'border-green-500 bg-green-500 text-white' : 'border-gray-300 bg-white text-gray-400'}`}>
              {cancelledHere ? <FiXCircle /> : complete ? <FiCheckCircle /> : index + 1}
            </div>
            <p className={`mt-2 text-xs font-semibold ${cancelledHere ? 'text-red-600' : complete ? 'text-dark' : 'text-secondary'}`}>{step === 'delivered' ? 'Product Delivered' : pretty(step)}</p>
            {history?.timestamp && <p className="mt-1 text-[10px] text-secondary">{formatDateTime(history.timestamp)}</p>}
            {history?.updatedBy?.name && <p className="text-[10px] text-secondary">by {history.updatedBy.name}</p>}
          </div>
        })}
      </div>
    </div>

    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
      {action && canProgress && <button disabled={busy} onClick={() => onProgress(action.next)} className="btn-primary">{busy ? 'Updating...' : action.label}</button>}
      {!['cancelled', 'delivered', 'refunded'].includes(current) && canManage && <button disabled={busy} onClick={onCancel} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Cancel Order</button>}
      {current === 'cancelled' && canManage && <button disabled={busy} onClick={onUncancel} className="btn-outline flex items-center gap-2"><FiRotateCcw /> Uncancel / Restore Order</button>}
      {deliveredRevertOpen && canManage && <button disabled={busy} onClick={() => onProgress('out_for_delivery')} className="btn-outline flex items-center gap-2"><FiRotateCcw /> Revert Delivery (within 1 hour)</button>}
      {current === 'delivered' && !hasActiveRefund && canManage && <button disabled={busy} onClick={onStartReturn} className="btn-outline flex items-center gap-2"><FiPackage /> Start Return</button>}
    </div>

    {current === 'cancelled' && <div className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"><b>Cancelled:</b> {order.cancellationReason || 'Order cancelled at the marked tracking stage.'}</div>}


  </section>
}

const Stat = ({ label, value, danger, success }) => <div className="rounded-xl border border-border bg-white p-4 shadow-soft"><p className="text-xs font-semibold uppercase tracking-wide text-secondary">{label}</p><p className={`mt-2 text-xl font-bold ${danger ? 'text-red-600' : success ? 'text-green-700' : ''}`}>{value}</p></div>
const Row = ({ label, value }) => <div className="flex justify-between gap-3"><span className="text-secondary">{label}</span><b>{value}</b></div>

export default OrderDetail
