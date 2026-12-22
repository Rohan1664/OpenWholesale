import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { FiCheckCircle, FiPackage } from 'react-icons/fi'
import deliveryService from '../../services/deliveryService'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import Loader from '../../components/common/Loader'
import toast from 'react-hot-toast'

const CompletedDeliveries = () => {
  const { t } = useTranslation()
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchCompletedOrders()
  }, [])

  const fetchCompletedOrders = async () => {
    try {
      const response = await deliveryService.getCompletedOrders()
      setOrders(response.data)
    } catch (error) {
      console.error('Error fetching completed orders:', error)
      toast.error(error?.response?.data?.message || error?.message || 'Unable to load data. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return <Loader />
  }

  const totalEarnings = orders.reduce((sum, order) => sum + order.totalAmount, 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Completed Deliveries</h2>
        <div className="text-right">
          <p className="text-sm text-secondary">Total Earnings</p>
          <p className="text-xl font-bold text-green-600">{formatCurrency(totalEarnings)}</p>
        </div>
      </div>

      {orders.length > 0 ? (
        <div className="space-y-4">
          {orders.map(order => (
            <div key={order._id} className="bg-white rounded-xl shadow-soft p-6 border border-border">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <FiCheckCircle className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="font-semibold">{order.orderNumber}</p>
                    <p className="text-sm text-secondary">{order.customer?.name}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatCurrency(order.totalAmount)}</p>
                  <p className="text-sm text-secondary">{formatDate(order.deliveredAt)}</p>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-border flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    order.paymentStatus === 'fully_paid' ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'
                  }`}>
                    {order.paymentStatus}
                  </span>
                </div>
                <span className="text-sm text-secondary">
                  {order.items.length} items
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <FiPackage className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-secondary">No completed deliveries yet</p>
        </div>
      )}
    </div>
  )
}

export default CompletedDeliveries
