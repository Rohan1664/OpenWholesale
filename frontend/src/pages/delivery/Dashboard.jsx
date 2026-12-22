import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { 
  FiPackage, 
  FiCheckCircle, 
  FiClock, 
  FiTruck,
  FiUser,
  FiBell,
  FiArrowRight,
  FiTrendingUp,
  FiMapPin,
  FiPlusCircle,
  FiList,
  FiHome,
  FiFileText,
  FiSettings,
  FiAlertCircle,
  FiRefreshCw,
  FiMaximize2
} from 'react-icons/fi'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend
} from 'chart.js'
import { Line, Bar } from 'react-chartjs-2'
import deliveryService from '../../services/deliveryService'
import { formatCurrency, formatCompactCurrency } from '../../utils/formatCurrency'
import Loader from '../../components/common/Loader'
import AdminEntityModal from '../../components/admin/AdminEntityModal'
import toast from 'react-hot-toast'

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend
)

// Sample orders for demo when API returns empty
const SAMPLE_ORDERS = [
  {
    _id: '1',
    orderNumber: '#OW-10245',
    customer: { name: 'Demo Customer 01', address: 'Demo Address 01', phone: '' },
    totalAmount: 2450,
    items: [{ name: 'Product A', qty: 2, price: 500 }],
    orderStatus: 'new',
    createdAt: new Date().toISOString()
  },
  {
    _id: '2',
    orderNumber: '#OW-10244',
    customer: { name: 'Demo Customer 02', address: 'Demo Address 02', phone: '' },
    totalAmount: 1850,
    items: [{ name: 'Product B', qty: 1, price: 750 }],
    orderStatus: 'accepted',
    createdAt: new Date(Date.now() - 3600000).toISOString()
  },
  {
    _id: '3',
    orderNumber: '#OW-10243',
    customer: { name: 'Demo Customer 03', address: 'Demo Address 03', phone: '' },
    totalAmount: 3400,
    items: [{ name: 'Product C', qty: 3, price: 700 }],
    orderStatus: 'out for delivery',
    createdAt: new Date(Date.now() - 7200000).toISOString()
  },
  {
    _id: '4',
    orderNumber: '#OW-10242',
    customer: { name: 'Demo Customer 04', address: 'Demo Address 04', phone: '' },
    totalAmount: 1200,
    items: [{ name: 'Product D', qty: 1, price: 1200 }],
    orderStatus: 'pending',
    createdAt: new Date(Date.now() - 10800000).toISOString()
  },
  {
    _id: '5',
    orderNumber: '#OW-10241',
    customer: { name: 'Demo Customer 05', address: 'Demo Address 05', phone: '' },
    totalAmount: 5600,
    items: [{ name: 'Product E', qty: 4, price: 1400 }],
    orderStatus: 'delivered',
    createdAt: new Date(Date.now() - 14400000).toISOString()
  }
]

const RupeeIcon = ({ className = '' }) => <span className={`inline-flex items-center justify-center font-bold ${className}`}>₹</span>

const Dashboard = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [assignedOrders, setAssignedOrders] = useState([])
  const [todayOrders, setTodayOrders] = useState([])
  const [trendData, setTrendData] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isOnline, setIsOnline] = useState(true)
  const [error, setError] = useState(null)
  const [expandedChart, setExpandedChart] = useState(null)
  const [deliveryPartner, setDeliveryPartner] = useState({
    name: 'Demo Delivery Partner',
    photo: null
  })
  const [useSampleData, setUseSampleData] = useState(false)

  // Prepare chart data using useMemo hooks
  const chartLabels = useMemo(() => {
    if (!trendData || trendData.length === 0) {
      return ['No Data']
    }
    return trendData.map(item => {
      const date = new Date(item.date)
      if (isNaN(date.getTime())) return item.date || 'N/A'
      return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
    })
  }, [trendData])

  const ordersChartData = useMemo(() => {
    const hasData = trendData && trendData.length > 0
    return {
      labels: hasData ? chartLabels : ['No Data'],
      datasets: [{
        label: 'Orders',
        data: hasData ? trendData.map(item => item.orders || 0) : [0],
        backgroundColor: 'rgba(139, 92, 246, 0.72)',
        borderRadius: 6,
        borderColor: '#8B5CF6',
        borderWidth: 1
      }]
    }
  }, [chartLabels, trendData])

  const revenueChartData = useMemo(() => {
    const hasData = trendData && trendData.length > 0
    return {
      labels: hasData ? chartLabels : ['No Data'],
      datasets: [{
        label: 'Revenue (₹)',
        data: hasData ? trendData.map(item => item.revenue || 0) : [0],
        borderColor: '#10B981',
        backgroundColor: 'rgba(16, 185, 129, 0.14)',
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointHoverRadius: 6,
        pointBackgroundColor: '#10B981'
      }]
    }
  }, [chartLabels, trendData])

  // Chart options
  const ordersOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context) => `Orders: ${context.parsed.y || 0}`
        }
      }
    },
    scales: {
      x: { grid: { display: false } },
      y: { 
        beginAtZero: true, 
        ticks: { precision: 0 },
        grid: { color: 'rgba(0,0,0,0.05)' }
      }
    }
  }), [])

  const revenueOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context) => `Revenue: ${formatCurrency(context.parsed.y || 0)}`
        }
      }
    },
    scales: {
      x: { grid: { display: false } },
      y: { 
        beginAtZero: true,
        ticks: { callback: (value) => formatCompactCurrency(value) },
        grid: { color: 'rgba(0,0,0,0.05)' }
      }
    }
  }), [])

  const fetchData = async (showLoading = true) => {
    if (showLoading) {
      setIsLoading(true)
    } else {
      setIsRefreshing(true)
    }
    setError(null)

    try {
      console.log('Fetching delivery data...')
      
      let profileData = null
      let ordersData = null

      // Fetch profile data
      try {
        const profileRes = await deliveryService.getProfile()
        console.log('Profile API Response:', profileRes)
        profileData = profileRes.data
        console.log('Profile data fetched:', profileData)
      } catch (profileError) {
        console.error('Profile fetch error:', profileError)
        toast.error('Could not fetch profile.')
      }

      // Fetch orders data
      try {
        const ordersRes = await deliveryService.getAssignedOrders()
        console.log('Orders API Response:', ordersRes)
        ordersData = ordersRes.data
        console.log('Orders data fetched:', ordersData)
      } catch (ordersError) {
        console.error('Orders fetch error:', ordersError)
        toast.error('Could not fetch orders.')
        ordersData = []
      }

      // Process the data
      let finalStats = {
        assignedOrders: 0,
        pendingDeliveries: 0,
        completedToday: 0,
        totalCollections: 0,
        receivableAmount: 0
      }
      let finalProfile = {
        name: 'Delivery Partner',
        photo: null
      }
      let finalOrders = []
      let finalTrend = []

      // If we have profile data, extract stats
      if (profileData) {
        const profileStats = profileData.stats || {}
        finalStats = {
          assignedOrders: profileStats.assignedOrders || profileStats.totalAssigned || profileStats.totalDeliveries || 0,
          pendingDeliveries: profileStats.pendingDeliveries || profileStats.pending || 0,
          completedToday: profileStats.completedToday || profileStats.todayCompleted || profileStats.totalDeliveries || 0,
          totalCollections: profileStats.totalCollections || profileStats.collections || 0,
          receivableAmount: profileStats.receivableAmount || 0
        }
        
        finalProfile = {
          name: profileData.name || profileData.profile?.name || 'Delivery Partner',
          photo: profileData.photo || profileData.profile?.photo || null
        }
        
        console.log('Processed stats from profile:', finalStats)
      }

      // Check if we have orders data
      let hasOrders = false
      if (ordersData && Array.isArray(ordersData) && ordersData.length > 0) {
        finalOrders = ordersData
        hasOrders = true
        console.log('Using orders from API:', finalOrders.length)
      } else if (ordersData && ordersData.data && Array.isArray(ordersData.data) && ordersData.data.length > 0) {
        finalOrders = ordersData.data
        hasOrders = true
        console.log('Using nested orders from API:', finalOrders.length)
      } else {
        // If no orders from API, check if we should use sample data
        console.log('No orders from API. Checking if sample data should be used...')
        
        // If we have assigned orders count but no orders data, use sample data
        if (finalStats.assignedOrders > 0) {
          console.log('Using sample orders data because API returned empty but stats show assigned orders')
          finalOrders = SAMPLE_ORDERS
          setUseSampleData(true)
        } else {
          // Show empty state
          console.log('No orders available')
          finalOrders = []
        }
      }

      // Generate trend data from orders
      if (finalOrders.length > 0) {
        finalTrend = generateTrendFromOrders(finalOrders)
        console.log('Generated trend data from orders:', finalTrend.length)
      } else {
        // Generate sample trend data
        finalTrend = generateSampleTrendData()
        console.log('Using sample trend data')
      }

      // Update stats based on actual orders if we have them
      if (finalOrders.length > 0 && !profileData) {
        const pending = finalOrders.filter(o => o.orderStatus !== 'delivered' && o.orderStatus !== 'completed').length
        const completed = finalOrders.filter(o => o.orderStatus === 'delivered' || o.orderStatus === 'completed').length
        const total = finalOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0)
        
        finalStats = {
          ...finalStats,
          assignedOrders: finalOrders.length,
          pendingDeliveries: pending,
          completedToday: completed,
          totalCollections: total
        }
      }

      // Update state with processed data
      setStats(finalStats)
      setAssignedOrders(finalOrders.slice(0, 5))
      setTodayOrders(finalOrders.slice(0, 3))
      setDeliveryPartner(finalProfile)
      setTrendData(finalTrend)

    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      setError(error.message)
      toast.error('Unable to load data. Please refresh or try again later.')
      
      // Fallback with sample data
      setStats({
        assignedOrders: SAMPLE_ORDERS.length,
        pendingDeliveries: SAMPLE_ORDERS.filter(o => o.orderStatus !== 'delivered').length,
        completedToday: SAMPLE_ORDERS.filter(o => o.orderStatus === 'delivered').length,
        totalCollections: SAMPLE_ORDERS.reduce((sum, o) => sum + (o.totalAmount || 0), 0),
        receivableAmount: 0
      })
      setAssignedOrders(SAMPLE_ORDERS.slice(0, 5))
      setTodayOrders(SAMPLE_ORDERS.slice(0, 3))
      setTrendData(generateTrendFromOrders(SAMPLE_ORDERS))
      setDeliveryPartner({
        name: 'Delivery Partner',
        photo: null
      })
      setUseSampleData(true)
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  // Helper function to generate trend data from orders
  const generateTrendFromOrders = (orders) => {
    const last7Days = []
    const today = new Date()
    
    // Create last 7 days
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      
      // Count orders for this date
      const dayOrders = orders.filter(order => {
        const orderDate = new Date(order.createdAt || order.date || order.orderDate || order.updatedAt)
        if (isNaN(orderDate.getTime())) return false
        return orderDate.toISOString().split('T')[0] === dateStr
      })
      
      const totalRevenue = dayOrders.reduce((sum, order) => sum + (order.totalAmount || order.amount || order.total || 0), 0)
      
      last7Days.push({
        date: dateStr,
        orders: dayOrders.length,
        revenue: totalRevenue
      })
    }
    
    return last7Days
  }

  // Helper function to generate sample trend data
  const generateSampleTrendData = () => {
    const last7Days = []
    const today = new Date()
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      
      // Random but realistic looking data
      const randomOrders = Math.floor(Math.random() * 8) + 2
      const randomRevenue = randomOrders * (Math.floor(Math.random() * 500) + 300)
      
      last7Days.push({
        date: dateStr,
        orders: randomOrders,
        revenue: randomRevenue
      })
    }
    
    return last7Days
  }

  useEffect(() => {
    fetchData(true)
  }, [])

  const handleRefresh = () => {
    fetchData(false)
  }

  // NOW we can have conditional returns after all hooks are called
  if (isLoading) {
    return <Loader />
  }

  // Status badge color mapping
  const getStatusBadge = (status) => {
    const statusMap = {
      'new': 'bg-blue-50 text-blue-700',
      'accepted': 'bg-purple-50 text-purple-700',
      'out for delivery': 'bg-yellow-50 text-yellow-700',
      'delivered': 'bg-green-50 text-green-700',
      'rejected': 'bg-red-50 text-red-700',
      'pending': 'bg-orange-50 text-orange-700',
      'completed': 'bg-green-50 text-green-700'
    }
    return statusMap[status?.toLowerCase()] || 'bg-gray-50 text-gray-700'
  }

  // Pretty status formatter
  const pretty = (value = '') => {
    if (!value) return 'New'
    return value.replaceAll('_', ' ').replace(/\b\w/g, (char) => char.toUpperCase())
  }

  // Quick Action Items
  const quickActions = [
    { 
      icon: FiPackage, 
      label: 'Assigned Orders', 
      value: stats?.assignedOrders || 0,
      note: 'Orders ready for pickup',
      path: '/delivery/orders',
      color: 'bg-indigo-50 text-indigo-600'
    },
    { 
      icon: FiClock, 
      label: 'Pending Deliveries', 
      value: stats?.pendingDeliveries || 0,
      note: 'Out for delivery',
      path: '/delivery/pending',
      color: 'bg-amber-50 text-amber-600'
    },
    { 
      icon: FiAlertCircle, 
      label: 'Receivable Amount', 
      value: formatCurrency(stats?.receivableAmount || 0),
      note: `${stats?.pendingDeliveries || 0} orders pending payment`,
      path: '/delivery/pending?receivable=true',
      color: 'bg-red-50 text-red-600'
    }
  ]

  // Today's performance metrics
  const performance = {
    delivered: stats?.completedToday || 0,
    total: stats?.assignedOrders || 0,
    collection: stats?.totalCollections || 0,
    successRate: stats?.assignedOrders > 0 ? Math.round((stats.completedToday || 0) / stats.assignedOrders * 100) : 0
  }

  return (
    <div className="space-y-5 pb-2">
      {/* Header with greeting and actions */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="h-12 w-12 rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white font-bold text-lg">
              {deliveryPartner.photo ? (
                <img src={deliveryPartner.photo} alt="Profile" className="h-full w-full rounded-full object-cover" />
              ) : (
                deliveryPartner.name?.charAt(0) || 'D'
              )}
            </div>
            <div className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ${isOnline ? 'bg-emerald-500' : 'bg-gray-400'}`} />
          </div>
          <div>
            <h2 className="text-2xl font-bold">
              Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'}, {deliveryPartner.name?.split(' ')[0] || 'Partner'}
            </h2>
            <div className="flex items-center gap-2 mt-0.5">
              <button 
                onClick={() => setIsOnline(!isOnline)}
                className={`text-xs font-medium px-3 py-0.5 rounded-full transition-all ${
                  isOnline 
                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' 
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {isOnline ? '● Online' : '○ Offline'}
              </button>
              <span className="text-xs text-secondary">•</span>
              <span className="text-xs text-secondary">{stats?.completedToday || 0} deliveries today</span>
              <button 
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="ml-2 p-1 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
                title="Refresh data"
              >
                <FiRefreshCw className={`h-4 w-4 text-secondary ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
              {useSampleData && (
                <span className="ml-2 text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                  Demo Mode
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button className="relative rounded-lg border border-border bg-white p-2 hover:bg-cream">
            <FiBell className="h-5 w-5 text-secondary" />
            <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-red-500 text-[10px] font-medium text-white flex items-center justify-center">
              3
            </span>
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FiAlertCircle className="h-5 w-5 text-red-500" />
            <span className="text-sm text-red-700">{error}</span>
          </div>
          <button 
            onClick={handleRefresh}
            className="text-sm font-medium text-red-600 hover:text-red-800"
          >
            Retry
          </button>
        </div>
      )}

      {/* Demo Mode Banner */}
      {useSampleData && (
        <div className="rounded-lg bg-blue-50 border border-blue-200 p-3">
          <p className="text-sm text-blue-700 flex items-center gap-2">
            <FiAlertCircle className="h-4 w-4" />
            Showing sample orders. Connect to backend for real data.
          </p>
        </div>
      )}

      {/* Row 1: Core Stats */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard 
          icon={FiPackage} 
          label="Assigned Orders" 
          value={stats?.assignedOrders || 0} 
          note="Orders ready for pickup" 
        />
        <StatCard 
          icon={FiClock} 
          label="Pending Delivery" 
          value={stats?.pendingDeliveries || 0} 
          note="Out for delivery" 
        />
        <StatCard 
          icon={FiCheckCircle} 
          label="Completed Today" 
          value={stats?.completedToday || 0} 
          note="Successfully delivered" 
        />
        <StatCard 
          icon={RupeeIcon} 
          label="Amount Collected" 
          value={formatCurrency(stats?.totalCollections || 0)} 
          note="Today's collections" 
        />
      </div>

      {/* Row 2: Quick Actions */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <div>
            <h3 className="font-semibold">Quick Actions</h3>
            <p className="text-xs text-secondary">Open the related page with its filter already applied.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {quickActions.map((action, index) => (
            <QuickAction
              key={index}
              icon={action.icon}
              label={action.label}
              value={action.value}
              note={action.note}
              onClick={() => navigate(action.path)}
              color={action.color}
            />
          ))}
        </div>
      </section>

      {/* Row 3: Charts - Orders & Revenue */}
      <section>
        <div className="mb-2">
          <h3 className="font-semibold">Orders & Revenue Trends</h3>
          <p className="text-xs text-secondary">
            {trendData && trendData.length > 0 
              ? `Last ${trendData.length} days performance` 
              : 'No data available'}
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <ChartCard 
            title="Orders Trend" 
            subtitle={trendData && trendData.length > 0 ? `${trendData.length} days` : 'No data'}
            onExpand={() => setExpandedChart('orders')}
          >
            <Bar data={ordersChartData} options={ordersOptions} />
          </ChartCard>
          <ChartCard 
            title="Revenue Trend" 
            subtitle={trendData && trendData.length > 0 ? `${trendData.length} days` : 'No data'}
            onExpand={() => setExpandedChart('revenue')}
          >
            <Line data={revenueChartData} options={revenueOptions} />
          </ChartCard>
        </div>
      </section>

      {/* Row 4: Today's Performance & Recent Orders */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Performance Card */}
        <div className="rounded-xl border border-border bg-white p-4 shadow-soft xl:col-span-1">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="font-semibold flex items-center gap-2">
              <FiTrendingUp className="h-4 w-4 text-primary" />
              Today's Performance
            </h3>
            <span className="text-xs text-secondary">Updated just now</span>
          </div>
          <div className="mt-3 space-y-3">
            <div className="flex items-center justify-between rounded-lg bg-cream-light p-3">
              <span className="text-sm text-secondary">Orders Delivered</span>
              <span className="text-lg font-bold text-dark">{performance.delivered}/{performance.total || 0}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-cream-light p-3">
              <span className="text-sm text-secondary">Collection</span>
              <span className="text-lg font-bold text-emerald-600">{formatCurrency(performance.collection)}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-cream-light p-3">
              <span className="text-sm text-secondary">Success Rate</span>
              <span className="text-lg font-bold text-indigo-600">{performance.successRate}%</span>
            </div>
          </div>
        </div>

        {/* Recent Orders List */}
        <div className="rounded-xl border border-border bg-white shadow-soft xl:col-span-2">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div>
              <h3 className="font-semibold flex items-center gap-2">
                <FiTruck className="h-4 w-4 text-primary" />
                Recent Assigned Orders
              </h3>
              <p className="text-xs text-secondary">Latest {assignedOrders.length} orders</p>
            </div>
            <Link to="/delivery/orders" className="text-sm font-semibold text-primary hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-border">
            {assignedOrders.length > 0 ? (
              assignedOrders.map(order => (
                <Link
                  key={order._id || Math.random()}
                  to={`/delivery/orders/${order._id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-cream-light transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">{order.orderNumber || '#OW-10245'}</p>
                      <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold ${getStatusBadge(order.orderStatus)}`}>
                        {pretty(order.orderStatus)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-0.5">
                      <p className="text-xs text-secondary flex items-center gap-1">
                        <FiUser className="h-3 w-3" />
                        {order.customer?.name || 'Customer'}
                      </p>
                      <span className="text-xs text-border">•</span>
                      <p className="text-xs text-secondary flex items-center gap-1">
                        <FiMapPin className="h-3 w-3" />
                        {order.customer?.address || 'Address'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">{formatCurrency(order.totalAmount || 0)}</p>
                    <p className="text-xs text-secondary">{order.items?.length || 0} items</p>
                  </div>
                </Link>
              ))
            ) : (
              <div className="px-4 py-10 text-center text-sm text-secondary">
                <FiPackage className="mx-auto h-8 w-8 text-gray-300 mb-2" />
                No assigned orders
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 5: Today's Orders Table */}
      <section className="overflow-hidden rounded-xl border border-border bg-white shadow-soft">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div>
            <h3 className="font-semibold">Today's Orders</h3>
            <p className="text-xs text-secondary">{todayOrders.length || 0} orders today</p>
          </div>
          <Link to="/delivery/orders" className="text-sm font-semibold text-primary hover:underline">
            View all
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-cream-light text-left text-xs uppercase tracking-wide text-secondary">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Items</th>
              </tr>
            </thead>
            <tbody>
              {todayOrders.length > 0 ? (
                todayOrders.map((order) => (
                  <tr 
                    key={order._id || Math.random()} 
                    onClick={() => navigate(`/delivery/orders/${order._id}`)}
                    className="cursor-pointer border-t border-border hover:bg-cream-light transition-colors"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-semibold">
                      {order.orderNumber || '#OW-10245'}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{order.customer?.name || 'Customer'}</p>
                      <p className="text-xs text-secondary">{order.customer?.phone || ''}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold">
                      {formatCurrency(order.totalAmount || 0)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-semibold ${getStatusBadge(order.orderStatus)}`}>
                        {pretty(order.orderStatus)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-secondary">
                      {order.items?.length || 0} items
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="px-4 py-8 text-center text-secondary">
                    No orders today
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Expanded Chart Modal */}
      <AdminEntityModal 
        isOpen={Boolean(expandedChart)} 
        onClose={() => setExpandedChart(null)} 
        title={expandedChart === 'orders' ? 'Orders Trend - Full View' : 'Revenue Trend - Full View'} 
        size="2xl"
      >
        <div className="h-[65vh] min-h-[420px]">
          {expandedChart === 'orders' && (
            <Bar data={ordersChartData} options={{ ...ordersOptions, maintainAspectRatio: false }} />
          )}
          {expandedChart === 'revenue' && (
            <Line data={revenueChartData} options={{ ...revenueOptions, maintainAspectRatio: false }} />
          )}
        </div>
      </AdminEntityModal>

      {/* Mobile Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 border-t border-border bg-white md:hidden z-50">
        <div className="flex items-center justify-around py-2">
          <Link to="/delivery/dashboard" className="flex flex-col items-center gap-0.5 text-primary">
            <FiHome className="h-5 w-5" />
            <span className="text-[10px] font-medium">Home</span>
          </Link>
          <Link to="/delivery/orders" className="flex flex-col items-center gap-0.5 text-secondary hover:text-dark">
            <FiList className="h-5 w-5" />
            <span className="text-[10px] font-medium">Orders</span>
          </Link>
          <Link to="/delivery/walkin" className="flex flex-col items-center gap-0.5 text-secondary hover:text-dark">
            <FiPlusCircle className="h-5 w-5" />
            <span className="text-[10px] font-medium">New</span>
          </Link>
          <Link to="/delivery/completed" className="flex flex-col items-center gap-0.5 text-secondary hover:text-dark">
            <FiFileText className="h-5 w-5" />
            <span className="text-[10px] font-medium">History</span>
          </Link>
          <Link to="/delivery/profile" className="flex flex-col items-center gap-0.5 text-secondary hover:text-dark">
            <FiSettings className="h-5 w-5" />
            <span className="text-[10px] font-medium">Profile</span>
          </Link>
        </div>
      </div>
      <div className="h-20 md:h-0" />
    </div>
  )
}

// Helper Components
const StatCard = ({ icon: Icon, label, value, note }) => (
  <div className="rounded-xl border border-border bg-white p-4 shadow-soft">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-secondary">{label}</p>
        <p className="mt-2 text-2xl font-bold text-dark">{value}</p>
      </div>
      <div className="rounded-xl bg-cream p-3 text-primary">
        <Icon className="h-5 w-5" />
      </div>
    </div>
    <p className="mt-2 text-xs text-secondary">{note}</p>
  </div>
)

const QuickAction = ({ icon: Icon, label, value, note, onClick, color }) => (
  <button 
    onClick={onClick} 
    className="group rounded-xl border border-border bg-white p-4 text-left shadow-soft transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md w-full"
  >
    <div className="flex items-center justify-between gap-3">
      <div className={`rounded-xl p-3 ${color}`}>
        <Icon className="h-5 w-5" />
      </div>
      <span className="text-xs font-semibold text-primary group-hover:underline">Open filtered page →</span>
    </div>
    <p className="mt-3 text-sm font-semibold text-secondary">{label}</p>
    <p className="mt-1 text-2xl font-bold">{value}</p>
    <p className="mt-1 text-xs text-secondary">{note}</p>
  </button>
)

const ChartCard = ({ title, subtitle, onExpand, children }) => (
  <div className="rounded-xl border border-border bg-white p-4 shadow-soft">
    <div className="mb-3 flex items-start justify-between gap-3">
      <div>
        <h4 className="font-semibold">{title}</h4>
        <p className="text-xs text-secondary">{subtitle}</p>
      </div>
      <button 
        onClick={onExpand} 
        title="Full view" 
        className="rounded-lg border border-border p-2 text-secondary hover:bg-cream hover:text-primary transition-colors"
      >
        <FiMaximize2 className="h-4 w-4" />
      </button>
    </div>
    <div className="h-72">
      {children}
    </div>
  </div>
)

export default Dashboard