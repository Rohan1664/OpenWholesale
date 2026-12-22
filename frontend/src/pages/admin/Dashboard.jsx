import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FiAlertCircle,
  FiBox,
  FiClock,
  FiMaximize2,
  FiPackage,
  FiShoppingCart,
  FiTrendingUp,
  FiUsers,
} from 'react-icons/fi'
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js'
import { Bar, Doughnut, Line } from 'react-chartjs-2'
import toast from 'react-hot-toast'
import adminService from '../../services/adminService'
import Loader from '../../components/common/Loader'
import AdminEntityModal from '../../components/admin/AdminEntityModal'
import ReloadButton from '../../components/admin/ReloadButton'
import { formatCompactCurrency, formatCurrency } from '../../utils/formatCurrency'
import { formatDateTime } from '../../utils/formatDate'
import { CACHE_TTL, adminCacheKey, readAdminCache, writeAdminCache } from '../../stores/useAdminCacheStore'

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Tooltip, Legend, Filler)

const dashboardNow = new Date()
const currentMonth = `${dashboardNow.getFullYear()}-${String(dashboardNow.getMonth() + 1).padStart(2, '0')}`
const currentYear = dashboardNow.getFullYear()
const statusClass = {
  delivered: 'bg-green-50 text-green-700',
  cancelled: 'bg-red-50 text-red-700',
  returned: 'bg-red-50 text-red-700',
  refunded: 'bg-gray-100 text-gray-700',
  placed: 'bg-amber-50 text-amber-700',
  confirmed: 'bg-blue-50 text-blue-700',
  packed: 'bg-indigo-50 text-indigo-700',
  assigned: 'bg-purple-50 text-purple-700',
  picked_up: 'bg-cyan-50 text-cyan-700',
  out_for_delivery: 'bg-orange-50 text-orange-700',
  return_requested: 'bg-purple-50 text-purple-700',
  return_assigned: 'bg-purple-50 text-purple-700',
  return_picked_up: 'bg-cyan-50 text-cyan-700',
  refund_pending: 'bg-amber-50 text-amber-700',
}
const getTrackingStatus = (order) => order?.orderType === 'refund' ? (order?.refundMeta?.status || 'return_requested') : order?.orderStatus
const isDelayedOrder = (order) => {
  if (order?.expectedShipmentDate) return new Date(order.expectedShipmentDate).getTime() < Date.now()
  return order?.createdAt ? new Date(order.createdAt).getTime() < Date.now() - (48 * 60 * 60 * 1000) : false
}

const pretty = (value = '') => value.replaceAll('_', ' ').replace(/\b\w/g, (character) => character.toUpperCase())

const Dashboard = () => {
  const navigate = useNavigate()
  const [range, setRange] = useState({ period: 'week', month: currentMonth, year: currentYear })
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [expandedChart, setExpandedChart] = useState(null)

  const load = useCallback(async (force = false) => {
    const params = {
      period: range.period,
      month: range.period === 'month' ? range.month : undefined,
      year: range.period === 'year' ? range.year : undefined,
    }
    const cacheKey = adminCacheKey('dashboard-v3-operational-refunds', params)
    if (!force) {
      const cached = readAdminCache(cacheKey, CACHE_TTL.THREE_HOURS)
      if (cached) { setData(cached); setLoading(false); return }
    }
    setLoading(true)
    try {
      const response = await adminService.getDashboardStats(params)
      setData(response.data)
      writeAdminCache(cacheKey, response.data)
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to load dashboard')
    } finally { setLoading(false) }
  }, [range.period, range.month, range.year])

  useEffect(() => { load() }, [load])

  const trend = data?.trend || []
  const labels = useMemo(() => trend.map((item) => formatTrendLabel(item.key, range.period)), [trend, range.period])
  const topFiveCategories = (data?.salesByCategory || []).slice(0, 5)

  if (loading && !data) return <Loader />

  const stats = data?.stats || {}
  const quick = data?.quickActions || {}

  return (
    <div className="space-y-5 pb-2">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold">Admin Dashboard</h2>
          <p className="text-sm text-secondary">Sales, orders, receivables, stock and customer performance at a glance.</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <ReloadButton onClick={() => load(true)} loading={loading} />
          <RangeSelector range={range} setRange={setRange} loading={loading} />
        </div>
      </div>

      {/* Row 1: core stats */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard icon={FiTrendingUp} label="Total Revenue" value={formatCompactCurrency(stats.totalRevenue || 0)} note={`Selected range: ${formatCurrency(stats.rangeRevenue || 0)}`} />
        <StatCard icon={FiShoppingCart} label="Total Orders" value={stats.totalOrders || 0} note={`Selected range: ${stats.rangeOrders || 0} orders`} />
        <StatCard icon={FiUsers} label="Customers" value={stats.totalCustomers || 0} note="Registered shop customers" />
        <StatCard icon={FiPackage} label="Products" value={stats.totalProducts || 0} note={`${stats.deliveryPartners || 0} active delivery partners`} />
      </div>

      {/* Row 2: quick actions */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <div><h3 className="font-semibold">Quick Actions</h3><p className="text-xs text-secondary">Open the related page with its filter already applied.</p></div>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <QuickAction
            icon={FiAlertCircle}
            label="Receivable Money"
            value={formatCurrency(quick.receivableAmount || 0)}
            note={`${quick.receivableOrders || 0} confirmed/delivered orders not fully paid`}
            onClick={() => navigate('/admin/orders?receivable=true')}
          />
          <QuickAction
            icon={FiClock}
            label="Delayed Orders"
            value={quick.delayedOrders || 0}
            note="Open sales + return orders past expected shipment date, or open for more than 48 hours"
            onClick={() => navigate('/admin/orders?overdue=true')}
          />
          <QuickAction
            icon={FiPackage}
            label="Pending Orders"
            value={quick.pendingOrders || 0}
            note="All open sales + return orders, including delayed orders"
            onClick={() => navigate('/admin/orders?pending=true')}
          />
          <QuickAction
            icon={FiBox}
            label="Out of Stock Products"
            value={quick.outOfStockProducts || 0}
            note="Open inventory with out-of-stock filter"
            onClick={() => navigate('/admin/inventory?stockStatus=out_of_stock')}
          />
        </div>
      </section>

      {/* Row 3: charts */}
      <section>
        <div className="mb-2">
          <h3 className="font-semibold">Sales & Orders</h3>
          <p className="text-xs text-secondary">The single date selector above controls both graphs and the category chart.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <ChartCard title="Sales" subtitle={rangeSubtitle(range)} onExpand={() => setExpandedChart('sales')}>
            <Line data={salesChartData(labels, trend)} options={salesOptions} />
          </ChartCard>
          <ChartCard title="Orders" subtitle={rangeSubtitle(range)} onExpand={() => setExpandedChart('orders')}>
            <Bar data={ordersChartData(labels, trend)} options={orderOptions} />
          </ChartCard>
          <ChartCard title="Orders by Category" subtitle="Top 5 categories in selected range" onExpand={() => setExpandedChart('categories')}>
            <Doughnut data={categoryChartData(topFiveCategories)} options={categoryOptions} />
          </ChartCard>
        </div>
      </section>

      {/* Row 4 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ListCard title="Top 5 Customers" subtitle="By total order value">
          {(data?.topCustomers || []).length === 0 ? <Empty /> : data.topCustomers.map((customer, index) => (
            <button key={customer._id || index} onClick={() => navigate(`/admin/customers/${customer._id}`)} className="flex w-full items-center justify-between gap-3 border-b border-border px-1 py-3 text-left last:border-0 hover:bg-cream-light">
              <div className="flex min-w-0 items-center gap-3">
                <Rank value={index + 1} />
                <div className="min-w-0"><p className="truncate text-sm font-semibold">{customer.shopName || customer.ownerName || customer.name || 'Customer'}</p><p className="text-xs text-secondary">{customer.totalOrders || 0} orders</p></div>
              </div>
              <div className="text-right"><p className="text-sm font-semibold">{formatCompactCurrency(customer.totalSpent || 0)}</p>{(customer.receivable || 0) > 0 && <p className="text-xs text-red-600">Due {formatCompactCurrency(customer.receivable)}</p>}</div>
            </button>
          ))}
        </ListCard>

        <ListCard title="Top 5 Products" subtitle="By quantity sold">
          {(data?.topProducts || []).length === 0 ? <Empty /> : data.topProducts.map((product, index) => {
            const image = product.thumbnail?.url || product.images?.find((item) => item.isMain)?.url || product.images?.[0]?.url
            return <button key={product._id || index} onClick={() => navigate(`/admin/products?search=${encodeURIComponent(product.sku || product.name || '')}`)} className="flex w-full items-center justify-between gap-3 border-b border-border px-1 py-3 text-left last:border-0 hover:bg-cream-light">
              <div className="flex min-w-0 items-center gap-3">
                {image ? <img src={image} alt="" className="h-9 w-9 rounded-lg border border-border object-cover" /> : <Rank value={index + 1} />}
                <div className="min-w-0"><p className="truncate text-sm font-semibold">{product.name || 'Product'}</p><p className="text-xs text-secondary">{product.sku || 'No SKU'} • Stock {product.stock ?? 0} {product.unit || ''}</p></div>
              </div>
              <div className="text-right"><p className="text-sm font-semibold">{product.totalSold || 0} sold</p><p className="text-xs text-secondary">{formatCompactCurrency(product.totalRevenue || 0)}</p></div>
            </button>
          })}
        </ListCard>

        <ListCard title="Today Orders" subtitle={`${quick.todayOrders || 0} orders today`}>
          {(data?.todayOrders || []).length === 0 ? <Empty text="No orders today" /> : data.todayOrders.map((order) => (
            <div key={order._id} className="flex w-full items-center justify-between gap-3 border-b border-border px-1 py-3 last:border-0 hover:bg-cream-light">
              <div className="min-w-0"><button onClick={() => navigate(`/admin/orders/${order._id}`)} className="text-left text-sm font-semibold hover:text-primary hover:underline">{order.orderNumber}</button><button onClick={() => order.customer?._id && navigate(`/admin/customers/${order.customer._id}`)} className="block max-w-full truncate text-left text-xs text-secondary hover:text-primary hover:underline">{order.customer?.shopName || order.customer?.name || 'Customer'}</button></div>
              <button onClick={() => navigate(`/admin/orders/${order._id}`)} className="text-right"><p className="text-sm font-semibold">{formatCurrency(order.totalAmount || 0)}</p><Status value={order.orderStatus} /></button>
            </div>
          ))}
        </ListCard>
      </div>

      <section className="overflow-hidden rounded-xl border border-border bg-white shadow-soft">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div><h3 className="font-semibold">Pending Orders & Shipment Dates</h3><p className="text-xs text-secondary">All open sales and return orders. Delayed orders remain included in Pending.</p></div>
          <button onClick={() => navigate('/admin/orders?pending=true')} className="text-sm font-semibold text-primary hover:underline">View all pending</button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-cream-light text-left text-xs uppercase tracking-wide text-secondary"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Expected Shipment</th><th className="px-4 py-3">Remaining</th></tr></thead>
            <tbody>
              {(data?.pendingOrders || []).length === 0 ? <tr><td colSpan="6" className="px-4 py-8 text-center text-secondary">No pending orders</td></tr> : data.pendingOrders.map((order) => {
                const delayed = isDelayedOrder(order)
                const tracking = getTrackingStatus(order)
                return <tr key={order._id} onClick={() => navigate(`/admin/orders/${order._id}`)} className="cursor-pointer border-t border-border hover:bg-cream-light">
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">{order.orderNumber}{order.orderType === 'refund' && <span className="ml-2 rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-700">Return</span>}</td>
                  <td className="whitespace-nowrap px-4 py-3"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${order.orderType === 'refund' ? 'bg-purple-50 text-purple-700' : 'bg-blue-50 text-blue-700'}`}>{order.orderType === 'refund' ? 'Return Order' : 'Sales Order'}</span></td>
                  <td className="px-4 py-3"><p className="font-medium">{order.customer?.shopName || order.customer?.name || '—'}</p><p className="text-xs text-secondary">{order.customer?.phone || ''}</p></td>
                  <td className="px-4 py-3"><Status value={tracking} /></td>
                  <td className={`whitespace-nowrap px-4 py-3 font-semibold ${delayed ? 'text-red-600' : ''}`}>{order.expectedShipmentDate ? formatDateTime(order.expectedShipmentDate) : <span className="text-amber-600">Not set</span>}{delayed && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700">Delayed</span>}</td>
                  <td className="whitespace-nowrap px-4 py-3">{formatCurrency(order.remainingAmount || 0)}</td>
                </tr>
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Row 5 */}
      <section className="overflow-hidden rounded-xl border border-border bg-white shadow-soft">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div><h3 className="font-semibold">Recent Orders</h3><p className="text-xs text-secondary">Latest 7 orders</p></div>
          <button onClick={() => navigate('/admin/orders')} className="text-sm font-semibold text-primary hover:underline">View all</button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-cream-light text-left text-xs uppercase tracking-wide text-secondary"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Payment</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Expected Shipment</th><th className="px-4 py-3">Date</th></tr></thead>
            <tbody>
              {(data?.recentOrders || []).length === 0 ? <tr><td colSpan="7" className="px-4 py-8 text-center text-secondary">No recent orders</td></tr> : data.recentOrders.map((order) => (
                <tr key={order._id} onClick={() => navigate(`/admin/orders/${order._id}`)} className="cursor-pointer border-t border-border hover:bg-cream-light">
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">{order.orderNumber}</td>
                  <td className="px-4 py-3"><button onClick={(event) => { event.stopPropagation(); order.customer?._id && navigate(`/admin/customers/${order.customer._id}`) }} className="text-left hover:text-primary"><p className="font-medium">{order.customer?.shopName || order.customer?.name || '—'}</p><p className="text-xs text-secondary">{order.customer?.phone || ''}</p></button></td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">{formatCurrency(order.totalAmount || 0)}</td>
                  <td className="px-4 py-3"><span className="whitespace-nowrap text-xs font-semibold">{pretty(order.paymentStatus)}</span></td>
                  <td className="px-4 py-3"><Status value={order.orderStatus} /></td>
                  <td className="whitespace-nowrap px-4 py-3 text-secondary">{order.expectedShipmentDate ? formatDateTime(order.expectedShipmentDate) : 'Not set'}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-secondary">{formatDateTime(order.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <AdminEntityModal isOpen={Boolean(expandedChart)} onClose={() => setExpandedChart(null)} title={expandedChartTitle(expandedChart)} size="2xl">
        <div className="h-[65vh] min-h-[420px]">
          {expandedChart === 'sales' && <Line data={salesChartData(labels, trend)} options={{ ...salesOptions, maintainAspectRatio: false }} />}
          {expandedChart === 'orders' && <Bar data={ordersChartData(labels, trend)} options={{ ...orderOptions, maintainAspectRatio: false }} />}
          {expandedChart === 'categories' && <Doughnut data={categoryChartData(data?.salesByCategory || [])} options={{ ...categoryOptions, maintainAspectRatio: false }} />}
        </div>
      </AdminEntityModal>
    </div>
  )
}

const RangeSelector = ({ range, setRange, loading }) => {
  const years = Array.from({ length: 7 }, (_, index) => currentYear - index)
  return <div className="flex flex-wrap items-end gap-2 rounded-xl border border-border bg-white p-2 shadow-soft">
    <div className="flex rounded-lg bg-cream-light p-1">
      {[['week', 'Week'], ['month', 'Month'], ['year', 'Year']].map(([value, label]) => <button key={value} disabled={loading} onClick={() => setRange((current) => ({ ...current, period: value }))} className={`rounded-md px-3 py-2 text-sm font-semibold ${range.period === value ? 'bg-white text-primary shadow-sm' : 'text-secondary hover:text-dark'}`}>{label}</button>)}
    </div>
    {range.period === 'month' && <label><span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-secondary">Select Month</span><input type="month" value={range.month} onChange={(event) => setRange((current) => ({ ...current, month: event.target.value }))} className="h-10 rounded-lg border border-border bg-white px-3 text-sm" /></label>}
    {range.period === 'year' && <label><span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-secondary">Select Year</span><select value={range.year} onChange={(event) => setRange((current) => ({ ...current, year: Number(event.target.value) }))} className="h-10 rounded-lg border border-border bg-white px-3 text-sm">{years.map((year) => <option key={year} value={year}>{year}</option>)}</select></label>}
    {loading && <span className="px-2 pb-2 text-xs text-secondary">Updating…</span>}
  </div>
}

const StatCard = ({ icon: Icon, label, value, note }) => <div className="rounded-xl border border-border bg-white p-4 shadow-soft"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-secondary">{label}</p><p className="mt-2 text-2xl font-bold text-dark">{value}</p></div><div className="rounded-xl bg-cream p-3 text-primary"><Icon className="h-5 w-5" /></div></div><p className="mt-2 text-xs text-secondary">{note}</p></div>

const QuickAction = ({ icon: Icon, label, value, note, onClick }) => <button onClick={onClick} className="group rounded-xl border border-border bg-white p-4 text-left shadow-soft transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"><div className="flex items-center justify-between gap-3"><div className="rounded-xl bg-cream p-3 text-primary"><Icon className="h-5 w-5" /></div><span className="text-xs font-semibold text-primary group-hover:underline">Open filtered page →</span></div><p className="mt-3 text-sm font-semibold text-secondary">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p><p className="mt-1 text-xs text-secondary">{note}</p></button>

const ChartCard = ({ title, subtitle, onExpand, children }) => <div className="rounded-xl border border-border bg-white p-4 shadow-soft"><div className="mb-3 flex items-start justify-between gap-3"><div><h4 className="font-semibold">{title}</h4><p className="text-xs text-secondary">{subtitle}</p></div><button onClick={onExpand} title="Full view" className="rounded-lg border border-border p-2 text-secondary hover:bg-cream hover:text-primary"><FiMaximize2 /></button></div><div className="h-72">{children}</div></div>

const ListCard = ({ title, subtitle, children }) => <section className="overflow-hidden rounded-xl border border-border bg-white shadow-soft"><div className="border-b border-border px-4 py-3"><h3 className="font-semibold">{title}</h3><p className="text-xs text-secondary">{subtitle}</p></div><div className="px-3">{children}</div></section>
const Rank = ({ value }) => <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cream text-sm font-bold text-primary">#{value}</span>
const Empty = ({ text = 'No data available' }) => <p className="px-2 py-10 text-center text-sm text-secondary">{text}</p>
const Status = ({ value }) => <span className={`inline-block whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-semibold ${statusClass[value] || 'bg-gray-100 text-gray-700'}`}>{pretty(value)}</span>

const formatTrendLabel = (key, period) => {
  if (period === 'year') {
    const [year, month] = key.split('-').map(Number)
    return new Date(year, month - 1, 1).toLocaleDateString('en-IN', { month: 'short' })
  }
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}
const rangeSubtitle = (range) => range.period === 'week' ? 'Last 7 days' : range.period === 'month' ? `Month: ${range.month}` : `Year: ${range.year}`
const expandedChartTitle = (type) => type === 'sales' ? 'Sales - Full View' : type === 'orders' ? 'Orders - Full View' : 'Orders by Category - Full View'

const salesChartData = (labels, trend) => ({ labels, datasets: [{ label: 'Sales (₹)', data: trend.map((item) => item.revenue || 0), borderColor: '#8B5CF6', backgroundColor: 'rgba(139, 92, 246, 0.14)', fill: true, tension: 0.35, pointRadius: 3, pointHoverRadius: 5 }] })
const ordersChartData = (labels, trend) => ({ labels, datasets: [{ label: 'Orders', data: trend.map((item) => item.orders || 0), backgroundColor: 'rgba(16, 185, 129, 0.72)', borderRadius: 6 }] })
const categoryChartData = (categories) => { const palette = ['#8B5CF6', '#10B981', '#F59E0B', '#3B82F6', '#EF4444', '#14B8A6', '#F97316', '#6366F1', '#84CC16', '#EC4899']; return { labels: categories.map((item) => `${item.sticker || '📦'} ${item.name}`), datasets: [{ label: 'Sales', data: categories.map((item) => item.totalSales || 0), backgroundColor: categories.map((_, index) => palette[index % palette.length]), borderColor: '#FFFFFF', borderWidth: 2 }] } }

const salesOptions = { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (context) => `Sales: ${formatCurrency(context.parsed.y || 0)}` } } }, scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { callback: (value) => formatCompactCurrency(value) } } } }
const orderOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { precision: 0 } } } }
const categoryOptions = { responsive: true, maintainAspectRatio: false, cutout: '58%', plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, font: { size: 10 } } }, tooltip: { callbacks: { label: (context) => `${context.label}: ${formatCurrency(context.parsed || 0)}` } } } }

export default Dashboard
