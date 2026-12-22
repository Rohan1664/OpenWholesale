import { FiInbox } from 'react-icons/fi'

const EmptyState = ({ title, description, icon: Icon = FiInbox, action }) => {
  return (
    <div className="text-center py-16">
      <div className="w-20 h-20 bg-cream rounded-full flex items-center justify-center mx-auto mb-4">
        <Icon className="w-10 h-10 text-gray-400" />
      </div>
      <h3 className="text-lg font-semibold text-dark mb-2">{title}</h3>
      {description && (
        <p className="text-secondary mb-6">{description}</p>
      )}
      {action}
    </div>
  )
}

export default EmptyState