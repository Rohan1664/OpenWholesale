import { useState } from 'react'
import { FiEye, FiEyeOff } from 'react-icons/fi'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import authService from '../../services/authService'
import { useSelector } from 'react-redux'

const ChangePassword = () => {
  const navigate = useNavigate()
  const user = useSelector((state) => state.auth.user)
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [show, setShow] = useState({ current: false, next: false, confirm: false })
  const [saving, setSaving] = useState(false)

  const home = user?.role === 'delivery' ? '/delivery/dashboard' : '/admin/dashboard'
  const patch = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const submit = async (event) => {
    event.preventDefault()
    if (!form.currentPassword) return toast.error('Last password is required')
    if (form.newPassword.length < 6) return toast.error('New password must be at least 6 characters')
    if (form.newPassword !== form.confirmPassword) return toast.error('New passwords do not match')
    if (form.currentPassword === form.newPassword) return toast.error('New password must be different from the last password')

    setSaving(true)
    try {
      const response = await authService.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      })
      toast.success(response?.message || 'Password updated successfully')
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      navigate(home, { replace: true })
    } catch (error) {
      toast.error(error?.response?.data?.message || error?.message || 'Unable to update password')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl py-2">
      <div className="rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-7">
        <h1 className="text-xl font-bold sm:text-2xl">Change Password</h1>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <PasswordField label="Last Password" value={form.currentPassword} onChange={(value) => patch('currentPassword', value)} show={show.current} toggle={() => setShow((s) => ({ ...s, current: !s.current }))} autoComplete="current-password" />
          <PasswordField label="New Password" value={form.newPassword} onChange={(value) => patch('newPassword', value)} show={show.next} toggle={() => setShow((s) => ({ ...s, next: !s.next }))} autoComplete="new-password" />
          <PasswordField label="Confirm New Password" value={form.confirmPassword} onChange={(value) => patch('confirmPassword', value)} show={show.confirm} toggle={() => setShow((s) => ({ ...s, confirm: !s.confirm }))} autoComplete="new-password" />
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <button type="button" className="btn-outline" onClick={() => navigate(home)}>Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary disabled:opacity-60">{saving ? 'Updating...' : 'Update Password'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

const PasswordField = ({ label, value, onChange, show, toggle, autoComplete }) => (
  <label className="block">
    <span className="mb-1 block text-sm font-medium">{label}</span>
    <div className="relative">
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="input-field pr-10"
        autoComplete={autoComplete}
      />
      <button type="button" onClick={toggle} className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary" aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? <FiEyeOff /> : <FiEye />}
      </button>
    </div>
  </label>
)

export default ChangePassword
