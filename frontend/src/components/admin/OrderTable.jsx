import { useState } from 'react'
import { FiEye } from 'react-icons/fi'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import Modal from '../common/Modal'

const OrderTable = ({ orders }) => {
  const [selectedOrder, setSelectedOrder] = useState(null)

  const getStatusColor = (status) => {
    switch (status) {
      case 'delivered':
        return 'bg-green-100 text-green-600'
      case 'cancelled':
        return 'bg-red-100 text-red-600'
      case 'out_for_delivery':
        return 'bg-blue-100 text-blue-600'
      default:
        return 'bg-yellow-100 text-yellow-600'
    }
  }

  return (
    <>
      <div className="bg-white rounded-xl shadow-soft border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-cream">
              <tr className="text-left text-sm text-secondary">
                <th className="px-6 py-3">Order ID</th>
                <th className="px-6 py-3">Customer</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(order => (
                <tr key={order._id} className="border-t border-border hover:bg-cream-light">
                  <td className="px-6 py-4 text-sm font-medium">{order.orderNumber}</td>
                  <td className="px-6 py-4">
                    <p className="text-sm font-medium">{order.customer?.name}</p>
                    <p className="text-xs text-secondary">{order.customer?.phone}</p>
                  </td>
                  <td className="px-6 py-4 text-sm font-semibold">{formatCurrency(order.totalAmount)}</td>
                  <td className="px-6 py-4">
                    <span className={`text-xs px-2 py-1 rounded-full capitalize ${getStatusColor(order.orderStatus)}`}>
                      {order.orderStatus}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">{formatDate(order.createdAt)}</td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => setSelectedOrder(order)}
                      className="p-2 text-secondary hover:text-primary"
                    >
                      <FiEye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={!!selectedOrder}
        onClose={() => setSelectedOrder(null)}
        title={`Order Details - ${selectedOrder?.orderNumber}`}
        size="lg"
      >
        {selectedOrder && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-secondary">Customer</p>
                <p className="font-medium">{selectedOrder.customer?.name}</p>
                <p className="text-sm">{selectedOrder.customer?.phone}</p>
              </div>
              <div>
                <p className="text-sm text-secondary">Total Amount</p>
                <p className="font-semibold">{formatCurrency(selectedOrder.totalAmount)}</p>
              </div>
            </div>

            <div>
              <p className="text-sm text-secondary mb-2">Items</p>
              {selectedOrder.items.map((item, index) => (
                <div key={index} className="flex justify-between text-sm py-2 border-b border-border">
                  <span>{item.name} x {item.quantity}</span>
                  <span>{formatCurrency(item.totalPrice)}</span>
                </div>
              ))}
            </div>

            <div>
              <p className="text-sm text-secondary mb-2">Delivery Address</p>
              <p className="text-sm">{selectedOrder.shippingAddress?.addressLine1}</p>
              <p className="text-sm">{selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state}</p>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}

export default OrderTable