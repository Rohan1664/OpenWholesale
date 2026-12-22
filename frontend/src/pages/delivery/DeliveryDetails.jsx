import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FiMapPin, FiPhone, FiPackage, FiTruck, FiCheck, FiNavigation } from 'react-icons/fi'
import deliveryService from '../../services/deliveryService'
import orderService from '../../services/orderService'
import { formatCurrency } from '../../utils/formatCurrency'
import Loader from '../../components/common/Loader'
import toast from 'react-hot-toast'

const DeliveryDetails = () => {
  const { id } = useParams()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchOrderDetails()
  }, [id])

  const fetchOrderDetails = async () => {
    try {
      const response = await orderService.getOrderById(id)
      setOrder(response.data)
    } catch (error) {
      console.error('Error fetching order details:', error)
      toast.error('Failed to load order details')
    } finally {
      setIsLoading(false)
    }
  }

  const handleStartDelivery = async () => {
    try {
      await deliveryService.startDelivery(id)
      toast.success('Delivery started')
      fetchOrderDetails()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to start delivery')
    }
  }

  const handleCompleteDelivery = async () => {
    try {
      await deliveryService.completeDelivery(id)
      toast.success('Delivery completed')
      navigate('/delivery/orders')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to complete delivery')
    }
  }

  if (isLoading) {
    return <Loader />
  }

  if (!order) {
    return null
  }

  const activeReturnPickup = ['return_requested', 'return_assigned', 'return_picked_up', 'refund_pending', 'refunded'].includes(order.returnFlow?.status)
  const displayAddress = activeReturnPickup && order.returnFlow?.receivingAddress?.addressLine1 ? order.returnFlow.receivingAddress : order.shippingAddress

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">{order.orderNumber}</h2>
        <span className={`text-xs px-3 py-1 rounded-full capitalize ${
          order.orderStatus === 'out_for_delivery' ? 'bg-blue-100 text-blue-600' :
          order.orderStatus === 'picked_up' ? 'bg-yellow-100 text-yellow-600' :
          'bg-green-100 text-green-600'
        }`}>
          {order.orderStatus}
        </span>
      </div>

      <div className="space-y-6">
        {/* Customer Info */}
        <div className="bg-white rounded-xl shadow-soft p-6 border border-border">
          <h3 className="text-lg font-semibold mb-4">{activeReturnPickup ? 'Receiving Address' : 'Customer Details'}</h3>
          <div className="space-y-3">
            <p className="font-medium text-lg">{order.customer?.name}</p>
            <p className="flex items-center text-secondary">
              <FiPhone className="mr-2" /> {order.customer?.phone}
            </p>
            <p className="flex items-start text-secondary">
              <FiMapPin className="mr-2 mt-1" />
              {displayAddress?.addressLine1}, {displayAddress?.addressLine2 && `${displayAddress.addressLine2}, `}
              {displayAddress?.city}, {displayAddress?.state} - {displayAddress?.pincode}
            </p>
            {displayAddress?.landmark && (
              <p className="text-sm text-secondary">Landmark: {displayAddress.landmark}</p>
            )}
          </div>
        </div>

        {/* Order Items */}
        <div className="bg-white rounded-xl shadow-soft p-6 border border-border">
          <h3 className="text-lg font-semibold mb-4">Order Items</h3>
          <div className="space-y-3">
            {order.items.map((item, index) => (
              <div key={index} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div className="flex items-center space-x-3">
                  <img src={item.image || '/placeholder.png'} alt={item.name} className="w-12 h-12 object-cover rounded" />
                  <div>
                    <p className="font-medium text-sm">{item.name}</p>
                    <p className="text-xs text-secondary">{item.quantity} {item.unit}</p>
                  </div>
                </div>
                <span className="font-semibold">{formatCurrency(item.totalPrice)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Payment Info */}
        <div className="bg-white rounded-xl shadow-soft p-6 border border-border">
          <h3 className="text-lg font-semibold mb-4">Payment Details</h3>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-sm text-secondary">Total</p>
              <p className="font-bold text-lg">{formatCurrency(order.totalAmount)}</p>
            </div>
            <div>
              <p className="text-sm text-secondary">Paid</p>
              <p className="font-bold text-green-600">{formatCurrency(order.paidAmount)}</p>
            </div>
            <div>
              <p className="text-sm text-secondary">Remaining</p>
              <p className="font-bold text-red-600">{formatCurrency(order.remainingAmount)}</p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-4">
          {order.orderStatus === 'picked_up' && (
            <button onClick={handleStartDelivery} className="btn-primary flex-1">
              <FiTruck className="inline-block mr-2" />
              Start Delivery
            </button>
          )}
          {order.orderStatus === 'out_for_delivery' && (
            <>
              <a
                href={`https://maps.google.com/?q=${displayAddress?.addressLine1},${displayAddress?.city}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline flex-1"
              >
                <FiNavigation className="inline-block mr-2" />
                Navigate
              </a>
              <a
                href={`tel:${order.customer?.phone}`}
                className="btn-outline flex-1"
              >
                <FiPhone className="inline-block mr-2" />
                Call Customer
              </a>
              <button onClick={handleCompleteDelivery} className="btn-primary flex-1">
                <FiCheck className="inline-block mr-2" />
                Complete Delivery
              </button>
            </>
          )}
        </div>

        {order.orderStatus === 'out_for_delivery' && (
          <button
            onClick={() => navigate(`/delivery/orders/${id}?payment=1`)}
            className="btn-secondary w-full"
          >
            Collect Payment
          </button>
        )}
      </div>
    </div>
  )
}

export default DeliveryDetails
