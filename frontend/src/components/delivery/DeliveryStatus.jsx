import { FiCheckCircle, FiClock, FiTruck, FiPackage } from 'react-icons/fi'

const DeliveryStatus = ({ status }) => {
  const steps = [
    { key: 'assigned', label: 'Assigned', icon: FiPackage },
    { key: 'picked_up', label: 'Picked Up', icon: FiCheckCircle },
    { key: 'out_for_delivery', label: 'Out for Delivery', icon: FiTruck },
    { key: 'delivered', label: 'Delivered', icon: FiCheckCircle },
  ]

  const currentIndex = steps.findIndex(step => step.key === status)

  return (
    <div className="flex items-center justify-between">
      {steps.map((step, index) => (
        <div key={step.key} className="flex-1 flex items-center">
          <div className="flex flex-col items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              index <= currentIndex ? 'bg-primary text-white' : 'bg-gray-200 text-gray-400'
            }`}>
              {index < currentIndex ? (
                <FiCheckCircle className="w-5 h-5" />
              ) : index === currentIndex ? (
                <FiClock className="w-5 h-5" />
              ) : (
                <step.icon className="w-5 h-5" />
              )}
            </div>
            <span className="text-xs mt-2 text-center">{step.label}</span>
          </div>
          {index < steps.length - 1 && (
            <div className={`flex-1 h-1 mx-2 ${
              index < currentIndex ? 'bg-primary' : 'bg-gray-200'
            }`} />
          )}
        </div>
      ))}
    </div>
  )
}

export default DeliveryStatus