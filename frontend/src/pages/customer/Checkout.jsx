import { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FiMapPin,
  FiCreditCard,
  FiCheckCircle,
  FiPlus,
  FiMinus,
  FiTrash2,
  FiTruck,
  FiShield,
  FiArrowLeft,
  FiShoppingBag,
  FiClock,
  FiChevronRight,
  FiTag,
  FiExternalLink
} from 'react-icons/fi'
import userService from '../../services/userService'
import couponService from '../../services/couponService'
import { createOrder } from '../../redux/slices/orderSlice'
import { updateCartItem, removeFromCart } from '../../redux/slices/cartSlice'
import { formatCurrency } from '../../utils/formatCurrency'
import LocationPickerModal from '../../components/common/LocationPickerModal'
import { hasCoordinates, openGoogleMaps } from '../../utils/locationAddress'
import toast from 'react-hot-toast'

const Checkout = () => {
  const selectedCheckoutIds = (() => { try { return JSON.parse(localStorage.getItem('checkoutSelectedProducts') || '[]') } catch { return [] } })()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { register, handleSubmit, reset: resetForm, setValue, watch, formState: { errors } } = useForm()
  const { cart } = useSelector((state) => state.cart)
  const { user } = useSelector((state) => state.auth)
  const [addresses, setAddresses] = useState([])
  const [selectedAddress, setSelectedAddress] = useState('')
  const [showAddAddress, setShowAddAddress] = useState(false)
  const [isSavingAddress, setIsSavingAddress] = useState(false)
  const [addressMapOpen, setAddressMapOpen] = useState(false)
  const selectedLatitude = watch('latitude')
  const selectedLongitude = watch('longitude')
  const [isPlacingOrder, setIsPlacingOrder] = useState(false)
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState(null)
  const [couponBusy, setCouponBusy] = useState(false)

  const creditLimit = Number(user?.creditLimit || 0)
  const currentCredit = Number(user?.outstandingBalance || 0)
  const creditLimitReached = creditLimit > 0 && currentCredit >= creditLimit
  const creditLimitMessage = 'Your credit limit has been reached. Please clear pending credit before placing another order.'

  const fetchAddresses = async () => {
    try {
      const response = await userService.getAddresses()
      const list = response.data || []
      setAddresses(list)
      const defaultAddress = list.find(a => a.isDefault) || list[0]
      if (defaultAddress) setSelectedAddress(defaultAddress._id)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load addresses')
    }
  }

  useEffect(() => { fetchAddresses() }, [])

  const saveNewAddress = async (data) => {
    setIsSavingAddress(true)
    try {
      const response = await userService.addAddress(data)
      const newAddress = response.data
      setAddresses(prev => [...prev, newAddress])
      setSelectedAddress(newAddress._id)
      setShowAddAddress(false)
      resetForm()
      toast.success('Address saved successfully')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save address')
    } finally {
      setIsSavingAddress(false)
    }
  }

  const selectAddressCoordinates = ({ latitude, longitude }) => {
    setValue('latitude', Number(latitude), { shouldDirty: true })
    setValue('longitude', Number(longitude), { shouldDirty: true })
    toast.success('Location coordinates selected')
  }

  const onSubmit = async () => {
    if (creditLimitReached) {
      toast.error(creditLimitMessage)
      return
    }

    if (!selectedAddress) {
      toast.error('Please select a delivery address')
      return
    }

    const address = addresses.find(a => a._id === selectedAddress)
    if (!address) return toast.error('Selected address is no longer available')

    const orderData = {
      items: cart.items.filter((item)=>!selectedCheckoutIds.length || selectedCheckoutIds.includes(item.product._id)).map(item => ({ product: item.product._id, quantity: item.quantity })),
      shippingAddress: address,
      couponCode: appliedCoupon?.code || undefined
    }

    setIsPlacingOrder(true)
    try {
      const result = await dispatch(createOrder(orderData)).unwrap()
      toast.success('Order placed successfully! 🎉')
      navigate(`/orders/${result.data._id}`)
    } catch (error) {
      const rawMessage = typeof error === 'string'
        ? error
        : (error?.response?.data?.message || error?.message || '')
      toast.error(/credit limit/i.test(rawMessage) ? creditLimitMessage : (rawMessage || 'Unable to place order. Please try again.'))
    } finally {
      setIsPlacingOrder(false)
    }
  }

  // Credits are validated against the customer credit limit by the order API.

  // Check if cart is empty
  if (!cart || cart.items.length === 0) {
    return (
      <div className="container-custom py-16 text-center">
        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <FiShoppingBag className="w-10 h-10 text-gray-300" />
        </div>
        <h2 className="text-2xl font-bold text-dark mb-2">Your cart is empty</h2>
        <p className="text-gray-500 mb-6">Add items to your cart before checking out</p>
        <Link to="/shop" className="btn-primary inline-block">
          Continue Shopping
        </Link>
      </div>
    )
  }

  const checkoutItems = cart.items.filter((item)=>!selectedCheckoutIds.length || selectedCheckoutIds.includes(item.product._id))
  const subtotal = checkoutItems.reduce((sum,item)=>sum+Number(item.product.price||0)*Number(item.quantity||0),0)
  const couponDiscount = Number(appliedCoupon?.discountAmount || 0)
  const delivery = subtotal - couponDiscount > 500 ? 0 : 50
  const grandTotal = Math.max(0, subtotal - couponDiscount + delivery)

  const applyCoupon = async () => {
    const code = couponCode.trim().toUpperCase()
    if (!code) return toast.error('Enter a coupon code')
    setCouponBusy(true)
    try {
      const response = await couponService.validateCoupon(code, subtotal)
      setAppliedCoupon({ ...response.data.coupon, discountAmount: Number(response.data.discountAmount || 0) })
      setCouponCode(response.data.coupon.code)
      toast.success(`Coupon ${response.data.coupon.code} applied`)
    } catch (error) {
      setAppliedCoupon(null)
      toast.error(error?.response?.data?.message || 'Coupon is not valid')
    } finally { setCouponBusy(false) }
  }

  return (
    <div className="container-custom max-w-full py-4 sm:py-6 lg:py-8">
      {/* Header */}
      <div className="mb-4 flex items-center gap-2 sm:mb-6 sm:gap-3">
        <button
          onClick={() => navigate('/cart')}
          className="p-2 rounded-full hover:bg-gray-100 transition-colors"
        >
          <FiArrowLeft className="h-5 w-5 text-gray-500" />
        </button>
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-dark sm:text-2xl">
            <FiCreditCard className="text-primary" />
            Checkout
          </h1>
          <p className="text-sm text-gray-500">
            {cart.items.length} items in your cart
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
        {/* Left Column */}
        <div className="space-y-4 lg:col-span-2 lg:space-y-6">
          {/* Delivery Address */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-gray-100 bg-white p-3.5 shadow-sm sm:p-5 lg:rounded-2xl lg:p-6"
          >
            <h2 className="text-lg font-semibold text-dark flex items-center gap-2 mb-4">
              <FiMapPin className="text-primary" />
              Delivery Address
            </h2>

            <div className="space-y-3">
              {addresses.map(address => (
                <label
                  key={address._id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-all sm:gap-4 sm:p-4 ${selectedAddress === address._id
                    ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                    : 'border-gray-200 hover:bg-gray-50'
                    }`}
                >
                  <input
                    type="radio"
                    name="address"
                    value={address._id}
                    checked={selectedAddress === address._id}
                    onChange={e => setSelectedAddress(e.target.value)}
                    className="mt-1 w-4 h-4 text-primary focus:ring-primary"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-gray-900">{address.fullName}</p>
                      {address.isDefault && (
                        <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">Default</span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500">{address.phone}</p>
                    <p className="text-sm text-gray-500">
                      {address.addressLine1}
                      {address.addressLine2 && `, ${address.addressLine2}`}
                    </p>
                    <p className="text-sm text-gray-500">
                      {address.city}, {address.state} - {address.pincode}
                    </p>
                    {address.landmark && (
                      <p className="text-xs text-gray-400">Landmark: {address.landmark}</p>
                    )}
                    {hasCoordinates(address.latitude, address.longitude) && (
                      <button type="button" onClick={(event) => { event.preventDefault(); event.stopPropagation(); openGoogleMaps(address.latitude, address.longitude) }} className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline">
                        <FiExternalLink /> Open Map
                      </button>
                    )}
                  </div>
                  {selectedAddress === address._id && (
                    <FiCheckCircle className="h-5 w-5 text-primary flex-shrink-0" />
                  )}
                </label>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowAddAddress(!showAddAddress)}
              className="mt-4 text-primary hover:text-primary-dark font-medium text-sm flex items-center gap-2"
            >
              <FiPlus className="h-4 w-4" />
              {showAddAddress ? 'Cancel' : 'Add New Address'}
            </button>

            <AnimatePresence>
              {showAddAddress && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 space-y-3 overflow-hidden"
                >
                  <input type="hidden" {...register('latitude')} />
                  <input type="hidden" {...register('longitude')} />
                  <div className="rounded-lg border border-border bg-gray-50 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-dark">Location (Optional)</p>
                        <p className="text-[11px] text-secondary">Select location first to auto-fill address, city, state and pincode.</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => setAddressMapOpen(true)} className="btn-outline inline-flex h-8 items-center gap-1.5 px-3 text-xs">
                          <FiMapPin /> Select Location
                        </button>
                        {hasCoordinates(selectedLatitude, selectedLongitude) && (
                          <button type="button" onClick={() => openGoogleMaps(selectedLatitude, selectedLongitude)} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700">
                            <FiExternalLink /> Open Map
                          </button>
                        )}
                      </div>
                    </div>
                    {hasCoordinates(selectedLatitude, selectedLongitude) && <p className="mt-2 text-[11px] text-secondary">{Number(selectedLatitude).toFixed(6)}, {Number(selectedLongitude).toFixed(6)}</p>}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <input
                        {...register('fullName', { required: 'Full name is required' })}
                        placeholder="Full Name *"
                        className="input-field"
                      />
                      {errors.fullName && <p className="text-red-500 text-xs mt-1">{errors.fullName.message}</p>}
                    </div>
                    <div>
                      <input
                        {...register('phone', { required: 'Phone is required' })}
                        placeholder="Phone *"
                        className="input-field"
                      />
                      {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone.message}</p>}
                    </div>
                  </div>
                  <input
                    {...register('addressLine1', { required: 'Address is required' })}
                    placeholder="Address Line 1 *"
                    className="input-field"
                  />
                  <input
                    {...register('addressLine2')}
                    placeholder="Address Line 2 (optional)"
                    className="input-field"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      {...register('city', { required: 'City is required' })}
                      placeholder="City *"
                      className="input-field"
                    />
                    <input
                      {...register('state', { required: 'State is required' })}
                      placeholder="State *"
                      className="input-field"
                    />
                    <input
                      {...register('pincode', { required: 'Pincode is required' })}
                      placeholder="Pincode *"
                      className="input-field"
                    />
                  </div>
                  <input
                    {...register('landmark')}
                    placeholder="Landmark (optional)"
                    className="input-field"
                  />
                  <div className="flex gap-3">
                    <button
                      type="button"
                      className="btn-outline flex-1"
                      onClick={() => { setShowAddAddress(false); resetForm() }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isSavingAddress}
                      className="btn-primary flex-1"
                      onClick={handleSubmit(saveNewAddress)}
                    >
                      {isSavingAddress ? 'Saving...' : 'Save Address'}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Products */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-xl border border-gray-100 bg-white p-3.5 shadow-sm sm:p-5 lg:rounded-2xl lg:p-6"
          >
            {/* Wholesale product summary */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-dark">Order Products</h2>
              <Link to="/shop" onClick={() => localStorage.removeItem('checkoutSelectedProducts')} className="btn-outline inline-flex items-center gap-2 px-3 py-2 text-xs"><FiPlus /> Add Product</Link>
            </div>
            <div className="scrollbar-thin mb-4 min-h-[220px] overflow-x-auto rounded-xl border border-border sm:min-h-[260px]">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="bg-cream text-secondary"><tr><th className="px-2 py-2">Product</th><th className="px-2 py-2">Category</th><th className="px-2 py-2 text-center">Qty</th><th className="px-2 py-2">Unit</th><th className="px-2 py-2 text-right">Amount</th><th className="px-2 py-2 text-center">Action</th></tr></thead>
                <tbody className="divide-y divide-border">
                  {checkoutItems.map((item) => (
                    <tr key={item.product._id}>
                      <td className="px-2 py-2 font-medium">{item.product.name}</td>
                      <td className="px-2 py-2 text-secondary">{item.product.category?.name || item.product.brand || '-'}</td>
                      <td className="px-2 py-2">
                        <div className="mx-auto flex w-fit items-center rounded border border-border">
                          <button type="button" onClick={() => item.quantity <= 1 ? dispatch(removeFromCart(item.product._id)) : dispatch(updateCartItem({ productId: item.product._id, quantity: item.quantity - 1 }))} className="p-1.5"><FiMinus /></button>
                          <span className="min-w-8 border-x border-border px-2 py-1 text-center font-semibold">{item.quantity}</span>
                          <button type="button" onClick={() => dispatch(updateCartItem({ productId: item.product._id, quantity: item.quantity + 1 }))} className="p-1.5"><FiPlus /></button>
                        </div>
                      </td>
                      <td className="px-2 py-2 text-secondary">{item.product.unit || 'UNIT'}</td>
                      <td className="px-2 py-2 text-right font-semibold">{formatCurrency(Number(item.product.price || 0) * Number(item.quantity || 0))}</td>
                      <td className="px-2 py-2 text-center"><button type="button" onClick={() => dispatch(removeFromCart(item.product._id))} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label={`Remove ${item.product.name}`}><FiTrash2 /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        </div>

        {/* Right Column - Order Summary */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-1"
        >
          <div className="sticky top-20 rounded-xl border border-gray-100 bg-white p-3.5 shadow-sm sm:p-5 lg:top-24 lg:rounded-2xl lg:p-6">
            <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm"><div className="flex justify-between"><span>Credits</span><b>{formatCurrency(user?.outstandingBalance || 0)}</b></div><div className="mt-1 flex justify-between"><span>Credit limit</span><b>{Number(user?.creditLimit || 0) <= 0 ? '∞ Unlimited' : formatCurrency(user.creditLimit)}</b></div>{Number(user?.creditLimit || 0) > 0 && <div className="mt-1 flex justify-between text-blue-700"><span>Credit available before limit</span><b>{formatCurrency(Math.max(0, Number(user.creditLimit)-Number(user?.outstandingBalance||0)))}</b></div>}</div>




            <div className="mb-5 rounded-xl border border-green-100 bg-green-50/40 p-4">
              <h3 className="mb-2 flex items-center gap-2 font-semibold"><FiTag className="text-green-700" /> Coupon / Offer</h3>
              <div className="flex flex-col gap-2 sm:flex-row"><input value={couponCode} onChange={(e) => { setCouponCode(e.target.value.toUpperCase()); setAppliedCoupon(null) }} className="input-field" placeholder="Enter coupon code" /><button type="button" onClick={applyCoupon} disabled={couponBusy || !couponCode.trim()} className="btn-outline w-full whitespace-nowrap sm:w-auto">{couponBusy ? 'Checking...' : 'Apply'}</button></div>
              {appliedCoupon && <div className="mt-2 flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm text-green-700"><span><b>{appliedCoupon.code}</b> applied · You save {formatCurrency(couponDiscount)}</span><button type="button" onClick={() => { setAppliedCoupon(null); setCouponCode('') }} className="font-semibold text-red-600">Remove</button></div>}
            </div>

            <div className="border-t border-gray-200 pt-4 space-y-2.5">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Subtotal</span>
                <span className="font-medium text-gray-900">{formatCurrency(subtotal)}</span>
              </div>
              {appliedCoupon && <div className="flex justify-between text-sm text-green-700"><span>Coupon {appliedCoupon.code}</span><span className="font-semibold">-{formatCurrency(couponDiscount)}</span></div>}
              <div className="flex justify-between text-sm">
                <span className="text-gray-500 flex items-center gap-1">
                  <FiTruck className="h-3.5 w-3.5" />
                  Delivery
                </span>
                <span className={`font-medium ${delivery === 0 ? 'text-green-600' : 'text-gray-900'}`}>
                  {delivery === 0 ? 'FREE' : formatCurrency(delivery)}
                </span>
              </div>
              <div className="rounded-lg bg-green-50 px-3 py-2 text-xs font-medium text-green-700">All taxes are included in the product prices shown above.</div>

              {subtotal > 0 && subtotal < 500 && (
                <div className="bg-yellow-50 rounded-lg p-3 text-xs text-yellow-700">
                  Add items worth ₹{formatCurrency(500 - subtotal)} more for free delivery
                </div>
              )}

              <div className="border-t border-gray-200 pt-3 mt-2">
                <div className="flex justify-between text-base font-bold">
                  <span>Grand Total</span>
                  <span className="text-primary">{formatCurrency(grandTotal)}</span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isPlacingOrder}
              className="btn-primary w-full mt-6 flex items-center justify-center gap-2 py-3.5"
            >
              {isPlacingOrder ? (
                <>
                  <span className="animate-spin">⏳</span>
                  Placing Order...
                </>
              ) : (
                <>
                  Place Order
                  <FiChevronRight className="h-4 w-4" />
                </>
              )}
            </button>

            <div className="mt-4 flex items-center justify-center gap-4 text-xs text-gray-400">
              <div className="flex items-center gap-1.5">
                <FiShield className="h-3.5 w-3.5" />
                Secure Checkout
              </div>
              <div className="flex items-center gap-1.5">
                <FiClock className="h-3.5 w-3.5" />
                24/7 Support
              </div>
            </div>
          </div>
        </motion.div>
      </form>
      <LocationPickerModal
        isOpen={addressMapOpen}
        onClose={() => setAddressMapOpen(false)}
        latitude={selectedLatitude}
        longitude={selectedLongitude}
        onSelect={selectAddressCoordinates}
        title="Select Delivery Location"
      />
    </div>
  )
}

export default Checkout