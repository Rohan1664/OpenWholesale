import { useEffect, useMemo, useState } from 'react'
import { FiMinus, FiPlus, FiShoppingCart, FiTrash2 } from 'react-icons/fi'
import toast from 'react-hot-toast'
import AdminEntityModal from './AdminEntityModal'
import CustomerFilterDropdown from './CustomerFilterDropdown'
import orderService from '../../services/orderService'
import productService from '../../services/productService'
import userService from '../../services/userService'
import useDebouncedValue from '../../hooks/useDebouncedValue'
import { formatCurrency } from '../../utils/formatCurrency'

const OrderFormModal = ({ isOpen, onClose, onCreated }) => {
  const [customerId, setCustomerId] = useState('')
  const [customer, setCustomer] = useState(null)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [products, setProducts] = useState([])
  const [items, setItems] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [saving, setSaving] = useState(false)
  const [address, setAddress] = useState({ addressLine1: '', city: 'Demo City', state: 'Demo State', pincode: '' })
  const [expectedShipmentDate, setExpectedShipmentDate] = useState('')

  useEffect(() => {
    if (!isOpen) return
    setCustomerId(''); setCustomer(null); setSearch(''); setProducts([]); setItems([]); setExpectedShipmentDate(''); setAddress({ addressLine1: '', city: 'Demo City', state: 'Demo State', pincode: '' })
  }, [isOpen])

  useEffect(() => {
    if (!customerId) { setCustomer(null); return }
    let cancelled = false
    userService.getUserById(customerId).then((response) => {
      if (cancelled) return
      const next = response?.data || null
      setCustomer(next)
      const location = next?.registeredLocation || {}
      setAddress({ addressLine1: location.address || next?.shopName || '', city: location.district || 'Demo City', state: location.state || 'Demo State', pincode: '' })
    }).catch(() => { if (!cancelled) setCustomer(null) })
    return () => { cancelled = true }
  }, [customerId])

  useEffect(() => {
    if (!isOpen || !customerId) { setProducts([]); return }
    let cancelled = false
    const load = async () => {
      setLoadingProducts(true)
      try {
        const response = await productService.getProducts({ keyword: debouncedSearch || undefined, page: 1, pageSize: 10, sortBy: 'name', sortOrder: 'asc', inStock: true })
        if (!cancelled) setProducts(response?.data?.products || [])
      } catch { if (!cancelled) setProducts([]) }
      finally { if (!cancelled) setLoadingProducts(false) }
    }
    load()
    return () => { cancelled = true }
  }, [isOpen, customerId, debouncedSearch])

  const effectivePrice = (product) => Number(customer?.isUrban ? (product.urbanPrice ?? product.price) : (product.ruralPrice ?? product.price)) || 0
  const add = (product) => {
    setItems((current) => {
      const found = current.find((item) => item.product._id === product._id)
      if (found) return current.map((item) => item.product._id === product._id ? { ...item, quantity: Math.min(item.quantity + 1, product.stock || item.quantity + 1) } : item)
      return [...current, { product, quantity: 1 }]
    })
  }
  const changeQty = (productId, quantity) => setItems((current) => current.map((item) => item.product._id === productId ? { ...item, quantity: Math.max(1, Math.min(Number(quantity) || 1, item.product.stock || 1)) } : item))
  const remove = (productId) => setItems((current) => current.filter((item) => item.product._id !== productId))

  const subtotal = useMemo(() => items.reduce((sum, item) => sum + effectivePrice(item.product) * item.quantity, 0), [items, customer])
  const delivery = subtotal > 500 ? 0 : subtotal > 0 ? 50 : 0
  const total = subtotal + delivery

  const submit = async (addPayment = false) => {
    if (!customerId) { toast.error('Select customer'); return }
    if (!items.length) { toast.error('Add at least one product'); return }
    setSaving(true)
    try {
      const response = await orderService.adminCreateOrder({
        customerId,
        items: items.map((item) => ({ product: item.product._id, quantity: item.quantity })),
        expectedShipmentDate: expectedShipmentDate || undefined,
        shippingAddress: {
          fullName: customer?.ownerName || customer?.name || '',
          phone: customer?.phone || '',
          ...address,
        },
      })
      toast.success('Order created')
      onCreated?.(response.data, { addPayment })
      onClose?.()
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to create order') }
    finally { setSaving(false) }
  }

  return (
    <AdminEntityModal isOpen={isOpen} onClose={onClose} title="Create Order" size="2xl">
      <div className="space-y-3 sm:space-y-5">
        <CustomerFilterDropdown label="Customer *" value={customerId} onChange={(value) => { setCustomerId(value); setItems([]) }} allowClear={false} emptyLabel="Select customer" />

        {customer && <div className="rounded-xl border border-border bg-cream-light p-3 text-sm"><b>{customer.shopName || customer.ownerName || customer.name}</b><span className="ml-2 rounded-full bg-white px-2 py-1 text-xs font-semibold">{customer.isUrban ? 'Urban Price' : 'Rural Price'}</span><p className="mt-1 text-xs text-secondary">{customer.phone} • {customer.registeredLocation?.address || 'No registered shop address'}</p></div>}

        <section className="rounded-xl border border-border p-3 sm:p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 sm:mb-3 sm:gap-3"><div><h4 className="font-semibold">Products</h4><p className="text-xs text-secondary">Price is automatically selected from the customer Urban/Rural type.</p></div><span className="text-xs text-secondary">{items.length} selected</span></div>
          <div className="relative mb-3"><input disabled={!customerId} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={customerId ? 'Search product, SKU...' : 'Select customer first'} className="input-field disabled:bg-gray-50" /></div>
          <div className="scrollbar-thin grid max-h-64 gap-2 overflow-auto sm:grid-cols-2">
            {loadingProducts ? <p className="p-3 text-sm text-secondary">Loading products...</p> : products.map((product) => {
              const image = product.thumbnail?.url || product.images?.find((item) => item.isMain)?.url || product.images?.[0]?.url
              return <button key={product._id} type="button" disabled={(product.stock || 0) <= 0} onClick={() => add(product)} className="flex items-center gap-2 rounded-lg border border-border p-2 text-left hover:bg-cream-light disabled:opacity-50 sm:gap-3">{image ? <img src={image} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover sm:h-12 sm:w-12" /> : <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-cream sm:h-12 sm:w-12">📦</div>}<div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{product.name}</p><p className="text-xs text-secondary">{product.sku} • Stock {product.stock} {product.unit}</p><p className="text-sm font-bold text-primary">{formatCurrency(effectivePrice(product))}</p></div><FiPlus /></button>
            })}
          </div>
        </section>

        <section>
          <h4 className="mb-2 font-semibold">Order Items</h4>
          <div className="overflow-hidden rounded-xl border border-border">
            {items.length === 0 ? <p className="p-5 text-center text-sm text-secondary">No product selected</p> : items.map((item) => <div key={item.product._id} className="flex flex-col gap-2 border-b border-border px-2.5 py-2.5 last:border-0 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-3 sm:py-3"><div className="min-w-0 flex-1"><p className="font-semibold">{item.product.name}</p><p className="text-xs text-secondary">{item.product.sku} • {formatCurrency(effectivePrice(item.product))} / {item.product.unit}</p></div><div className="flex w-full items-center justify-between gap-1.5 sm:w-auto sm:justify-start sm:gap-2"><button type="button" onClick={() => changeQty(item.product._id, item.quantity - 1)} className="rounded-lg border border-border p-1.5 sm:p-2"><FiMinus /></button><input type="number" min="1" max={item.product.stock} value={item.quantity} onChange={(event) => changeQty(item.product._id, event.target.value)} className="h-8 w-14 rounded-lg border border-border text-center text-xs sm:h-9 sm:w-16 sm:text-sm" /><button type="button" onClick={() => changeQty(item.product._id, item.quantity + 1)} className="rounded-lg border border-border p-1.5 sm:p-2"><FiPlus /></button><b className="ml-auto min-w-20 text-right text-xs sm:w-24 sm:text-sm">{formatCurrency(effectivePrice(item.product) * item.quantity)}</b><button type="button" onClick={() => remove(item.product._id)} className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 sm:p-2"><FiTrash2 /></button></div></div>)}
          </div>
        </section>

        <div className="grid gap-3 md:grid-cols-2 sm:gap-4">
          <label><span className="mb-1 block text-sm font-medium">Pincode</span><input value={address.pincode} onChange={(event) => setAddress((current) => ({ ...current, pincode: event.target.value }))} className="input-field" /></label>
          <label className="md:col-span-2"><span className="mb-1 block text-sm font-medium">Delivery Address</span><input value={address.addressLine1} onChange={(event) => setAddress((current) => ({ ...current, addressLine1: event.target.value }))} className="input-field" /></label>
          <label><span className="mb-1 block text-sm font-medium">City / District</span><input value={address.city} onChange={(event) => setAddress((current) => ({ ...current, city: event.target.value }))} className="input-field" /></label>
          <label><span className="mb-1 block text-sm font-medium">State</span><input value={address.state} onChange={(event) => setAddress((current) => ({ ...current, state: event.target.value }))} className="input-field" /></label>
          <label className="md:col-span-2"><span className="mb-1 block text-sm font-medium">Expected Shipment Date</span><input type="date" value={expectedShipmentDate} onChange={(event) => setExpectedShipmentDate(event.target.value)} className="input-field" /></label>
        </div>

        <div className="rounded-xl bg-cream-light p-3 sm:p-4"><div className="ml-auto max-w-sm space-y-1 text-sm"><Row label="Subtotal" value={formatCurrency(subtotal)} /><div className="rounded-lg bg-green-50 px-3 py-2 text-xs font-medium text-green-700">All taxes included in product prices</div><Row label="Delivery" value={formatCurrency(delivery)} /><div className="mt-2 flex justify-between border-t border-border pt-2 text-base font-bold"><span>Total</span><span>{formatCurrency(total)}</span></div></div></div>

        <div className="grid grid-cols-2 gap-2 border-t border-border pt-3 sm:flex sm:flex-wrap sm:justify-end sm:pt-4"><button type="button" onClick={onClose} className="btn-outline w-full sm:w-auto">Cancel</button><button type="button" disabled={saving} onClick={() => submit(false)} className="btn-outline flex w-full items-center justify-center gap-2 sm:w-auto"><FiShoppingCart /> {saving ? 'Creating...' : 'Create Order'}</button><button type="button" disabled={saving} onClick={() => submit(true)} className="btn-primary col-span-2 flex w-full items-center justify-center gap-2 sm:col-span-1 sm:w-auto"><FiShoppingCart /> Create & Add Payment</button></div>
      </div>
    </AdminEntityModal>
  )
}

const Row = ({ label, value }) => <div className="flex justify-between gap-3"><span className="text-secondary">{label}</span><b>{value}</b></div>
export default OrderFormModal
