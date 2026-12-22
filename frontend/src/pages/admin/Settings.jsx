import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FiSave, FiUpload } from 'react-icons/fi'
import adminService from '../../services/adminService'
import Loader from '../../components/common/Loader'
import ReloadButton from '../../components/admin/ReloadButton'
import toast from 'react-hot-toast'
import { CACHE_TTL, adminCacheKey, invalidateAdminCache, readAdminCache, writeAdminCache } from '../../stores/useAdminCacheStore'

const editableFields = [
  'upiId', 'gstin', 'accountHolderName', 'bankName', 'accountNumber', 'ifscCode', 'branchName',
  'deliveryCharge', 'freeDeliveryAbove', 'orderExpectedShipmentDays', 'refundExpectedShipmentDays', 'taxRate', 'taxIncluded',
  'trustedTitle', 'trustedSubtitle', 'buyMoreTitle', 'buyMoreSubtitle',
]

const Settings = () => {
  const { t } = useTranslation()
  const [settings, setSettings] = useState({
    upiId: '',
    gstin: '',
    accountHolderName: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    branchName: '',
    deliveryCharge: 50,
    freeDeliveryAbove: 500,
    orderExpectedShipmentDays: 3,
    refundExpectedShipmentDays: 3,
    taxRate: 0,
    taxIncluded: true,
    trustedTitle: 'Trusted Wholesale Partner',
    trustedSubtitle: '',
    buyMoreTitle: 'Buy More, Save More',
    buyMoreSubtitle: '',
    qrCode: null,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [storeQR, setStoreQR] = useState(null)

  useEffect(() => { fetchSettings() }, [])

  const fetchSettings = async (force = false) => {
    const cacheKey = adminCacheKey('settings')
    if (!force) {
      const cached = readAdminCache(cacheKey, CACHE_TTL.TWELVE_HOURS)
      if (cached) { setSettings((current) => ({ ...current, ...cached })); setIsLoading(false); return }
    }
    if (force) setIsRefreshing(true)
    else setIsLoading(true)
    try {
      const response = await adminService.getSettings()
      const data = response.data || {}
      setSettings((current) => ({ ...current, ...data }))
      writeAdminCache(cacheKey, data)
    } catch (error) {
      console.error('Error fetching settings:', error)
      toast.error('Failed to fetch settings')
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSaving(true)
    try {
      const body = new FormData()
      editableFields.forEach((key) => {
        const value = settings[key]
        if (value !== undefined && value !== null) body.append(key, value)
      })
      if (storeQR) body.append('image', storeQR)
      const response = await adminService.updateSettings(body)
      setSettings((current) => ({ ...current, ...(response.data || {}) }))
      setStoreQR(null)
      invalidateAdminCache('settings')
      await fetchSettings(true)
      toast.success('Settings updated successfully')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update settings')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) return <Loader />

  return (
    <div className="max-w-full">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-bold">Settings</h2><ReloadButton onClick={() => fetchSettings(true)} loading={isRefreshing} /></div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-5 rounded-xl border border-border bg-white p-6 shadow-soft">
          <div>
            <h3 className="text-lg font-semibold">Payment Settings</h3>
            <p className="mt-1 text-sm text-secondary">These details are shown when Admin or Partner records a payment.</p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label>
              <span className="mb-1 block text-sm font-medium">UPI ID *</span>
              <input
                required
                type="text"
                value={settings.upiId || ''}
                onChange={(e) => setSettings({ ...settings, upiId: e.target.value })}
                className="input-field"
                placeholder="example@upi"
              />
            </label>
            <label>
              <span className="mb-1 block text-sm font-medium">GSTIN</span>
              <input
                type="text"
                value={settings.gstin || ''}
                onChange={(e) => setSettings({ ...settings, gstin: e.target.value })}
                className="input-field"
              />
            </label>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">UPI QR Code</label>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              {storeQR ? (
                <img src={URL.createObjectURL(storeQR)} alt="QR Code" className="h-28 w-28 rounded-lg border border-border object-cover" />
              ) : settings.qrCode?.url ? (
                <img src={settings.qrCode.url} alt="QR Code" className="h-28 w-28 rounded-lg border border-border object-cover" />
              ) : (
                <div className="flex h-28 w-28 items-center justify-center rounded-lg bg-cream">
                  <FiUpload className="h-8 w-8 text-gray-400" />
                </div>
              )}
              <input type="file" accept="image/*" onChange={(e) => setStoreQR(e.target.files?.[0] || null)} className="input-field" />
            </div>
          </div>

          <div className="border-t border-border pt-5">
            <h4 className="mb-4 font-semibold">Bank Transfer Details</h4>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label>
                <span className="mb-1 block text-sm font-medium">Account Holder Name *</span>
                <input required className="input-field" value={settings.accountHolderName || ''} onChange={(e) => setSettings({ ...settings, accountHolderName: e.target.value })} />
              </label>
              <label>
                <span className="mb-1 block text-sm font-medium">Bank Name *</span>
                <input required className="input-field" value={settings.bankName || ''} onChange={(e) => setSettings({ ...settings, bankName: e.target.value })} />
              </label>
              <label>
                <span className="mb-1 block text-sm font-medium">Account Number *</span>
                <input required className="input-field" value={settings.accountNumber || ''} onChange={(e) => setSettings({ ...settings, accountNumber: e.target.value.replace(/\s/g, '') })} inputMode="numeric" />
              </label>
              <label>
                <span className="mb-1 block text-sm font-medium">IFSC Code *</span>
                <input required className="input-field uppercase" value={settings.ifscCode || ''} onChange={(e) => setSettings({ ...settings, ifscCode: e.target.value.toUpperCase() })} />
              </label>
              <label className="md:col-span-2">
                <span className="mb-1 block text-sm font-medium">Branch Name</span>
                <input className="input-field" value={settings.branchName || ''} onChange={(e) => setSettings({ ...settings, branchName: e.target.value })} />
              </label>
            </div>
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-border bg-white p-6 shadow-soft">
          <h3 className="text-lg font-semibold">Customer Home Content</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label><span className="mb-1 block text-sm font-medium">Trusted Title</span><input className="input-field" value={settings.trustedTitle || ''} onChange={(e) => setSettings({ ...settings, trustedTitle: e.target.value })} /></label>
            <label><span className="mb-1 block text-sm font-medium">Buy More Title</span><input className="input-field" value={settings.buyMoreTitle || ''} onChange={(e) => setSettings({ ...settings, buyMoreTitle: e.target.value })} /></label>
          </div>
          <label><span className="mb-1 block text-sm font-medium">Trusted Subtitle</span><textarea className="input-field" rows="2" value={settings.trustedSubtitle || ''} onChange={(e) => setSettings({ ...settings, trustedSubtitle: e.target.value })} /></label>
          <label><span className="mb-1 block text-sm font-medium">Buy More Subtitle</span><textarea className="input-field" rows="2" value={settings.buyMoreSubtitle || ''} onChange={(e) => setSettings({ ...settings, buyMoreSubtitle: e.target.value })} /></label>
        </div>

        <div className="space-y-4 rounded-xl border border-border bg-white p-6 shadow-soft">
          <h3 className="text-lg font-semibold">Delivery & Pricing Settings</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label>
              <span className="mb-1 block text-sm font-medium">Delivery Charge</span>
              <input type="number" value={settings.deliveryCharge ?? 0} onChange={(e) => setSettings({ ...settings, deliveryCharge: e.target.value })} className="input-field" />
            </label>
            <label>
              <span className="mb-1 block text-sm font-medium">Free Delivery Above</span>
              <input type="number" value={settings.freeDeliveryAbove ?? 0} onChange={(e) => setSettings({ ...settings, freeDeliveryAbove: e.target.value })} className="input-field" />
            </label>
            <label>
              <span className="mb-1 block text-sm font-medium">Order Expected Shipment Days</span>
              <input type="number" min="0" step="1" value={settings.orderExpectedShipmentDays ?? 3} onChange={(e) => setSettings({ ...settings, orderExpectedShipmentDays: e.target.value })} className="input-field" />
              <span className="mt-1 block text-xs text-secondary">New orders default to current date + these days.</span>
            </label>
            <label>
              <span className="mb-1 block text-sm font-medium">Return / Refund Expected Shipment Days</span>
              <input type="number" min="0" step="1" value={settings.refundExpectedShipmentDays ?? 3} onChange={(e) => setSettings({ ...settings, refundExpectedShipmentDays: e.target.value })} className="input-field" />
              <span className="mt-1 block text-xs text-secondary">New refund orders default to current date + these days.</span>
            </label>
            <div>
              <span className="mb-1 block text-sm font-medium">Tax Policy</span>
              <div className="input-field flex items-center bg-gray-50 text-gray-700">All taxes are included in product prices</div>
            </div>
          </div>
        </div>

        <button type="submit" disabled={isSaving} className="btn-primary w-full">
          <FiSave className="mr-2 inline-block" />
          {isSaving ? t('common.loading') : 'Save Settings'}
        </button>
      </form>
    </div>
  )
}

export default Settings
