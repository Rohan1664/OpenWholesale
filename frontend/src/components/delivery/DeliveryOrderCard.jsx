import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FiMapPin, FiPhone, FiPackage, FiChevronRight } from 'react-icons/fi'
import { formatCurrency } from '../../utils/formatCurrency'

const DeliveryOrderCard = ({ order }) => {
  const { t } = useTranslation()

  const getStatusColor = (status) => {
    switch (status) {
      case 'assigned':
        return 'bg-yellow-100 text-yellow-600'
      case 'picked_up':
        return 'bg-blue-100 text-blue-600'
      case 'out_for_delivery':
        return 'bg-purple-100 text-purple-600'
      case 'delivered':
        return 'bg-green-100 text-green-600'
      default:
        return 'bg-gray-100 text-gray-600'
    }
  }

  return (
    <Link
      to={`/delivery/orders/${order._id}`}
      className="block bg-white rounded-xl shadow-soft p-6 border border-border hover:shadow-medium transition-shadow"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-cream rounded-lg flex items-center justify-center">
            <FiPackage className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="font-semibold">{order.orderNumber}</p>
            <p className="text-sm text-secondary">{order.customer?.name}</p>
          </div>
        </div>
        <span className={`text-xs px-2 py-1 rounded-full capitalize ${getStatusColor(order.orderStatus)}`}>
          {order.orderStatus}
        </span>
      </div>

      <div className="space-y-2 mb-4">
        <p className="flex items-center text-sm text-secondary">
          <FiPhone className="mr-2" /> {order.customer?.phone}
        </p>
        <p className="flex items-start text-sm text-secondary">
          <FiMapPin className="mr-2 mt-1" />
          {order.shippingAddress?.addressLine1}, {order.shippingAddress?.city}
        </p>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-lg font-bold">{formatCurrency(order.totalAmount)}</p>
        <FiChevronRight className="w-5 h-5 text-gray-400" />
      </div>
    </Link>
  )
}

export default DeliveryOrderCard