import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FiClock, FiMapPin, FiPackage, FiPhone, FiRefreshCw, FiTruck } from 'react-icons/fi'
import toast from 'react-hot-toast'
import deliveryService from '../../services/deliveryService'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDateTime } from '../../utils/formatDate'
import Loader from '../../components/common/Loader'

const pretty = (value = '') => value.replaceAll('_', ' ').replace(/\b\w/g, (character) => character.toUpperCase())

const PendingOrders = () => {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [search, setSearch] = useState('')
  const [workingId, setWorkingId] = useState('')

  const load = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true)
    try {
      const response = await deliveryService.getPendingOrders()
      setOrders(Array.isArray(response?.data) ? response.data : [])
    } catch (error) {
      setOrders([])
      toast.error(error?.response?.data?.message || 'Unable to load pending deliveries')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return orders
    return orders.filter((order) => [
      order.orderNumber,
      order.customer?.shopName,
      order.customer?.ownerName,
      order.customer?.name,
      order.customer?.phone,
    ].some((value) => String(value || '').toLowerCase().includes(term)))
  }, [orders, search])

  const startDelivery = async (order) => {
    setWorkingId(order._id)
    try {
      await deliveryService.startDelivery(order._id)
      toast.success('Delivery started')
      await load(true)
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to start delivery')
    } finally { setWorkingId('') }
  }

  const completeDelivery = async (order) => {
    setWorkingId(order._id)
    try {
      await deliveryService.completeDelivery(order._id)
      toast.success('Order marked as delivered')
      await load(true)
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to complete delivery')
    } finally { setWorkingId('') }
  }

  if (loading) return <Loader />

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold"><FiClock className="text-primary" /> Pending Delivery</h2>
          <p className="text-sm text-secondary">Only deliveries assigned to you and currently in progress are shown here.</p>
        </div>
        <button type="button" onClick={() => load(true)} disabled={refreshing} className="btn-outline flex items-center gap-2 self-start sm:self-auto">
          <FiRefreshCw className={refreshing ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      <div className="relative max-w-md">
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search order, customer or mobile..." className="input-field" />
      </div>

      {filteredOrders.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {filteredOrders.map((order) => {
            const busy = workingId === order._id
            const customerName = order.customer?.shopName || order.customer?.ownerName || order.customer?.name || 'Customer'
            return (
              <article key={order._id} className="rounded-xl border border-border bg-white p-4 shadow-soft sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><FiPackage /></div>
                    <div className="min-w-0">
                      <p className="font-bold text-primary">{order.orderNumber}</p>
                      <p className="truncate text-sm font-semibold">{customerName}</p>
                      <p className="text-xs text-secondary">{formatDateTime(order.createdAt)}</p>
                    </div>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${order.orderStatus === 'out_for_delivery' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'}`}>{pretty(order.orderStatus)}</span>
                </div>

                <div className="mt-4 space-y-2 rounded-lg bg-cream-light p-3 text-sm">
                  <p className="flex items-center gap-2"><FiPhone className="shrink-0 text-secondary" /> {order.customer?.phone || order.shippingAddress?.phone || '—'}</p>
                  <p className="flex items-start gap-2"><FiMapPin className="mt-0.5 shrink-0 text-secondary" /> <span>{[order.shippingAddress?.addressLine1, order.shippingAddress?.city, order.shippingAddress?.state].filter(Boolean).join(', ') || 'Address not available'}</span></p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <div><p className="text-xs text-secondary">Order Amount</p><p className="font-bold">{formatCurrency(order.totalAmount || 0)}</p></div>
                  <div className="flex flex-wrap gap-2">
                    <Link to={`/delivery/orders/${order._id}`} className="btn-outline text-sm">View Details</Link>
                    {order.orderStatus === 'picked_up' && <button type="button" disabled={busy} onClick={() => startDelivery(order)} className="btn-primary flex items-center gap-2 text-sm"><FiTruck /> {busy ? 'Starting...' : 'Start Delivery'}</button>}
                    {order.orderStatus === 'out_for_delivery' && <button type="button" disabled={busy} onClick={() => completeDelivery(order)} className="btn-primary text-sm">{busy ? 'Completing...' : 'Complete Delivery'}</button>}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-white py-16 text-center">
          <FiTruck className="mx-auto mb-3 h-12 w-12 text-gray-300" />
          <p className="font-semibold">No pending deliveries</p>
          <p className="mt-1 text-sm text-secondary">Accepted orders will appear here until delivery is completed.</p>
        </div>
      )}
    </div>
  )
}

export default PendingOrders
