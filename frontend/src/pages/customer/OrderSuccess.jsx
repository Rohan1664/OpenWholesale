import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FiCheckCircle, FiPackage, FiTruck, FiHome } from 'react-icons/fi'
import { formatCurrency } from '../../utils/formatCurrency'

const OrderSuccess = () => {
  const { id } = useParams()
  const { t } = useTranslation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="container-custom py-16">
      <div className="max-w-2xl mx-auto text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <FiCheckCircle className="w-10 h-10 text-green-600" />
        </div>
        
        <h1 className="text-3xl font-bold text-dark mb-2">
          {t('order.orderPlaced')}
        </h1>
        <p className="text-secondary mb-8">
          Your order has been placed successfully. You will receive a confirmation shortly.
        </p>

        <div className="card p-6 mb-8">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <FiPackage className="w-8 h-8 text-primary mx-auto mb-2" />
              <p className="text-sm text-secondary">Order Placed</p>
              <p className="text-xs text-secondary">Just now</p>
            </div>
            <div>
              <FiTruck className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-secondary">Delivery</p>
              <p className="text-xs text-secondary">In progress</p>
            </div>
            <div>
              <FiHome className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-secondary">Delivered</p>
              <p className="text-xs text-secondary">Pending</p>
            </div>
          </div>
        </div>

        <div className="flex space-x-4 justify-center">
          <Link to={`/orders/${id}`} className="btn-primary">
            Track Order
          </Link>
          <Link to="/shop" className="btn-secondary">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  )
}

export default OrderSuccess