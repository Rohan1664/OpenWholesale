import { useEffect, useMemo, useState } from 'react'
import { FiCheck, FiMapPin, FiPlus } from 'react-icons/fi'
import toast from 'react-hot-toast'
import Modal from './Modal'
import userService from '../../services/userService'

const addressKey = (address = {}) => [
  address.fullName,
  address.phone,
  address.addressLine1,
  address.addressLine2,
  address.landmark,
  address.city,
  address.state,
  address.pincode,
].map((value) => String(value || '').trim().toLowerCase()).join('|')

const formatAddress = (address = {}) => [
  address.addressLine1,
  address.addressLine2,
  address.landmark,
  address.city,
  address.state,
  address.pincode,
].filter(Boolean).join(', ') || '—'

const SavedAddressSelector = ({
  isOpen,
  onClose,
  onSelect,
  currentAddress = {},
  customerId,
  onAddAddress,
  title = 'Select Address',
  confirmText = 'Use Selected Address',
  busy = false,
}) => {
  const [addresses, setAddresses] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedId, setSelectedId] = useState('')

  const currentKey = useMemo(() => addressKey(currentAddress), [currentAddress])

  useEffect(() => {
    if (!isOpen) return
    let active = true
    setLoading(true)
    ;(async () => {
      try {
        const response = customerId
          ? await userService.getUserById(customerId)
          : await userService.getAddresses()
        if (!active) return
        const list = customerId ? (response?.data?.addresses || []) : (response?.data || [])
        setAddresses(Array.isArray(list) ? list : [])
        const match = (Array.isArray(list) ? list : []).find((item) => addressKey(item) === currentKey)
        setSelectedId(match?._id || '')
      } catch (error) {
        if (active) toast.error(error?.response?.data?.message || 'Unable to load saved addresses')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => { active = false }
  }, [isOpen, customerId, currentKey])

  const selectedAddress = addresses.find((item) => item._id === selectedId)

  return (
    <Modal isOpen={isOpen} onClose={() => !busy && onClose?.()} title={title} size="lg" zIndex={130}>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Saved Addresses</p>
            <p className="text-xs text-secondary">Choose one of the addresses already saved in the customer profile.</p>
          </div>
          {onAddAddress && (
            <button type="button" disabled={busy} onClick={onAddAddress} className="btn-outline inline-flex items-center gap-2 whitespace-nowrap">
              <FiPlus /> Add Address
            </button>
          )}
        </div>

        <div className="max-h-[52vh] space-y-2 overflow-auto pr-1">
          {loading ? (
            <div className="rounded-xl border border-border p-6 text-center text-sm text-secondary">Loading saved addresses...</div>
          ) : addresses.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-secondary">No saved addresses found.</div>
          ) : addresses.map((address) => {
            const selected = selectedId === address._id
            return (
              <button
                key={address._id}
                type="button"
                onClick={() => setSelectedId(address._id)}
                className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${selected ? 'border-primary bg-cream-light' : 'border-border hover:bg-gray-50'}`}
              >
                <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${selected ? 'bg-primary text-white' : 'bg-gray-100 text-secondary'}`}>
                  {selected ? <FiCheck /> : <FiMapPin />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{address.fullName || 'Saved Address'}</p>
                    {address.isDefault && <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-bold text-green-700">Default</span>}
                  </div>
                  <p className="mt-0.5 text-xs text-secondary">{address.phone || 'No phone'}</p>
                  <p className="mt-1 text-sm">{formatAddress(address)}</p>
                </div>
              </button>
            )
          })}
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <button type="button" disabled={busy} onClick={onClose} className="btn-outline">Cancel</button>
          <button type="button" disabled={busy || !selectedAddress} onClick={() => selectedAddress && onSelect?.(selectedAddress)} className="btn-primary">
            {busy ? 'Saving...' : confirmText}
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default SavedAddressSelector
