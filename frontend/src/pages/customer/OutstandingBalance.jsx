import { useEffect, useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  FiAlertCircle, 
  FiCheckCircle, 
  FiClock,
  FiDollarSign,
  FiCalendar,
  FiRefreshCw,
  FiArrowRight,
  FiCreditCard,
  FiTrendingUp,
  FiSearch,
  FiFilter,
  FiChevronDown
} from 'react-icons/fi'
import paymentService from '../../services/paymentService'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate, formatDateTime } from '../../utils/formatDate'
import Loader from '../../components/common/Loader'
import toast from 'react-hot-toast'

// Animation variants
const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } }
}

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1
    }
  }
}

const CreditsBalance = () => {
  const { t } = useTranslation()
  const [payments, setPayments] = useState([])
  const [filteredPayments, setFilteredPayments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [totalCredits, setTotalCredits] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [sortBy, setSortBy] = useState('newest')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setIsLoading(true)
    try {
      const response = await paymentService.getMyPayments()
      const orders = response.data.orders || []
      const outstandingOrders = orders.filter(order => order.remainingAmount > 0)
      setPayments(outstandingOrders)
      setTotalCredits(outstandingOrders.reduce((sum, order) => sum + order.remainingAmount, 0))
    } catch (error) {
      console.error('Error fetching payments:', error)
      toast.error(error?.response?.data?.message || error?.message || 'Unable to load data. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await fetchData()
    setIsRefreshing(false)
  }

  // Filter and sort orders
  useMemo(() => {
    let result = [...payments]

    // Search filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase()
      result = result.filter(order =>
        order.orderNumber?.toLowerCase().includes(term)
      )
    }

    // Status filter
    if (filterStatus !== 'all') {
      result = result.filter(order =>
        order.paymentStatus?.toLowerCase() === filterStatus.toLowerCase()
      )
    }

    // Sort
    switch (sortBy) {
      case 'newest':
        result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        break
      case 'oldest':
        result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
        break
      case 'highest':
        result.sort((a, b) => (b.remainingAmount || 0) - (a.remainingAmount || 0))
        break
      case 'lowest':
        result.sort((a, b) => (a.remainingAmount || 0) - (b.remainingAmount || 0))
        break
      default:
        break
    }

    setFilteredPayments(result)
  }, [payments, searchTerm, filterStatus, sortBy])

  const getStatusInfo = (status) => {
    const map = {
      'partially_paid': { 
        label: 'Partially Paid', 
        icon: FiClock, 
        color: 'text-yellow-600',
        bg: 'bg-yellow-50',
        border: 'border-yellow-200'
      },
      'pending': { 
        label: 'Pending', 
        icon: FiAlertCircle, 
        color: 'text-red-600',
        bg: 'bg-red-50',
        border: 'border-red-200'
      }
    }
    return map[status] || map['pending']
  }

  const pretty = (value) => {
    if (!value) return 'N/A'
    return value.replaceAll('_', ' ').replace(/\b\w/g, char => char.toUpperCase())
  }

  if (isLoading) {
    return <Loader />
  }

  return (
    <div className="container-custom py-6 sm:py-8 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-dark flex items-center gap-2">
            <FiDollarSign className="text-orange-500" />
            Credits
          </h1>
          <p className="text-sm text-gray-500">
            {filteredPayments.length} pending payments
          </p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors disabled:opacity-50"
        >
          <FiRefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Total Credits Banner */}
      {totalCredits > 0 ? (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-orange-50 to-red-50 border border-orange-200 rounded-2xl p-6 mb-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-orange-100 rounded-full">
                <FiAlertCircle className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-orange-700 font-medium">Total Credits</p>
                <p className="text-3xl font-bold text-orange-600">{formatCurrency(totalCredits)}</p>
                <p className="text-sm text-orange-600 mt-1">
                  You have {payments.length} pending payment{payments.length > 1 ? 's' : ''}
                </p>
              </div>
            </div>
            <button className="px-6 py-2.5 bg-orange-600 text-white rounded-xl hover:bg-orange-700 transition-colors font-medium text-sm whitespace-nowrap">
              Pay All Now
            </button>
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-green-50 border border-green-200 rounded-2xl p-6 mb-6 text-center"
        >
          <div className="flex flex-col items-center gap-2">
            <div className="p-3 bg-green-100 rounded-full">
              <FiCheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <p className="text-lg font-semibold text-green-700">No Credits</p>
            <p className="text-sm text-green-600">All your payments are up to date! 🎉</p>
          </div>
        </motion.div>
      )}

      {/* Search & Filters */}
      {payments.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Search by order number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white pl-9 pr-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
            />
          </div>
          <div className="flex gap-2">
            <div className="relative">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="appearance-none rounded-xl border border-gray-200 bg-white px-3 py-2.5 pr-8 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
              >
                <option value="all">All Status</option>
                <option value="partially_paid">Partially Paid</option>
                <option value="pending">Pending</option>
              </select>
              <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4 pointer-events-none" />
            </div>
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="appearance-none rounded-xl border border-gray-200 bg-white px-3 py-2.5 pr-8 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="highest">Highest Amount</option>
                <option value="lowest">Lowest Amount</option>
              </select>
              <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4 pointer-events-none" />
            </div>
          </div>
        </div>
      )}

      {/* Payment List */}
      {filteredPayments.length > 0 ? (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="space-y-4"
        >
          <AnimatePresence>
            {filteredPayments.map((order) => {
              const statusInfo = getStatusInfo(order.paymentStatus)
              const StatusIcon = statusInfo.icon
              const isOverdue = order.paymentDueDate && new Date(order.paymentDueDate) < new Date()
              
              return (
                <motion.div
                  key={order._id}
                  variants={fadeInUp}
                  layout
                  className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-full ${statusInfo.bg}`}>
                        <StatusIcon className={`h-5 w-5 ${statusInfo.color}`} />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{order.orderNumber}</p>
                        <p className="text-xs text-gray-500 flex items-center gap-1">
                          <FiCalendar className="h-3 w-3" />
                          {formatDateTime(order.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="font-semibold text-red-600">
                          {formatCurrency(order.remainingAmount)}
                        </p>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusInfo.bg} ${statusInfo.color}`}>
                          {statusInfo.label}
                        </span>
                      </div>
                      <FiArrowRight className="h-4 w-4 text-gray-300" />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-100">
                    <div>
                      <p className="text-xs text-gray-500">Total</p>
                      <p className="font-semibold text-sm">{formatCurrency(order.totalAmount)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Paid</p>
                      <p className="font-semibold text-sm text-green-600">{formatCurrency(order.paidAmount)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Remaining</p>
                      <p className="font-semibold text-sm text-red-600">{formatCurrency(order.remainingAmount)}</p>
                    </div>
                  </div>

                  {order.paymentDueDate && (
                    <div className={`mt-3 flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg ${
                      isOverdue 
                        ? 'bg-red-50 text-red-600' 
                        : 'bg-orange-50 text-orange-600'
                    }`}>
                      <FiClock className="h-3.5 w-3.5" />
                      <span>
                        {isOverdue ? 'OVERDUE! ' : 'Due by '}
                        {formatDate(order.paymentDueDate)}
                      </span>
                    </div>
                  )}

                  <button className="mt-3 w-full py-2.5 text-sm font-medium text-white bg-orange-600 rounded-xl hover:bg-orange-700 transition-colors">
                    Pay Now - {formatCurrency(order.remainingAmount)}
                  </button>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </motion.div>
      ) : (
        payments.length === 0 ? null : (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16 bg-white rounded-2xl border border-gray-100"
          >
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FiSearch className="h-8 w-8 text-gray-300" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">No matching results</h3>
            <p className="text-sm text-gray-500 mt-1">Try adjusting your search or filters</p>
            {(searchTerm || filterStatus !== 'all') && (
              <button
                onClick={() => {
                  setSearchTerm('')
                  setFilterStatus('all')
                }}
                className="mt-4 text-primary hover:underline text-sm font-medium"
              >
                Clear filters
              </button>
            )}
          </motion.div>
        )
      )}
    </div>
  )
}

export default CreditsBalance