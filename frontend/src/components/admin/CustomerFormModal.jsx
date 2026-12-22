import { useEffect, useState } from 'react'
import { FiCamera, FiMap, FiMapPin, FiPlus, FiTrash2 } from 'react-icons/fi'
import toast from 'react-hot-toast'
import AdminEntityModal from './AdminEntityModal'
import ImageDropzone from './ImageDropzone'
import CameraCapture from './CameraCapture'
import userService from '../../services/userService'
import LocationPickerModal from '../common/LocationPickerModal'
import RefundPreferenceFields, { emptyRefundPreference, normalizeRefundPreference } from '../common/RefundPreferenceFields'

const emptyContact = () => ({ name: '', email: '', phone: '' })
const blank = () => ({
  shopName: '', ownerName: '', phone: '', email: '', password: '', gstin: '',
  isUrban: 'false', openingCredit: '0', creditLimit: '0',
  latitude: '', longitude: '', locationAddress: '', district: 'Demo City', state: 'Demo State',
  refundPreference: emptyRefundPreference(),
})

const CustomerFormModal = ({ isOpen, onClose, customer, onSaved, openCameraOnOpen = false }) => {
  const editing = Boolean(customer?._id)
  const [form, setForm] = useState(blank())
  const [contacts, setContacts] = useState([emptyContact()])
  const [image, setImage] = useState(null)
  const [saving, setSaving] = useState(false)
  const [locating, setLocating] = useState(false)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    const location = customer?.registeredLocation || {}
    setForm(customer ? {
      shopName: customer.shopName || '',
      ownerName: customer.ownerName || customer.name || '',
      phone: customer.phone || '',
      email: customer.email || '',
      password: '',
      gstin: customer.gstin || '',
      refundPreference: normalizeRefundPreference(customer.refundPreference),
      isUrban: String(Boolean(customer.isUrban)),
      openingCredit: String(Number(customer.openingCredit || 0)),
      creditLimit: String(Number(customer.creditLimit || 0)),
      latitude: location.latitude ?? '',
      longitude: location.longitude ?? '',
      locationAddress: location.address || '',
      district: location.district || 'Demo City',
      state: location.state || 'Demo State',
    } : blank())
    setContacts(customer?.contactPersons?.length
      ? customer.contactPersons.map((item) => ({ name: item.name || '', email: item.email || '', phone: item.phone || '' }))
      : [emptyContact()])
    setImage(null)
    setCameraOpen(Boolean(openCameraOnOpen))
  }, [isOpen, customer, openCameraOnOpen])

  const change = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const updateContact = (index, key, value) => setContacts((current) => current.map((contact, i) => i === index ? { ...contact, [key]: value } : contact))

  const locate = () => {
    if (!navigator.geolocation) { toast.error('Geolocation is not supported by this browser'); return }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        change('latitude', position.coords.latitude.toFixed(6))
        change('longitude', position.coords.longitude.toFixed(6))
        setLocating(false)
        toast.success('Location captured')
      },
      () => {
        setLocating(false)
        toast.error('Unable to capture location. Allow browser location permission or enter coordinates manually.')
      },
      { enableHighAccuracy: true, timeout: 12000 },
    )
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!form.shopName || !form.ownerName || !form.phone || !form.email) {
      toast.error('Shop name, owner name, mobile and email are required')
      return
    }
    if (form.password && form.password.length < 6) { toast.error('Password must be at least 6 characters'); return }
    if (Number(form.openingCredit) < 0) { toast.error('Opening credit cannot be negative'); return }
    if (Number(form.creditLimit) < 0) { toast.error('Credit limit cannot be negative'); return }

    const data = new FormData()
    Object.entries(form).forEach(([key, value]) => data.append(key, key === 'refundPreference' ? JSON.stringify(value) : value))
    data.append('role', 'customer')
    data.append('contactPersons', JSON.stringify(contacts.filter((contact) => contact.name || contact.email || contact.phone)))
    if (image) data.append('image', image)

    setSaving(true)
    try {
      const response = editing ? await userService.updateUser(customer._id, data) : await userService.createUser(data)
      if (response.temporaryPassword) toast.success(`Customer added. Temporary password: ${response.temporaryPassword}`, { duration: 9000 })
      else toast.success(editing ? 'Customer updated' : 'Customer added')
      onSaved?.(response.data)
      onClose?.()
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to save customer')
    } finally { setSaving(false) }
  }

  return (
    <AdminEntityModal isOpen={isOpen} onClose={onClose} title={editing ? 'Edit Customer' : 'Add Customer'} size="2xl">
      <form onSubmit={submit} className="space-y-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Input label="Shop Name *" value={form.shopName} onChange={(value) => change('shopName', value)} />
          <Input label="Owner Name *" value={form.ownerName} onChange={(value) => change('ownerName', value)} />
          <Input label="Mobile Number *" value={form.phone} onChange={(value) => change('phone', value)} />
          <Input label="Email *" type="email" value={form.email} onChange={(value) => change('email', value)} />
          <Input label="GSTIN" value={form.gstin} onChange={(value) => change('gstin', value.toUpperCase())} maxLength="15" placeholder="27ABCDE1234F1Z5" />
          <Input label={editing ? 'New Password' : 'Password'} type="password" value={form.password} onChange={(value) => change('password', value)} minLength="6" placeholder={editing ? 'Leave blank to keep current password' : 'Optional - auto generated if blank'} />
          <label>
            <span className="mb-1 block text-sm font-medium">Price Area</span>
            <select className="input-field" value={form.isUrban} onChange={(event) => change('isUrban', event.target.value)}>
              <option value="true">Urban</option>
              <option value="false">Rural</option>
            </select>
          </label>
          <Input
            label="Opening Credit (INR)"
            type="number"
            min="0"
            step="0.01"
            value={form.openingCredit}
            onChange={(value) => change('openingCredit', value)}
            placeholder="0.00"
          />
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-sm font-medium">Credit Limit (INR)</span>
              <button type="button" onClick={() => change('creditLimit', '0')} className={`rounded-full border px-3 py-1 text-xs font-bold ${Number(form.creditLimit || 0) <= 0 ? 'border-primary bg-primary/10 text-primary' : 'border-border text-secondary'}`}>∞ Unlimited</button>
            </div>
            <input className="input-field disabled:bg-gray-50" type="number" min="0" step="0.01" disabled={Number(form.creditLimit || 0) <= 0} value={Number(form.creditLimit || 0) <= 0 ? '' : form.creditLimit} onChange={(event) => change('creditLimit', event.target.value)} placeholder={Number(form.creditLimit || 0) <= 0 ? '∞ Unlimited' : '0.00'} />
            <div className="mt-2 flex items-center gap-2">
              <button type="button" className="text-xs font-semibold text-primary hover:underline" onClick={() => change('creditLimit', Number(form.creditLimit || 0) <= 0 ? '1000' : '0')}>{Number(form.creditLimit || 0) <= 0 ? 'Set a finite limit' : 'Make unlimited'}</button>
              {Number(form.creditLimit || 0) <= 0 && <span className="text-xs text-secondary">New customers are unlimited by default.</span>}
            </div>
          </div>
          <div className="md:col-span-2">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-sm font-medium">Shop Image</span>
              <button type="button" onClick={() => setCameraOpen(true)} className="btn-outline flex items-center gap-2"><FiCamera /> Use Camera</button>
            </div>
            <ImageDropzone
              label=""
              files={image ? [image] : []}
              onFilesChange={(files) => setImage(files?.[0] || null)}
              existingUrl={customer?.shopImage?.url || ''}
              hint="Drop shop image here or click to browse"
            />
            <div className="mt-3">
              <CameraCapture active={cameraOpen} onClose={() => setCameraOpen(false)} onCapture={(file) => setImage(file)} />
            </div>
          </div>
        </div>

        <section className="rounded-xl border border-border p-4">
          <div className="mb-3"><h4 className="font-semibold">Refund Payment Details</h4><p className="text-xs text-secondary">Saved once and auto-filled when this customer returns an order.</p></div>
          <RefundPreferenceFields value={form.refundPreference} onChange={(value) => change('refundPreference', value)} />
        </section>

        <section className="rounded-xl border border-border p-4">
          <div className="mb-3 flex items-center justify-between">
            <div><h4 className="font-semibold">Contact Persons</h4><p className="text-xs text-secondary">You can register multiple people for one shop.</p></div>
            <button type="button" className="btn-outline flex items-center gap-2" onClick={() => setContacts((current) => [...current, emptyContact()])}><FiPlus /> Add Contact</button>
          </div>
          <div className="space-y-3">
            {contacts.map((contact, index) => (
              <div key={index} className="grid grid-cols-1 gap-2 rounded-lg bg-cream-light p-3 md:grid-cols-[1fr_1fr_1fr_auto]">
                <input className="input-field" placeholder="Name" value={contact.name} onChange={(event) => updateContact(index, 'name', event.target.value)} />
                <input type="email" className="input-field" placeholder="Email" value={contact.email} onChange={(event) => updateContact(index, 'email', event.target.value)} />
                <input className="input-field" placeholder="Phone number" value={contact.phone} onChange={(event) => updateContact(index, 'phone', event.target.value)} />
                <button type="button" disabled={contacts.length === 1} onClick={() => setContacts((current) => current.filter((_, i) => i !== index))} className="rounded-lg border border-border p-3 text-red-600 disabled:opacity-30"><FiTrash2 /></button>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-border p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div><h4 className="font-semibold">Registered Shop Location</h4><p className="text-xs text-secondary">Latitude and longitude are stored for delivery validation.</p></div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setMapOpen(true)} className="btn-outline flex items-center gap-2"><FiMap /> Select from Map</button>
              <button type="button" onClick={locate} disabled={locating} className="btn-outline flex items-center gap-2"><FiMapPin /> {locating ? 'Capturing...' : 'Use Current Location'}</button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input label="Latitude" type="number" step="any" value={form.latitude} onChange={(value) => change('latitude', value)} placeholder="Enter latitude" />
            <Input label="Longitude" type="number" step="any" value={form.longitude} onChange={(value) => change('longitude', value)} placeholder="Enter longitude" />
            <Input label="District" value={form.district} onChange={(value) => change('district', value)} />
            <Input label="State" value={form.state} onChange={(value) => change('state', value)} />
            <label className="md:col-span-2"><span className="mb-1 block text-sm font-medium">Location / Shop Address</span><textarea className="input-field" rows="2" value={form.locationAddress} onChange={(event) => change('locationAddress', event.target.value)} /></label>
          </div>
        </section>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button disabled={saving} className="btn-primary">{saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Customer'}</button>
        </div>
      </form>
      <LocationPickerModal
        isOpen={mapOpen}
        onClose={() => setMapOpen(false)}
        latitude={form.latitude}
        longitude={form.longitude}
        onSelect={({ latitude, longitude }) => { change('latitude', latitude.toFixed(6)); change('longitude', longitude.toFixed(6)) }}
      />
    </AdminEntityModal>
  )
}

const Input = ({ label, value, onChange, ...props }) => (
  <label>
    <span className="mb-1 block text-sm font-medium">{label}</span>
    <input className="input-field" value={value} onChange={(event) => onChange(event.target.value)} {...props} />
  </label>
)

export default CustomerFormModal
