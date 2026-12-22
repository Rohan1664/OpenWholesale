import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FiMapPin, FiPlus, FiTrash2, FiEdit2, FiCheck, FiArrowLeft } from 'react-icons/fi'
import userService from '../../services/userService'
import Modal from '../../components/common/Modal'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import toast from 'react-hot-toast'

const Addresses = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const returnTo = location.state?.returnTo
  const { register, handleSubmit, reset, formState: { errors } } = useForm()
  const [addresses, setAddresses] = useState([])
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingAddress, setEditingAddress] = useState(null)
  const [deletingAddress, setDeletingAddress] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    fetchAddresses()
  }, [])

  const fetchAddresses = async () => {
    try {
      const response = await userService.getAddresses()
      setAddresses(response.data)
    } catch (error) {
      console.error('Error fetching addresses:', error)
      toast.error(error?.response?.data?.message || error?.message || 'Unable to load data. Please try again.')
    }
  }

  const onSubmit = async (data) => {
    setIsLoading(true)
    try {
      if (editingAddress) {
        await userService.updateAddress(editingAddress._id, data)
        toast.success('Address updated successfully')
      } else {
        await userService.addAddress(data)
        toast.success('Address added successfully')
      }
      setShowAddModal(false)
      setEditingAddress(null)
      reset()
      fetchAddresses()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Something went wrong')
    } finally {
      setIsLoading(false)
    }
  }

  const handleEdit = (address) => {
    setEditingAddress(address)
    reset(address)
    setShowAddModal(true)
  }

  const handleDelete = async () => {
    try {
      await userService.deleteAddress(deletingAddress._id)
      toast.success('Address deleted successfully')
      setDeletingAddress(null)
      fetchAddresses()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Something went wrong')
    }
  }

  const handleSetDefault = async (addressId) => {
    try {
      await userService.setDefaultAddress(addressId)
      toast.success('Default address updated')
      fetchAddresses()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Something went wrong')
    }
  }

  return (
    <div className="container-custom py-8 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          {returnTo && <button type="button" onClick={() => navigate(returnTo)} className="rounded-lg border border-border p-2 hover:bg-cream" title="Back to order"><FiArrowLeft /></button>}
          <h1 className="text-2xl font-bold">My Addresses</h1>
        </div>
        <button
          onClick={() => {
            setEditingAddress(null)
            reset({})
            setShowAddModal(true)
          }}
          className="btn-primary flex items-center"
        >
          <FiPlus className="mr-2" />
          Add Address
        </button>
      </div>

      <div className="space-y-4">
        {addresses.map(address => (
          <div key={address._id} className="card p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-3">
                <FiMapPin className="w-5 h-5 text-primary mt-1" />
                <div>
                  <p className="font-semibold">{address.fullName} - {address.phone}</p>
                  <p className="text-sm text-secondary mt-1">
                    {address.addressLine1}, {address.addressLine2 && `${address.addressLine2}, `}
                    {address.city}, {address.state} - {address.pincode}
                  </p>
                  {address.landmark && (
                    <p className="text-xs text-secondary mt-1">Landmark: {address.landmark}</p>
                  )}
                </div>
              </div>
              {address.isDefault && (
                <span className="bg-green-100 text-green-600 text-xs px-2 py-1 rounded-full">
                  Default
                </span>
              )}
            </div>

            <div className="flex items-center space-x-4 mt-4 pt-4 border-t border-border">
              {!address.isDefault && (
                <button
                  onClick={() => handleSetDefault(address._id)}
                  className="text-sm text-primary hover:text-primary-dark flex items-center"
                >
                  <FiCheck className="mr-1" /> Set as Default
                </button>
              )}
              <button
                onClick={() => handleEdit(address)}
                className="text-sm text-secondary hover:text-primary flex items-center"
              >
                <FiEdit2 className="mr-1" /> Edit
              </button>
              <button
                onClick={() => setDeletingAddress(address)}
                className="text-sm text-red-600 hover:text-red-700 flex items-center"
              >
                <FiTrash2 className="mr-1" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Address Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false)
          setEditingAddress(null)
        }}
        title={editingAddress ? 'Edit Address' : 'Add New Address'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Full Name</label>
              <input
                type="text"
                {...register('fullName', { required: 'Full name is required' })}
                className="input-field"
              />
              {errors.fullName && <p className="text-red-500 text-xs mt-1">{errors.fullName.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Phone</label>
              <input
                type="tel"
                {...register('phone', { required: 'Phone is required' })}
                className="input-field"
              />
              {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Address Line 1</label>
            <input
              type="text"
              {...register('addressLine1', { required: 'Address is required' })}
              className="input-field"
            />
            {errors.addressLine1 && <p className="text-red-500 text-xs mt-1">{errors.addressLine1.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Address Line 2</label>
            <input type="text" {...register('addressLine2')} className="input-field" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">City</label>
              <input
                type="text"
                {...register('city', { required: 'City is required' })}
                className="input-field"
              />
              {errors.city && <p className="text-red-500 text-xs mt-1">{errors.city.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">State</label>
              <input
                type="text"
                {...register('state', { required: 'State is required' })}
                className="input-field"
              />
              {errors.state && <p className="text-red-500 text-xs mt-1">{errors.state.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Pincode</label>
              <input
                type="text"
                {...register('pincode', { required: 'Pincode is required' })}
                className="input-field"
              />
              {errors.pincode && <p className="text-red-500 text-xs mt-1">{errors.pincode.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Landmark</label>
              <input type="text" {...register('landmark')} className="input-field" />
            </div>
          </div>

          <button type="submit" disabled={isLoading} className="btn-primary w-full">
            {isLoading ? t('common.loading') : t('common.save')}
          </button>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingAddress}
        onClose={() => setDeletingAddress(null)}
        onConfirm={handleDelete}
        title="Delete Address"
        message="Are you sure you want to delete this address?"
        confirmText="Delete"
      />
    </div>
  )
}

export default Addresses
