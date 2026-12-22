import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FiMapPin, FiPhone, FiCheck, FiX, FiTruck, FiPackage } from 'react-icons/fi'
import deliveryService from '../../services/deliveryService'
import { formatCurrency } from '../../utils/formatCurrency'
import Loader from '../../components/common/Loader'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import toast from 'react-hot-toast'

const AssignedOrders = () => {
  const { t } = useTranslation()
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [rejectingOrder, setRejectingOrder] = useState(null)
  const [rejectReason, setRejectReason] = useState('')

  useEffect(() => {
    fetchOrders()
  }, [])

  const fetchOrders = async () => {
    setIsLoading(true)
    try {
      const response = await deliveryService.getAssignedOrders()
      setOrders(response.data)
    } catch (error) {
      console.error('Error fetching orders:', error)
      toast.error('Failed to fetch orders')
    } finally {
      setIsLoading(false)
    }
  }

  const handleAccept = async (orderId) => {
    try {
      await deliveryService.acceptOrder(orderId)
      toast.success('Order accepted')
      fetchOrders()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to accept order')
    }
  }

  const handleReject = async () => {
    try {
      await deliveryService.rejectOrder(rejectingOrder._id, rejectReason)
      toast.success('Order rejected')
      setRejectingOrder(null)
      setRejectReason('')
      fetchOrders()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to reject order')
    }
  }

  const handleStartDelivery = async (orderId) => {
    try {
      await deliveryService.startDelivery(orderId)
      toast.success('Delivery started')
      fetchOrders()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to start delivery')
    }
  }

  if (isLoading) {
    return <Loader />
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Assigned Orders</h2>

      {orders.length > 0 ? (
        <div className="space-y-4">
          {orders.map(order => (
            <div key={order._id} className="bg-white rounded-xl shadow-soft p-6 border border-border">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="font-semibold">{order.orderNumber}</p>
                  <p className="text-sm text-secondary">Payment status: {String(order.paymentStatus || 'pending').replaceAll('_', ' ')}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full capitalize ${
                  order.orderStatus === 'out_for_delivery' ? 'bg-blue-100 text-blue-600' :
                  order.orderStatus === 'picked_up' ? 'bg-yellow-100 text-yellow-600' :
                  'bg-green-100 text-green-600'
                }`}>
                  {order.orderStatus}
                </span>
              </div>

              <div className="space-y-2 mb-4">
                <p className="font-medium">{order.customer?.name}</p>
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
                <div className="flex space-x-2">
                  {order.orderStatus === 'assigned' && (
                    <>
                      <button
                        onClick={() => handleAccept(order._id)}
                        className="btn-primary text-sm"
                      >
                        <FiCheck className="inline-block mr-1" /> Accept
                      </button>
                      <button
                        onClick={() => setRejectingOrder(order)}
                        className="btn-outline text-sm text-red-600 border-red-300"
                      >
                        <FiX className="inline-block mr-1" /> Reject
                      </button>
                    </>
                  )}
                  {order.orderStatus === 'picked_up' && (
                    <button
                      onClick={() => handleStartDelivery(order._id)}
                      className="btn-primary text-sm"
                    >
                      <FiTruck className="inline-block mr-1" /> Start Delivery
                    </button>
                  )}
                  {order.orderStatus === 'out_for_delivery' && (
                    <Link
                      to={`/delivery/orders/${order._id}?payment=1`}
                      className="btn-primary text-sm"
                    >
                      Complete Delivery
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <FiPackage className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-secondary">No assigned orders</p>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!rejectingOrder}
        onClose={() => {
          setRejectingOrder(null)
          setRejectReason('')
        }}
        onConfirm={handleReject}
        title="Reject Order"
        message={
          <div>
            <p className="mb-3">Are you sure you want to reject this order?</p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter rejection reason"
              className="input-field"
              rows="3"
            />
          </div>
        }
        confirmText="Reject Order"
      />
    </div>
  )
}

export default AssignedOrders
