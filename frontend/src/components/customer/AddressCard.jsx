import { FiMapPin, FiCheck, FiEdit2, FiTrash2 } from 'react-icons/fi'

const AddressCard = ({ address, isSelected, onSelect, onEdit, onDelete, onSetDefault }) => {
  return (
    <div className={`card p-4 ${isSelected ? 'border-2 border-primary' : ''}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-start space-x-3">
          <FiMapPin className="w-5 h-5 text-primary mt-1" />
          <div>
            <p className="font-semibold">{address.fullName}</p>
            <p className="text-sm text-secondary">{address.phone}</p>
          </div>
        </div>
        {address.isDefault && (
          <span className="bg-green-100 text-green-600 text-xs px-2 py-1 rounded-full">
            Default
          </span>
        )}
      </div>

      <p className="text-sm text-secondary mb-3">
        {address.addressLine1}
        {address.addressLine2 && `, ${address.addressLine2}`}
        <br />
        {address.city}, {address.state} - {address.pincode}
      </p>

      {address.landmark && (
        <p className="text-xs text-secondary mb-3">
          Landmark: {address.landmark}
        </p>
      )}

      <div className="flex items-center space-x-4 pt-3 border-t border-border">
        {onSelect && (
          <button
            onClick={() => onSelect(address._id)}
            className={`text-sm font-medium ${isSelected ? 'text-primary' : 'text-secondary hover:text-primary'}`}
          >
            {isSelected ? 'Selected' : 'Select'}
          </button>
        )}
        {!address.isDefault && onSetDefault && (
          <button
            onClick={() => onSetDefault(address._id)}
            className="text-sm text-secondary hover:text-primary flex items-center"
          >
            <FiCheck className="mr-1" /> Set Default
          </button>
        )}
        {onEdit && (
          <button
            onClick={() => onEdit(address)}
            className="text-sm text-secondary hover:text-primary flex items-center"
          >
            <FiEdit2 className="mr-1" /> Edit
          </button>
        )}
        {onDelete && (
          <button
            onClick={() => onDelete(address)}
            className="text-sm text-red-600 hover:text-red-700 flex items-center"
          >
            <FiTrash2 className="mr-1" /> Delete
          </button>
        )}
      </div>
    </div>
  )
}

export default AddressCard