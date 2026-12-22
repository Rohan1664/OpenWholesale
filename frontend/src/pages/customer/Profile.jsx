import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { 
  FiUser, 
  FiMail, 
  FiPhone, 
  FiEdit2,
  FiSave,
  FiX,
  FiCheckCircle,
  FiCamera,
  FiLock,
  FiShield,
  FiLogOut,
  FiRefreshCw,
  FiChevronRight,
  FiCalendar,
  FiMapPin,
  FiShoppingBag,
  FiExternalLink
} from 'react-icons/fi'
import { useDispatch } from 'react-redux'
import { logout } from '../../redux/slices/authSlice'
import userService from '../../services/userService'
import toast from 'react-hot-toast'
import LocationPickerModal from '../../components/common/LocationPickerModal'
import RefundPreferenceFields, { emptyRefundPreference, normalizeRefundPreference } from '../../components/common/RefundPreferenceFields'

// Animation variants
const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } }
}

const Profile = () => {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const { register, handleSubmit, setValue, formState: { errors } } = useForm()
  const [isLoading, setIsLoading] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [userData, setUserData] = useState(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [savingLocation, setSavingLocation] = useState(false)
  const [refundPreference, setRefundPreference] = useState(emptyRefundPreference())

  useEffect(() => {
    fetchProfile()
  }, [])

  const fetchProfile = async () => {
    setIsRefreshing(true)
    try {
      const response = await userService.getProfile()
      const user = response.data
      setUserData(user)
      setValue('name', user.name)
      setValue('email', user.email)
      setValue('phone', user.phone)
      setValue('gstin', user.gstin || '')
      setRefundPreference(normalizeRefundPreference(user.refundPreference))
    } catch (error) {
      console.error('Error fetching profile:', error)
      toast.error(error?.response?.data?.message || error?.message || 'Unable to load data. Please try again.')
    } finally {
      setIsRefreshing(false)
    }
  }

  const onSubmit = async (data) => {
    setIsLoading(true)
    try {
      const response = await userService.updateProfile({ ...data, refundPreference })
      setUserData(response.data)
      setRefundPreference(normalizeRefundPreference(response.data?.refundPreference))
      toast.success('Profile updated successfully')
      setIsEditing(false)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Something went wrong')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    if (userData) {
      setValue('name', userData.name)
      setValue('email', userData.email)
      setValue('phone', userData.phone)
      setValue('gstin', userData.gstin || '')
      setRefundPreference(normalizeRefundPreference(userData.refundPreference))
    }
    setIsEditing(false)
  }

  const handleLogout = () => {
    dispatch(logout())
    window.location.href = '/'
  }

  const saveShopLocation = async ({ latitude, longitude }) => {
    setSavingLocation(true)
    try {
      const response = await userService.updateProfile({
        latitude,
        longitude,
        locationAddress: userData?.registeredLocation?.address || '',
        district: userData?.registeredLocation?.district || 'Demo City',
        state: userData?.registeredLocation?.state || 'Demo State',
      })
      setUserData(response.data)
      toast.success('Shop location updated')
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to update shop location')
    } finally { setSavingLocation(false) }
  }

  const recordCurrentShopLocation = () => {
    if (!navigator.geolocation) return toast.error('Geolocation is not supported by this browser')
    setSavingLocation(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => saveShopLocation({ latitude: coords.latitude, longitude: coords.longitude }),
      () => { setSavingLocation(false); toast.error('Unable to get current location') },
      { enableHighAccuracy: true, timeout: 12000 },
    )
  }

  const openShopInGoogleMaps = () => {
    const lat = userData?.registeredLocation?.latitude
    const lng = userData?.registeredLocation?.longitude
    if (lat == null || lng == null) return toast.error('Shop location is not recorded yet')
    window.open(`https://www.google.com/maps?q=${lat},${lng}`, '_blank', 'noopener,noreferrer')
  }

  if (!userData) {
    return (
      <div className="container-custom py-16 text-center">
        <div className="animate-pulse">
          <div className="w-24 h-24 bg-gray-200 rounded-full mx-auto mb-4"></div>
          <div className="h-6 bg-gray-200 rounded w-48 mx-auto mb-3"></div>
          <div className="h-4 bg-gray-200 rounded w-64 mx-auto"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="container-custom py-6 sm:py-8 max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-dark flex items-center gap-2">
            <FiUser className="text-primary" />
            My Profile
          </h1>
          <p className="text-sm text-gray-500">Manage your account information</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchProfile}
            disabled={isRefreshing}
            className="p-2 rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-50"
          >
            <FiRefreshCw className={`h-4 w-4 text-gray-500 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors text-sm font-medium flex items-center gap-2"
            >
              <FiEdit2 className="h-4 w-4" />
              Edit Profile
            </button>
          ) : (
            <button
              onClick={handleCancel}
              className="px-4 py-2 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors text-sm font-medium flex items-center gap-2"
            >
              <FiX className="h-4 w-4" />
              Cancel
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="lg:col-span-2">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeInUp}
            className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm"
          >
            {/* Profile Header */}
            <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100">
              <div className="relative">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white text-2xl font-bold">
                  {userData.name?.charAt(0) || 'U'}
                </div>
                <button className="absolute bottom-0 right-0 p-1.5 bg-white rounded-full border border-gray-200 hover:bg-gray-50 transition-colors">
                  <FiCamera className="h-3.5 w-3.5 text-gray-500" />
                </button>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-dark">{userData.name}</h2>
                <p className="text-sm text-gray-500">{userData.email}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="inline-flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                    <FiCheckCircle className="h-3 w-3" />
                    Verified
                  </span>
                  <span className="text-xs text-gray-400">•</span>
                  <span className="text-xs text-gray-500">Member since {new Date(userData.createdAt || Date.now()).getFullYear()}</span>
                </div>
              </div>
            </div>

            {/* Edit Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <input
                    type="text"
                    {...register('name', { required: 'Name is required' })}
                    className={`input-field pl-10 ${!isEditing ? 'bg-gray-50 cursor-not-allowed' : ''}`}
                    disabled={!isEditing}
                  />
                </div>
                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <input
                    type="email"
                    {...register('email')}
                    className="input-field pl-10 bg-gray-50 cursor-not-allowed"
                    disabled
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number
                </label>
                <div className="relative">
                  <FiPhone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <input
                    type="tel"
                    {...register('phone', { required: 'Phone number is required' })}
                    className={`input-field pl-10 ${!isEditing ? 'bg-gray-50 cursor-not-allowed' : ''}`}
                    disabled={!isEditing}
                  />
                </div>
                {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone.message}</p>}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">GSTIN</label>
                <input
                  type="text"
                  maxLength={15}
                  {...register('gstin')}
                  className={`input-field uppercase ${!isEditing ? 'bg-gray-50 cursor-not-allowed' : ''}`}
                  disabled={!isEditing}
                  placeholder="27ABCDE1234F1Z5"
                />
                <p className="mt-1 text-xs text-gray-400">Optional. Saved with your customer profile.</p>
              </div>

              <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
                <div className="mb-3">
                  <h3 className="text-sm font-semibold text-gray-800">Refund Payment Details</h3>
                  <p className="text-xs text-gray-500">Saved details are auto-filled whenever you return an order.</p>
                </div>
                <RefundPreferenceFields value={refundPreference} onChange={setRefundPreference} disabled={!isEditing} />
              </div>

              {isEditing && (
                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex-1 btn-primary flex items-center justify-center gap-2"
                  >
                    {isLoading ? (
                      <>
                        <span className="animate-spin">⏳</span>
                        Saving...
                      </>
                    ) : (
                      <>
                        <FiSave className="h-4 w-4" />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              )}
            </form>
          </motion.div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <motion.div initial="hidden" animate="visible" variants={fadeInUp} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold text-gray-700">Shop Location</h3><FiMapPin className="text-primary" /></div>
            {userData.registeredLocation?.latitude != null && userData.registeredLocation?.longitude != null ? <div className="mt-3 rounded-xl bg-gray-50 p-3 text-xs"><p className="font-mono">{Number(userData.registeredLocation.latitude).toFixed(6)}, {Number(userData.registeredLocation.longitude).toFixed(6)}</p><p className="mt-1 text-gray-500">{userData.registeredLocation.address || 'Recorded shop coordinates'}</p></div> : <p className="mt-3 text-xs text-amber-700">Shop location is not recorded.</p>}
            <div className="mt-3 grid grid-cols-2 gap-2"><button type="button" disabled={savingLocation} onClick={recordCurrentShopLocation} className="btn-outline text-xs">{savingLocation ? 'Saving...' : 'Current Location'}</button><button type="button" onClick={() => setMapOpen(true)} className="btn-primary text-xs">Select Map</button></div>
            {userData.registeredLocation?.latitude != null && <button type="button" onClick={openShopInGoogleMaps} className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/5"><FiExternalLink /> Open in Google Maps</button>}
          </motion.div>
          {/* Quick Stats */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeInUp}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm"
          >
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Account Stats</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500 flex items-center gap-2">
                  <FiShoppingBag className="h-4 w-4 text-primary" />
                  Orders
                </span>
                <span className="font-medium text-gray-900">0</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500 flex items-center gap-2">
                  <FiMapPin className="h-4 w-4 text-primary" />
                  Addresses
                </span>
                <span className="font-medium text-gray-900">0</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500 flex items-center gap-2">
                  <FiCalendar className="h-4 w-4 text-primary" />
                  Joined
                </span>
                <span className="font-medium text-gray-900">
                  {new Date(userData.createdAt || Date.now()).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                </span>
              </div>
            </div>
          </motion.div>

          {/* Quick Actions */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeInUp}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm"
          >
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Quick Actions</h3>
            <div className="space-y-2">
              <button
                onClick={() => window.location.href = '/addresses'}
                className="w-full flex items-center justify-between text-sm text-gray-600 hover:text-primary transition-colors p-2 rounded-xl hover:bg-gray-50"
              >
                <span className="flex items-center gap-2">
                  <FiMapPin className="h-4 w-4" />
                  Manage Addresses
                </span>
                <FiChevronRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => window.location.href = '/orders'}
                className="w-full flex items-center justify-between text-sm text-gray-600 hover:text-primary transition-colors p-2 rounded-xl hover:bg-gray-50"
              >
                <span className="flex items-center gap-2">
                  <FiShoppingBag className="h-4 w-4" />
                  My Orders
                </span>
                <FiChevronRight className="h-4 w-4" />
              </button>
              <button
                className="w-full flex items-center justify-between text-sm text-gray-600 hover:text-primary transition-colors p-2 rounded-xl hover:bg-gray-50"
              >
                <span className="flex items-center gap-2">
                  <FiLock className="h-4 w-4" />
                  Change Password
                </span>
                <FiChevronRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>

          {/* Logout */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeInUp}
            transition={{ delay: 0.3 }}
          >
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-red-50 text-red-600 rounded-2xl hover:bg-red-100 transition-colors text-sm font-medium"
            >
              <FiLogOut className="h-4 w-4" />
              Logout
            </button>
          </motion.div>

          {/* Security Note */}
          <div className="flex items-center gap-2 text-xs text-gray-400 bg-gray-50 rounded-xl px-4 py-2">
            <FiShield className="h-3.5 w-3.5 flex-shrink-0" />
            <span>Your information is secure</span>
          </div>
        </div>
      </div>
      <LocationPickerModal isOpen={mapOpen} onClose={() => setMapOpen(false)} latitude={userData.registeredLocation?.latitude} longitude={userData.registeredLocation?.longitude} onSelect={saveShopLocation} title="Select Shop Location" />
    </div>
  )
}

export default Profile