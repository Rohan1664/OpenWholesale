import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { FiCreditCard, FiMail, FiMapPin, FiPhone, FiUser } from 'react-icons/fi'
import deliveryService from '../../services/deliveryService'
import userService from '../../services/userService'
import Loader from '../../components/common/Loader'
import toast from 'react-hot-toast'
import { formatCurrency } from '../../utils/formatCurrency'

const Profile = () => {
  const { register, handleSubmit, reset, formState: { errors } } = useForm()
  const [profile, setProfile] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const fetchProfile = async () => {
    try {
      const response = await deliveryService.getProfile()
      const data = response.data
      setProfile(data)
      const user = data?.profile || {}
      reset({
        name: user.name || '', email: user.email || '', phone: user.phone || '',
        address: user.deliveryProfile?.address || '', panNumber: user.deliveryProfile?.panNumber || '',
        aadhaarNumber: user.deliveryProfile?.aadhaarNumber || '',
      })
    } catch (error) { toast.error(error?.response?.data?.message || 'Failed to load profile') }
    finally { setIsLoading(false) }
  }

  useEffect(() => { fetchProfile() }, [])

  const onSubmit = async (data) => {
    setIsSaving(true)
    try {
      await userService.updateProfile({ name: data.name, email: data.email, address: data.address, panNumber: data.panNumber })
      toast.success('Profile updated successfully')
      await fetchProfile()
    } catch (error) { toast.error(error?.response?.data?.message || 'Failed to update profile') }
    finally { setIsSaving(false) }
  }

  if (isLoading) return <Loader />
  const user = profile?.profile || {}
  const stats = profile?.stats || {}

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div><h2 className="text-xl font-bold sm:text-2xl">My Profile</h2><p className="text-sm text-secondary">Update your partner profile. Mobile number and Aadhaar are locked.</p></div>
      <div className="grid gap-4 sm:grid-cols-3"><Stat label="Total Deliveries" value={stats.totalDeliveries || 0} /><Stat label="Pending Deliveries" value={stats.pendingDeliveries || 0} /><Stat label="Total Collections" value={formatCurrency(stats.totalCollections || 0)} /></div>
      <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
        <section className="rounded-xl border border-border bg-white p-5 shadow-soft">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-cream"><FiUser className="h-10 w-10 text-primary" /></div>
          <div className="mt-4 text-center"><h3 className="font-bold">{user.name || 'Partner'}</h3><p className="text-sm text-secondary">{user.email}</p></div>
          <div className="mt-5 space-y-3 border-t border-border pt-4 text-sm"><Info icon={FiPhone} label="Mobile" value={user.phone || '—'} /><Info icon={FiCreditCard} label="Aadhaar" value={user.deliveryProfile?.aadhaarNumber || '—'} /></div>
        </section>
        <section className="rounded-xl border border-border bg-white p-5 shadow-soft">
          <h3 className="mb-4 font-semibold">Edit Profile</h3>
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 md:grid-cols-2">
            <Field label="Name *" error={errors.name?.message}><input {...register('name', { required: 'Name is required' })} className="input-field" /></Field>
            <Field label="Email *" error={errors.email?.message}><input type="email" {...register('email', { required: 'Email is required' })} className="input-field" /></Field>
            <Field label="Mobile Number" hint="Mobile number cannot be changed here."><input {...register('phone')} disabled className="input-field cursor-not-allowed bg-gray-50 text-gray-500" /></Field>
            <Field label="Aadhaar Number" hint="Aadhaar number cannot be changed here."><input {...register('aadhaarNumber')} disabled className="input-field cursor-not-allowed bg-gray-50 text-gray-500" /></Field>
            <Field label="PAN Number"><input {...register('panNumber')} onInput={(event) => { event.currentTarget.value = event.currentTarget.value.toUpperCase().slice(0, 10) }} className="input-field" /></Field>
            <div className="md:col-span-2"><label className="mb-1 block text-sm font-medium">Address</label><textarea rows="3" {...register('address')} className="input-field" /></div>
            <div className="md:col-span-2 flex justify-end"><button type="submit" disabled={isSaving} className="btn-primary min-w-36">{isSaving ? 'Saving...' : 'Save Changes'}</button></div>
          </form>
        </section>
      </div>
    </div>
  )
}
const Field = ({ label, error, hint, children }) => <div><label className="mb-1 block text-sm font-medium">{label}</label>{children}{hint && <p className="mt-1 text-xs text-secondary">{hint}</p>}{error && <p className="mt-1 text-xs text-red-500">{error}</p>}</div>
const Info = ({ icon: Icon, label, value }) => <div className="flex gap-2"><Icon className="mt-0.5 shrink-0 text-primary" /><div><p className="text-xs text-secondary">{label}</p><p className="font-medium">{value}</p></div></div>
const Stat = ({ label, value }) => <div className="rounded-xl border border-border bg-white p-4 shadow-soft"><p className="text-xs uppercase tracking-wide text-secondary">{label}</p><p className="mt-1 text-xl font-bold">{value}</p></div>
export default Profile
