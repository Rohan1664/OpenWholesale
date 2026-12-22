import { useEffect, useMemo, useState } from 'react'
import { FiArrowLeft, FiPlus, FiShoppingCart, FiTag, FiTrash2 } from 'react-icons/fi'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import CustomerFilterDropdown from '../../components/admin/CustomerFilterDropdown'
import ProductPickerModal from '../../components/admin/ProductPickerModal'
import DataTable from '../../components/admin/DataTable'
import orderService from '../../services/orderService'
import userService from '../../services/userService'
import adminService from '../../services/adminService'
import couponService from '../../services/couponService'
import { formatCurrency } from '../../utils/formatCurrency'
import useStaffContext from '../../hooks/useStaffContext'

const CreateOrder = () => {
  const navigate = useNavigate()
  const { basePath } = useStaffContext()
  const [searchParams] = useSearchParams()
  const [customerId, setCustomerId] = useState(searchParams.get('customerId') || '')
  const [customer, setCustomer] = useState(null)
  const [items, setItems] = useState([])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [address, setAddress] = useState({ addressLine1: '', city: 'Demo City', state: 'Demo State', pincode: '' })
  const [expectedShipmentDate, setExpectedShipmentDate] = useState('')
  const [saving, setSaving] = useState(false)
  const [coupons, setCoupons] = useState([])
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState(null)
  const [couponBusy, setCouponBusy] = useState(false)

  useEffect(() => {
    adminService.getCoupons().then((response) => setCoupons((response.data || []).filter((coupon) => coupon.isActive !== false))).catch(() => {})
  }, [])

  useEffect(() => {
    if (!customerId) {
      setCustomer(null)
      setItems([])
      setAppliedCoupon(null)
      setCouponCode('')
      return
    }
    let cancelled = false
    userService.getUserById(customerId).then((response) => {
      if (cancelled) return
      const next = response?.data || null
      setCustomer(next)
      const location = next?.registeredLocation || {}
      setAddress({
        addressLine1: location.address || next?.shopName || '',
        city: location.district || 'Demo City',
        state: location.state || 'Demo State',
        pincode: '',
      })
    }).catch(() => {
      if (!cancelled) {
        setCustomer(null)
        toast.error('Unable to load customer')
      }
    })
    return () => { cancelled = true }
  }, [customerId])

  const effectivePrice = (product) => Number(customer?.isUrban ? (product?.urbanPrice ?? product?.price) : (product?.ruralPrice ?? product?.price)) || 0
  const subtotal = useMemo(() => items.reduce((sum, item) => sum + effectivePrice(item.product) * Number(item.quantity || 0), 0), [items, customer])
  const discount = Number(appliedCoupon?.discountAmount || 0)
  const deliveryCharge = subtotal - discount > 500 ? 0 : subtotal > 0 ? 50 : 0
  const total = Math.max(0, subtotal - discount + deliveryCharge)

  const applyCoupon = async () => {
    const code = String(couponCode || '').trim().toUpperCase()
    if (!code) return toast.error('Select or enter a coupon code')
    if (!customerId) return toast.error('Select customer first')
    if (subtotal <= 0) return toast.error('Add products before applying coupon')
    setCouponBusy(true)
    try {
      const response = await couponService.validateCoupon(code, subtotal, customerId)
      setAppliedCoupon({ ...response.data.coupon, discountAmount: Number(response.data.discountAmount || 0) })
      setCouponCode(response.data.coupon.code)
      toast.success(`Coupon ${response.data.coupon.code} applied`)
    } catch (error) {
      setAppliedCoupon(null)
      toast.error(error?.response?.data?.message || 'Coupon is not valid')
    } finally { setCouponBusy(false) }
  }

  const updateQty = (productId, value) => {
    setItems((current) => current.map((item) => {
      if (item.product._id !== productId) return item
      const max = Math.max(1, Number(item.product.stock || 1))
      return { ...item, quantity: Math.max(1, Math.min(Number(value) || 1, max)) }
    }))
  }

  const remove = (productId) => setItems((current) => current.filter((item) => item.product._id !== productId))

  const create = async (openPayment = false) => {
    if (!customerId || !customer) { toast.error('Select customer'); return }
    if (!items.length) { toast.error('Add at least one product'); return }
    setSaving(true)
    try {
      const response = await orderService.adminCreateOrder({
        customerId,
        items: items.map((item) => ({ product: item.product._id, quantity: item.quantity })),
        couponCode: appliedCoupon?.code || undefined,
        expectedShipmentDate: expectedShipmentDate || undefined,
        shippingAddress: {
          fullName: customer.ownerName || customer.name || '',
          phone: customer.phone || '',
          ...address,
        },
      })
      toast.success('Order created')
      navigate(`${basePath}/orders/${response.data._id}${openPayment ? '?payment=1' : ''}`)
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to create order')
    } finally { setSaving(false) }
  }

  const productImage = (product) => product.thumbnail?.url || product.images?.find((imageItem) => imageItem.isMain)?.url || product.images?.[0]?.url

  const columns = [
    { key: 'product', label: 'Product', render: (item) => {
      const image = productImage(item.product)
      return <div className="flex min-w-48 items-center gap-2 sm:min-w-56 sm:gap-3">{image ? <img src={image} alt="" className="h-9 w-9 rounded-lg object-cover sm:h-11 sm:w-11" /> : <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cream sm:h-11 sm:w-11">📦</div>}<div><p className="font-semibold">{item.product.name}</p><p className="text-[10px] text-secondary sm:text-xs">SKU: {item.product.sku || '—'} · Stock {item.product.stock || 0} {item.product.unit}</p></div></div>
    }},
    { key: 'price', label: 'Price', render: (item) => formatCurrency(effectivePrice(item.product)) },
    { key: 'quantity', label: 'Qty', render: (item) => <input type="number" min="1" max={item.product.stock || 1} value={item.quantity} onChange={(event) => updateQty(item.product._id, event.target.value)} className="h-8 w-16 rounded-lg border border-border px-1 text-center text-xs sm:h-9 sm:w-20 sm:px-2 sm:text-sm" /> },
    { key: 'unit', label: 'Unit', render: (item) => item.product.unit || '—' },
    { key: 'amount', label: 'Amount', render: (item) => <b>{formatCurrency(effectivePrice(item.product) * item.quantity)}</b> },
    { key: 'actions', label: '', render: (item) => <button type="button" onClick={() => remove(item.product._id)} className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 sm:p-2"><FiTrash2 /></button> },
  ]

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col gap-3 overflow-y-auto pr-0.5 sm:gap-4 sm:pr-1">
      <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button onClick={() => navigate(`${basePath}/orders`)} className="shrink-0 rounded-lg border border-border p-1.5 hover:bg-cream sm:p-2"><FiArrowLeft /></button>
          <div className="min-w-0"><h2 className="text-lg font-bold sm:text-xl lg:text-2xl">Create Order</h2><p className="truncate text-[10px] text-secondary sm:text-xs">Select customer, add products, verify quantities and create the order.</p></div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:w-auto">
          <button disabled={saving} onClick={() => create(false)} className="btn-outline flex min-w-0 items-center justify-center gap-1.5 sm:gap-2"><FiShoppingCart className="shrink-0" /><span className="truncate">{saving ? 'Creating...' : 'Create Order'}</span></button>
          <button disabled={saving} onClick={() => create(true)} className="btn-primary flex min-w-0 items-center justify-center gap-1.5 sm:gap-2"><FiShoppingCart className="shrink-0" /><span className="truncate">Create & Pay</span></button>
        </div>
      </div>

      <div className="grid shrink-0 gap-3 rounded-xl border border-border bg-white p-3 shadow-soft sm:p-4 xl:grid-cols-[1fr_1.2fr] xl:gap-4">
        <div className="min-w-0">
          <CustomerFilterDropdown label="Customer *" value={customerId} onChange={(value) => { setCustomerId(value); setItems([]); setAppliedCoupon(null); setCouponCode('') }} allowClear={false} emptyLabel="Select customer" />
          {customer && (
            <div className="mt-2 rounded-lg bg-cream-light p-2.5 text-xs sm:p-3 sm:text-sm">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2"><b className="min-w-0 truncate">{customer.shopName || customer.ownerName || customer.name}</b><span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold sm:py-1 sm:text-xs">{customer.isUrban ? 'Urban Price' : 'Rural Price'}</span></div>
              <p className="mt-1 break-words text-[10px] text-secondary sm:text-xs">{customer.phone} · {customer.registeredLocation?.address || 'No registered address'}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-white px-2.5 py-1.5 sm:px-3 sm:py-2"><p className="text-[9px] uppercase text-secondary sm:text-[10px]">Credits</p><b className={Number(customer.outstandingBalance || 0) > 0 ? 'text-red-600' : 'text-green-700'}>{formatCurrency(customer.outstandingBalance || 0)}</b></div>
                <div className="rounded-lg bg-white px-2.5 py-1.5 sm:px-3 sm:py-2"><p className="text-[9px] uppercase text-secondary sm:text-[10px]">Credit Limit</p><b>{Number(customer.creditLimit || 0) <= 0 ? '∞ Unlimited' : formatCurrency(customer.creditLimit)}</b></div>
              </div>
            </div>
          )}
        </div>
        <div className="grid min-w-0 gap-2.5 sm:grid-cols-2 sm:gap-3">
          <label><span className="mb-1 block text-xs font-medium sm:text-sm">Pincode</span><input value={address.pincode} onChange={(event) => setAddress((current) => ({ ...current, pincode: event.target.value }))} className="input-field" /></label>
          <label className="sm:col-span-2"><span className="mb-1 block text-xs font-medium sm:text-sm">Delivery Address</span><input value={address.addressLine1} onChange={(event) => setAddress((current) => ({ ...current, addressLine1: event.target.value }))} className="input-field" /></label>
          <label><span className="mb-1 block text-xs font-medium sm:text-sm">City / District</span><input value={address.city} onChange={(event) => setAddress((current) => ({ ...current, city: event.target.value }))} className="input-field" /></label>
          <label><span className="mb-1 block text-xs font-medium sm:text-sm">State</span><input value={address.state} onChange={(event) => setAddress((current) => ({ ...current, state: event.target.value }))} className="input-field" /></label>
          <label className="sm:col-span-2"><span className="mb-1 block text-xs font-medium sm:text-sm">Expected Shipment Date</span><input type="date" value={expectedShipmentDate} onChange={(event) => setExpectedShipmentDate(event.target.value)} className="input-field" /><span className="mt-1 block text-[10px] text-secondary sm:text-xs">Used on the admin dashboard to track pending and delayed orders.</span></label>
        </div>
      </div>

      <div className="shrink-0 rounded-xl border border-border bg-white p-3 shadow-soft sm:p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end sm:gap-3 lg:flex-nowrap">
          <label className="min-w-0 flex-1"><span className="mb-1 block text-xs font-medium sm:text-sm">Coupon / Offer</span><select className="input-field" value={couponCode} onChange={(event) => { setCouponCode(event.target.value); setAppliedCoupon(null) }}><option value="">Select coupon</option>{coupons.map((coupon) => <option key={coupon._id} value={coupon.code}>{coupon.code} · {coupon.discountType === 'percentage' ? `${coupon.discountValue}% off` : `${formatCurrency(coupon.discountValue)} off`}</option>)}</select></label>
          <button type="button" disabled={couponBusy || !couponCode} onClick={applyCoupon} className="btn-outline inline-flex w-full items-center justify-center gap-2 sm:w-auto"><FiTag /> {couponBusy ? 'Checking...' : 'Apply Coupon'}</button>
          {appliedCoupon && <button type="button" onClick={() => { setAppliedCoupon(null); setCouponCode('') }} className="self-start text-xs font-semibold text-red-600 sm:self-auto sm:text-sm">Remove</button>}
        </div>
        {appliedCoupon && <div className="mt-2 rounded-lg border border-green-200 bg-green-50 px-2.5 py-2 text-[11px] text-green-700 sm:mt-3 sm:px-3 sm:text-sm"><b>Coupon {appliedCoupon.code} applied.</b> Offer discount: {formatCurrency(discount)}.</div>}
      </div>

      <div className="flex min-h-0 flex-none flex-col gap-2.5 lg:min-h-[480px] lg:flex-1 sm:gap-3">
        <div className="flex shrink-0 items-center justify-between gap-2 sm:gap-3">
          <div><h3 className="text-sm font-semibold sm:text-base">Order Products</h3><p className="text-[10px] text-secondary sm:text-xs">{items.length} selected products</p></div>
          <button disabled={!customerId} onClick={() => setPickerOpen(true)} className="btn-primary flex shrink-0 items-center gap-1.5 disabled:opacity-50 sm:gap-2"><FiPlus /> Add Products</button>
        </div>

        <div className="space-y-2 lg:hidden">
          {items.length === 0 ? (
            <button type="button" disabled={!customerId} onClick={() => setPickerOpen(true)} className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-border bg-white px-4 py-8 text-center text-secondary disabled:opacity-60">
              <FiPlus className="mb-2 h-5 w-5" />
              <span className="text-xs font-semibold">No products selected</span>
              <span className="mt-1 text-[10px]">Tap here to add products</span>
            </button>
          ) : items.map((item) => {
            const image = productImage(item.product)
            const lineTotal = effectivePrice(item.product) * item.quantity
            return (
              <div key={item.__rowKey || item.product._id} className="rounded-xl border border-border bg-white p-2.5 shadow-soft">
                <div className="flex items-start gap-2.5">
                  {image ? <img src={image} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" /> : <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-cream">📦</div>}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0"><p className="truncate text-xs font-semibold">{item.product.name}</p><p className="mt-0.5 truncate text-[10px] text-secondary">SKU: {item.product.sku || '—'} · Stock {item.product.stock || 0} {item.product.unit}</p></div>
                      <button type="button" onClick={() => remove(item.product._id)} className="shrink-0 rounded-lg p-1.5 text-red-600 hover:bg-red-50"><FiTrash2 /></button>
                    </div>
                    <div className="mt-2 grid grid-cols-[1fr_auto] items-end gap-2">
                      <div><p className="text-[9px] uppercase text-secondary">Price</p><p className="text-xs font-semibold">{formatCurrency(effectivePrice(item.product))} / {item.product.unit || 'unit'}</p></div>
                      <label className="text-right"><span className="mb-0.5 block text-[9px] uppercase text-secondary">Qty</span><input type="number" min="1" max={item.product.stock || 1} value={item.quantity} onChange={(event) => updateQty(item.product._id, event.target.value)} className="h-7 w-16 rounded-lg border border-border px-1 text-center text-xs" /></label>
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-border pt-2"><span className="text-[10px] text-secondary">Line Amount</span><b className="text-xs text-primary">{formatCurrency(lineTotal)}</b></div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="hidden min-h-[400px] flex-1 lg:flex">
          <DataTable
            columns={columns}
            rows={items}
            rowKey="__rowKey"
            pagination={{ page: 1, pages: 1, total: items.length, pageSize: Math.max(10, items.length || 10) }}
            emptyText="No products selected. Click Add Products."
          />
        </div>
      </div>

      <div className="shrink-0 rounded-xl border border-border bg-white p-3 shadow-soft sm:p-4">
        <div className="ml-auto max-w-md space-y-1 text-xs sm:text-sm">
          <Row label="Subtotal" value={formatCurrency(subtotal)} />
          {appliedCoupon && <Row label={`Coupon ${appliedCoupon.code}`} value={`-${formatCurrency(discount)}`} />}
          <div className="rounded-lg bg-green-50 px-2.5 py-1.5 text-[10px] font-medium text-green-700 sm:px-3 sm:py-2 sm:text-xs">All taxes included in product prices</div>
          <Row label="Delivery" value={formatCurrency(deliveryCharge)} />
          <div className="mt-2 flex justify-between border-t border-border pt-2 text-base font-bold sm:text-lg"><span>Total</span><span>{formatCurrency(total)}</span></div>
        </div>
      </div>

      <ProductPickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        customer={customer}
        initialItems={items}
        onConfirm={(nextItems) => setItems(nextItems.map((item) => ({ ...item, __rowKey: item.product._id })))}
      />
    </div>
  )
}

const Row = ({ label, value }) => <div className="flex justify-between gap-3"><span className="text-secondary">{label}</span><b>{value}</b></div>

export default CreateOrder
