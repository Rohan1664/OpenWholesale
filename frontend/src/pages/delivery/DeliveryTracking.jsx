// src/pages/delivery/DeliveryTracking.jsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { 
  FiMapPin, 
  FiNavigation, 
  FiPackage, 
  FiUser,
  FiPhone,
  FiCheckCircle,
  FiClock,
  FiArrowRight,
  FiRefreshCw
} from 'react-icons/fi'
import { formatCurrency } from '../../utils/formatCurrency'

// Sample tracking data
const SAMPLE_TRACKING = {
  _id: '1',
  orderNumber: '#OW-10245',
  customer: { name: 'Demo Customer 01', phone: '', address: 'Demo Address 01' },
  totalAmount: 2450,
  status: 'out for delivery',
  currentLocation: 'Demo Delivery Location',
  estimatedTime: '10-15 min',
  timeline: [
    { status: 'Order Accepted', time: '10:30 AM', completed: true },
    { status: 'Picked Up', time: '10:45 AM', completed: true },
    { status: 'Out for Delivery', time: '11:00 AM', completed: true },
    { status: 'Arrived at Customer', time: '11:15 AM', completed: false },
    { status: 'Delivered', time: '11:30 AM', completed: false }
  ]
}

const DeliveryTracking = () => {
  const [tracking] = useState(SAMPLE_TRACKING)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const handleRefresh = () => {
    setIsRefreshing(true)
    setTimeout(() => setIsRefreshing(false), 1000)
  }

  return (
    <div className="space-y-5 pb-2">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <FiMapPin className="text-primary" />
            Demo Tracking
          </h2>
          <p className="text-sm text-secondary">
            Illustrative tracking data; not a live delivery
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Order Info */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-xl border border-border p-4 shadow-soft">
            <h3 className="font-semibold mb-3">Order Details</h3>
            <div className="space-y-2">
              <p className="text-sm"><span className="text-secondary">Order:</span> {tracking.orderNumber}</p>
              <p className="text-sm"><span className="text-secondary">Amount:</span> {formatCurrency(tracking.totalAmount)}</p>
              <p className="text-sm"><span className="text-secondary">Status:</span> 
                <span className="ml-2 inline-block px-2 py-0.5 rounded-full bg-yellow-50 text-yellow-700 text-xs font-semibold">
                  {tracking.status}
                </span>
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-border p-4 shadow-soft">
            <h3 className="font-semibold mb-3">Customer</h3>
            <div className="space-y-2">
              <p className="font-medium flex items-center gap-2">
                <FiUser className="h-4 w-4 text-secondary" />
                {tracking.customer.name}
              </p>
              <p className="text-sm text-secondary flex items-center gap-2">
                <FiPhone className="h-4 w-4" />
                {tracking.customer.phone}
              </p>
              <p className="text-sm text-secondary flex items-start gap-2">
                <FiMapPin className="h-4 w-4 mt-0.5" />
                {tracking.customer.address}
              </p>
              <div className="flex gap-2 mt-3">
                <button className="flex-1 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm flex items-center justify-center gap-2">
                  <FiPhone className="h-4 w-4" />
                  Call
                </button>
                <button className="flex-1 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm flex items-center justify-center gap-2">
                  <FiNavigation className="h-4 w-4" />
                  Navigate
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Tracking Map / Status */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-border p-4 shadow-soft">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Delivery Status</h3>
              <span className="text-sm text-secondary flex items-center gap-1">
                <FiClock className="h-4 w-4" />
                Est. {tracking.estimatedTime}
              </span>
            </div>

            {/* Timeline */}
            <div className="relative pl-8">
              {tracking.timeline.map((item, index) => (
                <div key={index} className="relative pb-8 last:pb-0">
                  {/* Line connector */}
                  {index < tracking.timeline.length - 1 && (
                    <div className={`absolute left-0 top-5 w-0.5 h-full ${
                      item.completed ? 'bg-primary' : 'bg-gray-200'
                    }`} />
                  )}
                  
                  {/* Dot */}
                  <div className={`absolute left-0 top-1 w-4 h-4 rounded-full border-2 ${
                    item.completed 
                      ? 'bg-primary border-primary' 
                      : 'bg-white border-gray-300'
                  }`}>
                    {item.completed && (
                      <FiCheckCircle className="absolute -top-0.5 -left-0.5 text-white h-5 w-5" />
                    )}
                  </div>
                  
                  {/* Content */}
                  <div className="ml-6">
                    <p className={`font-medium ${item.completed ? 'text-dark' : 'text-secondary'}`}>
                      {item.status}
                    </p>
                    <p className="text-xs text-secondary">{item.time}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Current Location */}
            <div className="mt-4 p-3 bg-cream-light rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-sm">Current Location: {tracking.currentLocation}</span>
              </div>
              <button className="text-primary text-sm font-medium hover:underline">
                Update Status
              </button>
            </div>

            {/* Action Buttons */}
            <div className="mt-4 flex gap-3">
              <button className="flex-1 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors">
                Mark as Delivered
              </button>
              <Link 
                to={`/delivery/orders/${tracking._id}`}
                className="flex-1 py-3 border border-border rounded-lg font-medium hover:bg-cream transition-colors text-center"
              >
                View Details
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DeliveryTracking