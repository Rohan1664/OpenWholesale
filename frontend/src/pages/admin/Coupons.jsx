import { useState, useEffect } from 'react'
import { FiPlus, FiEdit2, FiTrash2, FiTag, FiCopy } from 'react-icons/fi'
import adminService from '../../services/adminService'
import Loader from '../../components/common/Loader'
import Modal from '../../components/common/Modal'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import ReloadButton from '../../components/admin/ReloadButton'
import { formatDate } from '../../utils/formatDate'
import toast from 'react-hot-toast'
import { CACHE_TTL, adminCacheKey, invalidateAdminCache, readAdminCache, writeAdminCache } from '../../stores/useAdminCacheStore'

const generateCouponCode = () => { const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ'; const pick=(n)=>Array.from({length:n},()=>letters[Math.floor(Math.random()*letters.length)]).join(''); return `${pick(5)}${Math.floor(100+Math.random()*900)}${pick(1)}${Math.floor(10+Math.random()*90)}` }

const Coupons = () => {
  const [coupons, setCoupons] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingCoupon, setEditingCoupon] = useState(null)
  const [deletingCoupon, setDeletingCoupon] = useState(null)
  const [formData, setFormData] = useState({
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: '',
    minOrderAmount: 0,
    maxDiscountAmount: '',
    startDate: '',
    endDate: '',
    usageLimit: '',
    userUsageLimit: 1
  })

  useEffect(() => {
    fetchCoupons()
  }, [])

  const fetchCoupons = async (force = false) => {
    const cacheKey = adminCacheKey('coupons')
    if (!force) {
      const cached = readAdminCache(cacheKey, CACHE_TTL.TWELVE_HOURS)
      if (cached) { setCoupons(cached); setIsLoading(false); return }
    }
    setIsLoading(true)
    try {
      const response = await adminService.getCoupons()
      const list = response.data || []
      setCoupons(list)
      writeAdminCache(cacheKey, list)
    } catch (error) {
      console.error('Error fetching coupons:', error)
      toast.error('Failed to fetch coupons')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingCoupon) {
        await adminService.updateCoupon(editingCoupon._id, formData)
        toast.success('Coupon updated successfully')
      } else {
        await adminService.createCoupon(formData)
        toast.success('Coupon created successfully')
      }
      setShowModal(false)
      setEditingCoupon(null)
      setFormData({
        code: '',
        description: '',
        discountType: 'percentage',
        discountValue: '',
        minOrderAmount: 0,
        maxDiscountAmount: '',
        startDate: '',
        endDate: '',
        usageLimit: '',
        userUsageLimit: 1
      })
      invalidateAdminCache('coupons')
      await fetchCoupons(true)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save coupon')
    }
  }

  const handleDelete = async () => {
    try {
      await adminService.deleteCoupon(deletingCoupon._id)
      toast.success('Coupon deleted successfully')
      setDeletingCoupon(null)
      invalidateAdminCache('coupons')
      await fetchCoupons(true)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete coupon')
    }
  }

  const copyCouponCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code)
      toast.success(`Coupon ${code} copied`)
    } catch {
      const input = document.createElement('input')
      input.value = code
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      input.remove()
      toast.success(`Coupon ${code} copied`)
    }
  }

  if (isLoading) {
    return <Loader />
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Coupons</h2>
        <div className="flex items-center gap-2">
          <ReloadButton onClick={() => fetchCoupons(true)} loading={isLoading} />
          <button
            onClick={() => {
              setEditingCoupon(null)
              setShowModal(true)
            }}
            className="btn-primary flex items-center"
          >
            <FiPlus className="mr-2" />
            Add Coupon
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {coupons.map(coupon => (
          <div key={coupon._id} className="card p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-cream rounded-lg flex items-center justify-center">
                  <FiTag className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-lg">{coupon.code}</p>
                    <button
                      type="button"
                      onClick={() => copyCouponCode(coupon.code)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-xs font-semibold text-secondary hover:border-primary hover:text-primary"
                      title="Copy coupon code"
                    >
                      <FiCopy className="h-3.5 w-3.5" /> Copy
                    </button>
                  </div>
                  <p className="text-sm text-secondary">{coupon.description}</p>
                </div>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => {
                    setEditingCoupon(coupon)
                    setFormData({
                      code: coupon.code,
                      description: coupon.description,
                      discountType: coupon.discountType,
                      discountValue: coupon.discountValue,
                      minOrderAmount: coupon.minOrderAmount,
                      maxDiscountAmount: coupon.maxDiscountAmount,
                      startDate: coupon.startDate?.split('T')[0],
                      endDate: coupon.endDate?.split('T')[0],
                      usageLimit: coupon.usageLimit,
                      userUsageLimit: coupon.userUsageLimit
                    })
                    setShowModal(true)
                  }}
                  className="p-2 text-secondary hover:text-primary"
                >
                  <FiEdit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDeletingCoupon(coupon)}
                  className="p-2 text-red-600 hover:text-red-700"
                >
                  <FiTrash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-secondary mb-1">Discount</p>
                <p className="font-medium">
                  {coupon.discountType === 'percentage' ? `${coupon.discountValue}%` : `₹${coupon.discountValue}`}
                </p>
              </div>
              <div>
                <p className="text-secondary mb-1">Min Order</p>
                <p className="font-medium">₹{coupon.minOrderAmount}</p>
              </div>
              <div>
                <p className="text-secondary mb-1">Valid Till</p>
                <p className="font-medium">{formatDate(coupon.endDate)}</p>
              </div>
              <div>
                <p className="text-secondary mb-1">Status</p>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  coupon.isActive ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'
                }`}>
                  {coupon.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingCoupon ? 'Edit Coupon' : 'Add Coupon'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Code</label>
            <div className="flex gap-2"><input
              type="text"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
              className="input-field"
            /><button type="button" className="btn-outline whitespace-nowrap" onClick={()=>setFormData({...formData,code:generateCouponCode()})}>Auto Generate</button></div>
            <p className="mt-1 text-xs text-secondary">Format: AAAAA123Q22</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <input
              type="text"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Discount Type</label>
              <select
                value={formData.discountType}
                onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
                className="input-field"
              >
                <option value="percentage">Percentage</option>
                <option value="fixed">Fixed Amount</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Discount Value</label>
              <input
                type="number"
                value={formData.discountValue}
                onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                className="input-field"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Min Order Amount</label>
              <input
                type="number"
                value={formData.minOrderAmount}
                onChange={(e) => setFormData({ ...formData, minOrderAmount: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Max Discount</label>
              <input
                type="number"
                value={formData.maxDiscountAmount}
                onChange={(e) => setFormData({ ...formData, maxDiscountAmount: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Start Date</label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">End Date</label>
              <input
                type="date"
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                className="input-field"
                required
              />
            </div>
          </div>
          <button type="submit" className="btn-primary w-full">
            {editingCoupon ? 'Update Coupon' : 'Create Coupon'}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deletingCoupon}
        onClose={() => setDeletingCoupon(null)}
        onConfirm={handleDelete}
        title="Delete Coupon"
        message={`Are you sure you want to delete coupon "${deletingCoupon?.code}"?`}
        confirmText="Delete"
      />
    </div>
  )
}

export default Coupons
