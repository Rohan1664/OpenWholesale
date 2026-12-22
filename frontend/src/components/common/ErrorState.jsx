import { FiAlertTriangle } from 'react-icons/fi'

const ErrorState = ({ title = 'Something went wrong', description, onRetry }) => {
  return (
    <div className="text-center py-16">
      <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <FiAlertTriangle className="w-10 h-10 text-red-600" />
      </div>
      <h3 className="text-lg font-semibold text-dark mb-2">{title}</h3>
      {description && (
        <p className="text-secondary mb-6">{description}</p>
      )}
      {onRetry && (
        <button onClick={onRetry} className="btn-primary">
          Try Again
        </button>
      )}
    </div>
  )
}

export default ErrorState