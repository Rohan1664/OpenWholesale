import { useCallback, useEffect, useState } from 'react'
import { FiCalendar, FiEdit2, FiExternalLink, FiImage, FiPlus, FiTrash2 } from 'react-icons/fi'
import toast from 'react-hot-toast'
import adminService from '../../services/adminService'
import Loader from '../../components/common/Loader'
import Modal from '../../components/common/Modal'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import ImageDropzone from '../../components/admin/ImageDropzone'
import ReloadButton from '../../components/admin/ReloadButton'
import AdminListToolbar, { FilterSelect } from '../../components/admin/AdminListToolbar'
import useDebouncedValue from '../../hooks/useDebouncedValue'
import { CACHE_TTL, adminCacheKey, invalidateAdminCache, readAdminCache, writeAdminCache } from '../../stores/useAdminCacheStore'

const emptyForm = {
  title: '', subtitle: '', buttonText: 'View Offer', link: '', bannerType: 'promotional',
  targetDevice: 'all', isActive: true, startDate: '', endDate: '',
}
const initialFilter = { search: '', bannerType: '', targetDevice: '', isActive: '' }
const formatDateForInput = (date) => {
  if (!date) return ''
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return ''
  const local = new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}
const formatDate = (date) => date ? new Date(date).toLocaleString('en-IN') : ''

const Banners = () => {
  const [filters, setFilters] = useState(initialFilter)
  const search = useDebouncedValue(filters.search)
  const [banners, setBanners] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [editingBanner, setEditingBanner] = useState(null)
  const [deletingBanner, setDeletingBanner] = useState(null)
  const [formData, setFormData] = useState(emptyForm)
  const [imageFiles, setImageFiles] = useState([])

  const fetchBanners = useCallback(async (force = false) => {
    const params = {
      search: search || undefined,
      bannerType: filters.bannerType || undefined,
      targetDevice: filters.targetDevice || undefined,
      isActive: filters.isActive || undefined,
    }
    const cacheKey = adminCacheKey('banners', params)
    if (!force) {
      const cached = readAdminCache(cacheKey, CACHE_TTL.TWELVE_HOURS)
      if (cached) { setBanners(cached); setIsLoading(false); return }
    }
    try {
      setIsLoading(true)
      const response = await adminService.getBanners(params)
      const list = response.data || []
      setBanners(list)
      writeAdminCache(cacheKey, list)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch banners')
    } finally { setIsLoading(false) }
  }, [search, filters.bannerType, filters.targetDevice, filters.isActive])

  useEffect(() => { fetchBanners() }, [fetchBanners])

  const openAdd = () => { setEditingBanner(null); setFormData(emptyForm); setImageFiles([]); setShowModal(true) }
  const openEdit = (banner) => {
    setEditingBanner(banner)
    setFormData({
      title: banner.title || '', subtitle: banner.subtitle || '', buttonText: banner.buttonText || 'View Offer',
      link: banner.link || '', bannerType: banner.bannerType || 'promotional', targetDevice: banner.targetDevice || 'all',
      isActive: banner.isActive ?? true, startDate: formatDateForInput(banner.startDate), endDate: formatDateForInput(banner.endDate),
    })
    setImageFiles([]); setShowModal(true)
  }
  const closeModal = () => { if (!isSaving) { setShowModal(false); setEditingBanner(null); setFormData(emptyForm); setImageFiles([]) } }
  const updateForm = (key, value) => setFormData((current) => ({ ...current, [key]: value }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!formData.title.trim()) return toast.error('Please enter a banner title')
    if (!editingBanner && !imageFiles[0]) return toast.error('Please select a banner image')
    if (formData.startDate && formData.endDate && new Date(formData.endDate) < new Date(formData.startDate)) return toast.error('End date cannot be before start date')
    const body = new FormData()
    for (const key of ['title', 'subtitle', 'buttonText', 'link', 'bannerType', 'targetDevice', 'isActive', 'startDate', 'endDate']) {
      if (formData[key] !== '') body.append(key, formData[key])
    }
    if (imageFiles[0]) body.append('image', imageFiles[0])
    setIsSaving(true)
    try {
      if (editingBanner) await adminService.updateBanner(editingBanner._id, body)
      else await adminService.createBanner(body)
      toast.success(editingBanner ? 'Banner updated successfully' : 'Banner created successfully')
      invalidateAdminCache('banners')
      closeModal(); await fetchBanners(true)
    } catch (error) { toast.error(error.response?.data?.message || 'Failed to save banner') }
    finally { setIsSaving(false) }
  }

  const handleDelete = async () => {
    if (!deletingBanner) return
    try { await adminService.deleteBanner(deletingBanner._id); toast.success('Banner deleted'); setDeletingBanner(null); invalidateAdminCache('banners'); await fetchBanners(true) }
    catch (error) { toast.error(error.response?.data?.message || 'Failed to delete banner') }
  }

  if (isLoading && !banners.length) return <Loader />

  return <div className="space-y-4">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div><h2 className="text-2xl font-bold">Banners</h2><p className="text-xs text-secondary">Search and filter hero, promotional and popup banners.</p></div>
      <div className="flex items-center gap-2"><ReloadButton onClick={() => fetchBanners(true)} loading={isLoading} /><button onClick={openAdd} className="btn-primary inline-flex items-center justify-center gap-2"><FiPlus /> Add Banner</button></div>
    </div>

    <AdminListToolbar search={filters.search} onSearchChange={(value) => setFilters((current) => ({ ...current, search: value }))} searchPlaceholder="Search title, subtitle or URL..." onReset={() => setFilters(initialFilter)}>
      <FilterSelect label="Type" value={filters.bannerType} onChange={(value) => setFilters((current) => ({ ...current, bannerType: value }))}>
        <option value="">All types</option><option value="hero">Hero</option><option value="promotional">Promotional</option><option value="promo-popup">Promo Popup</option>
      </FilterSelect>
      <FilterSelect label="Device" value={filters.targetDevice} onChange={(value) => setFilters((current) => ({ ...current, targetDevice: value }))}>
        <option value="">All devices</option><option value="all">All</option><option value="desktop">Desktop</option><option value="mobile">Mobile</option>
      </FilterSelect>
      <FilterSelect label="Status" value={filters.isActive} onChange={(value) => setFilters((current) => ({ ...current, isActive: value }))}>
        <option value="">All status</option><option value="true">Active</option><option value="false">Inactive</option>
      </FilterSelect>
    </AdminListToolbar>

    {banners.length === 0 ? <div className="card py-16 text-center text-secondary"><FiImage className="mx-auto mb-3 h-10 w-10" /><p>No banners match the selected filters.</p></div> :
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {banners.map((banner) => <article key={banner._id} className="card overflow-hidden">
          <div className="relative h-44 bg-cream">{banner.image?.url ? <img src={banner.image.url} alt={banner.title} className="h-full w-full object-cover" /> : <FiImage className="absolute inset-0 m-auto h-12 w-12 text-gray-300" />}<span className={`absolute right-3 top-3 rounded-full px-2 py-1 text-xs font-semibold ${banner.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{banner.isActive ? 'Active' : 'Inactive'}</span></div>
          <div className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-2"><div><h3 className="font-semibold">{banner.title}</h3><p className="text-xs text-secondary">{banner.bannerType} · {banner.targetDevice}</p></div><div className="flex gap-1"><button onClick={() => openEdit(banner)} className="rounded-lg border border-border p-2"><FiEdit2 /></button><button onClick={() => setDeletingBanner(banner)} className="rounded-lg border border-border p-2 text-red-600"><FiTrash2 /></button></div></div>
            {banner.subtitle && <p className="line-clamp-2 text-sm text-secondary">{banner.subtitle}</p>}
            {banner.link && <div className="flex items-center gap-1 text-xs text-primary"><FiExternalLink /><span className="truncate">{banner.link}</span></div>}
            {(banner.startDate || banner.endDate) && <div className="rounded-lg bg-cream-light p-2 text-xs text-secondary"><FiCalendar className="mr-1 inline" />{banner.startDate ? formatDate(banner.startDate) : 'Immediately'} → {banner.endDate ? formatDate(banner.endDate) : 'No expiry'}</div>}
          </div>
        </article>)}
      </div>}

    <Modal isOpen={showModal} onClose={closeModal} title={editingBanner ? 'Edit Banner' : 'Add Banner'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block"><span className="mb-1 block text-sm font-medium">Title *</span><input className="input-field" value={formData.title} onChange={(e) => updateForm('title', e.target.value)} /></label>
        <label className="block"><span className="mb-1 block text-sm font-medium">Subtitle</span><textarea className="input-field" rows="3" value={formData.subtitle} onChange={(e) => updateForm('subtitle', e.target.value)} /></label>
        <div className="grid gap-3 sm:grid-cols-2"><label><span className="mb-1 block text-sm font-medium">Button Text</span><input className="input-field" value={formData.buttonText} onChange={(e) => updateForm('buttonText', e.target.value)} /></label><label><span className="mb-1 block text-sm font-medium">URL</span><input className="input-field" value={formData.link} onChange={(e) => updateForm('link', e.target.value)} placeholder="/shop or https://..." /></label></div>
        <div className="grid gap-3 sm:grid-cols-2"><label><span className="mb-1 block text-sm font-medium">Type</span><select className="input-field" value={formData.bannerType} onChange={(e) => updateForm('bannerType', e.target.value)}><option value="hero">Hero</option><option value="promotional">Promotional</option><option value="promo-popup">Promo Popup</option></select></label><label><span className="mb-1 block text-sm font-medium">Device</span><select className="input-field" value={formData.targetDevice} onChange={(e) => updateForm('targetDevice', e.target.value)}><option value="all">All</option><option value="desktop">Desktop</option><option value="mobile">Mobile</option></select></label></div>
        <div className="grid gap-3 sm:grid-cols-2"><label><span className="mb-1 block text-sm font-medium">Start</span><input type="datetime-local" className="input-field" value={formData.startDate} onChange={(e) => updateForm('startDate', e.target.value)} /></label><label><span className="mb-1 block text-sm font-medium">End</span><input type="datetime-local" className="input-field" value={formData.endDate} onChange={(e) => updateForm('endDate', e.target.value)} /></label></div>
        <label className="flex items-center gap-2"><input type="checkbox" checked={formData.isActive} onChange={(e) => updateForm('isActive', e.target.checked)} /> Active</label>
        <ImageDropzone files={imageFiles} onFilesChange={setImageFiles} existingUrl={editingBanner?.image?.url || ''} label="Banner Image" hint="Drag banner image here or click to browse" />
        <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" onClick={closeModal} className="btn-outline">Cancel</button><button disabled={isSaving} className="btn-primary">{isSaving ? 'Saving...' : 'Save Banner'}</button></div>
      </form>
    </Modal>
    <ConfirmDialog isOpen={Boolean(deletingBanner)} onClose={() => setDeletingBanner(null)} onConfirm={handleDelete} title="Delete Banner" message={`Delete ${deletingBanner?.title || 'this banner'}?`} confirmText="Delete" confirmColor="red" />
  </div>
}

export default Banners
