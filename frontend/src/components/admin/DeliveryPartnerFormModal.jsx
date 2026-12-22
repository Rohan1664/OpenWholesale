import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import AdminEntityModal from './AdminEntityModal'
import DocumentDropzone from './DocumentDropzone'
import userService from '../../services/userService'

const blank = { name: '', email: '', phone: '', address: '', aadhaarNumber: '', panNumber: '', password: '', isActive: 'true' }

const DeliveryPartnerFormModal = ({ isOpen, onClose, partner, onSaved }) => {
  const editing = Boolean(partner?._id)
  const [form, setForm] = useState(blank)
  const [aadhaarFiles, setAadhaarFiles] = useState([])
  const [panFiles, setPanFiles] = useState([])
  const [licenceFiles, setLicenceFiles] = useState([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    const profile = partner?.deliveryProfile || {}
    setForm(partner ? {
      name: partner.name || '', email: partner.email || '', phone: partner.phone || '', address: profile.address || '',
      aadhaarNumber: profile.aadhaarNumber || '', panNumber: profile.panNumber || '', password: '', isActive: String(partner.isActive !== false),
    } : blank)
    setAadhaarFiles([]); setPanFiles([]); setLicenceFiles([])
  }, [isOpen, partner])

  const change = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const submit = async (event) => {
    event.preventDefault()
    if (!form.name || !form.email || !form.phone || (!editing && (!form.address || !form.aadhaarNumber || !form.panNumber))) {
      toast.error(editing ? 'Name, email and phone are required' : 'Name, email, phone, address, Aadhaar number and PAN number are required')
      return
    }
    if (!editing && !form.password) { toast.error('Password is required for a new delivery partner'); return }
    if (form.password && form.password.length < 6) { toast.error('Password must be at least 6 characters'); return }
    if (!editing && (!aadhaarFiles[0] || !panFiles[0] || !licenceFiles[0])) {
      toast.error('Aadhaar, PAN and licence documents are required')
      return
    }

    const body = new FormData()
    Object.entries(form).forEach(([key, value]) => { if (value !== '') body.append(key, value) })
    body.append('role', 'delivery')
    if (aadhaarFiles[0]) body.append('aadhaarPhoto', aadhaarFiles[0])
    if (panFiles[0]) body.append('panPhoto', panFiles[0])
    if (licenceFiles[0]) body.append('licencePhoto', licenceFiles[0])

    setSaving(true)
    try {
      if (editing) await userService.updateUser(partner._id, body)
      else await userService.createUser(body)
      toast.success(editing ? 'Delivery partner updated' : 'Delivery partner added')
      onSaved?.(); onClose()
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to save delivery partner') }
    finally { setSaving(false) }
  }

  const profile = partner?.deliveryProfile || {}
  return <AdminEntityModal isOpen={isOpen} onClose={onClose} title={editing ? 'Edit Delivery Partner' : 'Add Delivery Partner'} size="2xl">
    <form onSubmit={submit} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Input label="Name *" value={form.name} onChange={(v) => change('name', v)} />
        <Input label="Email *" type="email" value={form.email} onChange={(v) => change('email', v)} />
        <Input label="Phone Number *" value={form.phone} onChange={(v) => change('phone', v)} />
        <Input label={editing ? 'New Password' : 'Password *'} type="password" value={form.password} onChange={(v) => change('password', v)} minLength="6" placeholder={editing ? 'Leave blank to keep current password' : 'Minimum 6 characters'} />
        <Input label={editing ? "Aadhaar Number" : "Aadhaar Number *"} value={form.aadhaarNumber} onChange={(v) => change('aadhaarNumber', v.replace(/\D/g, '').slice(0, 12))} inputMode="numeric" placeholder="12 digit Aadhaar number" />
        <Input label={editing ? "PAN Number" : "PAN Number *"} value={form.panNumber} onChange={(v) => change('panNumber', v.toUpperCase().slice(0, 10))} placeholder="ABCDE1234F" />
        <label className="md:col-span-2"><span className="mb-1 block text-sm font-medium">{editing ? "Address" : "Address *"}</span><textarea rows="3" className="input-field" value={form.address} onChange={(e) => change('address', e.target.value)} /></label>
        <label><span className="mb-1 block text-sm font-medium">Status</span><select className="input-field" value={form.isActive} onChange={(e) => change('isActive', e.target.value)}><option value="true">Active</option><option value="false">Inactive</option></select></label>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <DocumentDropzone label={editing ? 'Aadhaar Document' : 'Aadhaar Document *'} files={aadhaarFiles} onFilesChange={setAadhaarFiles} existing={profile.aadhaarPhoto?.url ? [{ ...profile.aadhaarPhoto, name: 'Aadhaar document' }] : []} hint="Drop Aadhaar PDF or image" />
        <DocumentDropzone label={editing ? 'PAN Document' : 'PAN Document *'} files={panFiles} onFilesChange={setPanFiles} existing={profile.panPhoto?.url ? [{ ...profile.panPhoto, name: 'PAN document' }] : []} hint="Drop PAN PDF or image" />
        <DocumentDropzone label={editing ? 'Licence Document' : 'Licence Document *'} files={licenceFiles} onFilesChange={setLicenceFiles} existing={profile.licencePhoto?.url ? [{ ...profile.licencePhoto, name: 'Licence document' }] : []} hint="Drop licence PDF or image" />
      </div>

      <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" className="btn-outline" onClick={onClose}>Cancel</button><button disabled={saving} className="btn-primary">{saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Partner'}</button></div>
    </form>
  </AdminEntityModal>
}

const Input = ({ label, value, onChange, ...props }) => <label><span className="mb-1 block text-sm font-medium">{label}</span><input className="input-field" value={value} onChange={(e) => onChange(e.target.value)} {...props} /></label>
export default DeliveryPartnerFormModal
