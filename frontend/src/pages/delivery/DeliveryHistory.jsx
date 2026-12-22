// src/pages/delivery/DeliveryHistory.jsx
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { 
  FiFileText, 
  
  FiCalendar,
  FiChevronDown,
  FiPackage,
  FiUser,
  FiCheckCircle,
  FiClock,
  FiArrowRight,
  FiRefreshCw
} from 'react-icons/fi'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDateTime } from '../../utils/formatDate'
import Loader from '../../components/common/Loader'
import toast from 'react-hot-toast'

// Sample delivery history
const SAMPLE_HISTORY = [
  {
    _id: '1',
    orderNumber: '#OW-10235',
    customer: { name: 'Demo Customer 01', address: 'Demo Address 01' },
    totalAmount: 2450,
    orderStatus: 'delivered',
    paymentStatus: 'paid',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    deliveredAt: new Date(Date.now() - 82800000).toISOString()
  },
  {
    _id: '2',
    orderNumber: '#OW-10230',
    customer: { name: 'Demo Customer 02', address: 'Demo Address 02' },
    totalAmount: 1850,
    orderStatus: 'delivered',
    paymentStatus: 'paid',
    createdAt: new Date(Date.now() - 172800000).toISOString(),
    deliveredAt: new Date(Date.now() - 169200000).toISOString()
  },
  {
    _id: '3',
    orderNumber: '#OW-10225',
    customer: { name: 'Demo Customer 03', address: 'Demo Address 03' },
    totalAmount: 3400,
    orderStatus: 'delivered',
    paymentStatus: 'partial',
    createdAt: new Date(Date.now() - 259200000).toISOString(),
    deliveredAt: new Date(Date.now() - 255600000).toISOString()
  }
]

const DeliveryHistory = () => {
  const [history, setHistory] = useState([])
  const [filteredHistory, setFilteredHistory] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterPeriod, setFilterPeriod] = useState('all')
  const [useSampleData, setUseSampleData] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const fetchHistory = async () => {
    setIsLoading(true)
    try {
      // Try to fetch from API
      let historyData = null
      try {
        const response = await deliveryService.getDeliveryHistory?.() || 
                         await deliveryService.getCompletedOrders?.()
        historyData = response?.data || response
      } catch (error) {
        console.log('Using sample history data')
        historyData = SAMPLE_HISTORY
        setUseSampleData(true)
      }

      let finalHistory = []
      if (historyData && Array.isArray(historyData) && historyData.length > 0) {
        finalHistory = historyData
        setUseSampleData(false)
      } else if (historyData && historyData.data && Array.isArray(historyData.data)) {
        finalHistory = historyData.data
        setUseSampleData(false)
      } else {
        finalHistory = SAMPLE_HISTORY
        setUseSampleData(true)
      }

      setHistory(finalHistory)
      setFilteredHistory(finalHistory)
    } catch (error) {
      console.error('Error fetching history:', error)
      setHistory(SAMPLE_HISTORY)
      setFilteredHistory(SAMPLE_HISTORY)
      setUseSampleData(true)
      toast.error('Could not fetch delivery history')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchHistory()
  }, [])

  const handleRefresh = () => {
    setIsRefreshing(true)
    fetchHistory()
    setTimeout(() => setIsRefreshing(false), 1000)
  }

  // Filter history
  useEffect(() => {
    let result = [...history]

    // Search
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase()
      result = result.filter(item =>
        item.orderNumber?.toLowerCase().includes(term) ||
        item.customer?.name?.toLowerCase().includes(term)
      )
    }

    // Period filter
    if (filterPeriod !== 'all') {
      const now = new Date()
      const periods = {
        today: 1,
        week: 7,
        month: 30
      }
      const days = periods[filterPeriod]
      if (days) {
        const cutoff = new Date(now.setDate(now.getDate() - days))
        result = result.filter(item => new Date(item.deliveredAt || item.createdAt) >= cutoff)
      }
    }

    setFilteredHistory(result)
  }, [history, searchTerm, filterPeriod])

  if (isLoading) {
    return <Loader />
  }

  const getStatusBadge = (status) => {
    const map = {
      'delivered': 'bg-green-50 text-green-700',
      'completed': 'bg-green-50 text-green-700',
      'pending': 'bg-yellow-50 text-yellow-700',
      'partial': 'bg-orange-50 text-orange-700',
      'paid': 'bg-green-50 text-green-700'
    }
    return map[status?.toLowerCase()] || 'bg-gray-50 text-gray-700'
  }

  const pretty = (value) => {
    if (!value) return 'N/A'
    return value.replaceAll('_', ' ').replace(/\b\w/g, char => char.toUpperCase())
  }

  return (
    <div className="space-y-5 pb-2">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <FiFileText className="text-primary" />
            Delivery History
          </h2>
          <p className="text-sm text-secondary">
            {filteredHistory.length} completed deliveries
          </p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-white hover:bg-cream transition-colors disabled:opacity-50"
        >
          <FiRefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {useSampleData && (
        <div className="rounded-lg bg-blue-50 border border-blue-200 p-3">
          <p className="text-sm text-blue-700 flex items-center gap-2">
            <FiCheckCircle className="h-4 w-4" />
            Showing sample delivery history. Connect to backend for real data.
          </p>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative flex-1 sm:max-w-xs">
            <input
              type="text"
              placeholder="Search by order or customer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-border bg-white px-4 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="relative">
            <select
              value={filterPeriod}
              onChange={(e) => setFilterPeriod(e.target.value)}
              className="appearance-none rounded-lg border border-border bg-white px-3 py-2 pr-8 text-sm outline-none focus:border-primary"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
            </select>
            <FiChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 text-secondary h-4 w-4 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* History List */}
      {filteredHistory.length > 0 ? (
        <div className="space-y-3">
          {filteredHistory.map((item) => (
            <Link
              key={item._id || Math.random()}
              to={`/delivery/orders/${item._id}`}
              className="block bg-white rounded-xl border border-border p-4 shadow-soft hover:shadow-md transition-all hover:-translate-y-0.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center flex-shrink-0">
                    <FiCheckCircle className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold">{item.orderNumber || '#OW-10245'}</p>
                      <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold ${getStatusBadge(item.paymentStatus)}`}>
                        {pretty(item.paymentStatus)}
                      </span>
                    </div>
                    <p className="text-xs text-secondary flex items-center gap-1">
                      <FiUser className="h-3 w-3" />
                      {item.customer?.name || 'Customer'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 sm:gap-6">
                  <div className="text-right">
                    <p className="text-sm font-semibold">{formatCurrency(item.totalAmount || 0)}</p>
                    <p className="text-xs text-secondary">
                      <FiClock className="h-3 w-3 inline mr-1" />
                      {formatDateTime(item.deliveredAt || item.createdAt)}
                    </p>
                  </div>
                  <FiArrowRight className="h-4 w-4 text-secondary" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-xl border border-border">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <FiFileText className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-700">No Delivery History</h3>
          <p className="text-sm text-secondary mt-1">Complete deliveries to see them here</p>
        </div>
      )}
    </div>
  )
}

export default DeliveryHistory