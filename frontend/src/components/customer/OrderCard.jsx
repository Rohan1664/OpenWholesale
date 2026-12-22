import { Link } from 'react-router-dom'
import { FiPackage, FiChevronRight } from 'react-icons/fi'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'

const OrderCard = ({ order }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case 'delivered':
        return 'bg-green-100 text-green-600'
      case 'cancelled':
        return 'bg-red-100 text-red-600'
      case 'returned':
        return 'bg-gray-100 text-gray-600'
      case 'refunded':
        return 'bg-purple-100 text-purple-600'
      default:
        return 'bg-yellow-100 text-yellow-600'
    }
  }

  const getPaymentStatusColor = (status) => {
    switch (status) {
      case 'fully_paid':
        return 'bg-green-100 text-green-600'
      case 'partially_paid':
        return 'bg-yellow-100 text-yellow-600'
      default:
        return 'bg-red-100 text-red-600'
    }
  }

  return (
    <Link
      to={`/orders/${order._id}`}
      className="card p-6 hover:shadow-medium transition-shadow"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-cream rounded-lg flex items-center justify-center">
            <FiPackage className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="font-semibold">{order.orderNumber}</p>
            <p className="text-sm text-secondary">{formatDate(order.createdAt)}</p>
          </div>
        </div>
        <FiChevronRight className="w-5 h-5 text-gray-400" />
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <span className={`text-xs px-2 py-1 rounded-full capitalize ${getStatusColor(order.orderStatus)}`}>
            {order.orderStatus}
          </span>
          <span className={`text-xs px-2 py-1 rounded-full ${getPaymentStatusColor(order.paymentStatus)}`}>
            {order.paymentStatus}
          </span>
        </div>
        <span className="font-bold text-lg">{formatCurrency(order.totalAmount)}</span>
      </div>

      <div className="flex items-center justify-between text-sm text-secondary">
        <span>{order.items.length} items</span>
        <span>{formatCurrency(order.remainingAmount || 0)} to pay</span>
      </div>
    </Link>
  )
}

export default OrderCard