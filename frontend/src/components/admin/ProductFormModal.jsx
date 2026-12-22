import { useEffect, useMemo, useRef, useState } from 'react'
import { FiEdit2, FiPlus, FiTrash2, FiUploadCloud, FiX } from 'react-icons/fi'
import toast from 'react-hot-toast'
import AdminEntityModal from './AdminEntityModal'
import categoryService from '../../services/categoryService'
import productService from '../../services/productService'
import unitService from '../../services/unitService'

const blank = {
  name: '', nameHi: '', description: '', descriptionHi: '', shortDescription: '', shortDescriptionHi: '', urbanPrice: '', ruralPrice: '', originalPrice: '',
  openingInventory: '', category: '', unit: '', brand: 'OpenWholesale', isRefundable: false,
}

const ProductFormModal = ({ isOpen, onClose, product, onSaved }) => {
  const editing = Boolean(product?._id)
  const fileInputRef = useRef(null)
  const [form, setForm] = useState(blank)
  const [categories, setCategories] = useState([])
  const [units, setUnits] = useState([])
  const [files, setFiles] = useState([])
  const [mainIndex, setMainIndex] = useState(0)
  const [existingMain, setExistingMain] = useState('')
  const [dragging, setDragging] = useState(false)
  const [saving, setSaving] = useState(false)
  const [unitName, setUnitName] = useState('')
  const [editingUnit, setEditingUnit] = useState(null)

  const loadMasters = async () => {
    try {
      const [catRes, unitRes] = await Promise.all([categoryService.getCategories(), unitService.getUnits()])
      setCategories(Array.isArray(catRes.data) ? catRes.data : catRes.data?.categories || [])
      setUnits(unitRes.data || [])
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to load categories/units')
    }
  }

  useEffect(() => {
    if (!isOpen) return
    loadMasters()
    if (product) {
      setForm({
        name: product.name || '', nameHi: product.nameHi || '', description: product.description || '', descriptionHi: product.descriptionHi || '', shortDescription: product.shortDescription || '', shortDescriptionHi: product.shortDescriptionHi || '',
        urbanPrice: product.urbanPrice ?? product.price ?? '', ruralPrice: product.ruralPrice ?? product.price ?? '',
        originalPrice: product.originalPrice ?? '', openingInventory: product.openingInventory ?? product.stock ?? '',
        category: product.category?._id || product.category || '', unit: product.unit || '', brand: product.brand || 'OpenWholesale', isRefundable: Boolean(product.isRefundable),
      })
      const main = product.images?.find((image) => image.isMain) || product.thumbnail
      setExistingMain(main?.public_id || '')
    } else {
      setForm(blank)
      setExistingMain('')
    }
    setFiles([])
    setMainIndex(0)
    setEditingUnit(null)
    setUnitName('')
    setDragging(false)
  }, [isOpen, product])

  const previews = useMemo(() => files.map((file) => ({ file, url: URL.createObjectURL(file) })), [files])
  useEffect(() => () => previews.forEach((item) => URL.revokeObjectURL(item.url)), [previews])

  const change = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const addImages = (incoming) => {
    const next = Array.from(incoming || []).filter((file) => file.type?.startsWith('image/'))
    if (!next.length) return
    setFiles((current) => [...current, ...next].slice(0, 10))
  }

  const removeImage = (index) => {
    setFiles((current) => current.filter((_, i) => i !== index))
    setMainIndex((current) => {
      if (index < current) return current - 1
      if (index === current) return 0
      return current
    })
  }

  const manageUnit = async () => {
    const name = unitName.trim().toUpperCase()
    if (!name) return
    try {
      if (editingUnit) await unitService.updateUnit(editingUnit._id, { name })
      else await unitService.createUnit({ name })
      setForm((current) => ({ ...current, unit: name }))
      setUnitName('')
      setEditingUnit(null)
      await loadMasters()
      toast.success(editingUnit ? 'Unit updated' : 'Unit added')
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to save unit') }
  }

  const removeUnit = async (unit) => {
    if (!window.confirm(`Delete unit ${unit.name}?`)) return
    try { await unitService.deleteUnit(unit._id); await loadMasters(); toast.success('Unit deleted') }
    catch (error) { toast.error(error?.response?.data?.message || 'Unable to delete unit') }
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!form.name || !form.description || !form.category || !form.unit || form.urbanPrice === '' || form.ruralPrice === '' || form.openingInventory === '') {
      toast.error('Name, description, category, unit, urban price, rural price and opening inventory are required')
      return
    }
    if (!editing && files.length === 0) {
      toast.error('Add at least one product image')
      return
    }
    const data = new FormData()
    Object.entries(form).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) data.append(key, value)
    })
    if (!editing) data.append('stock', form.openingInventory || 0)
    files.forEach((file) => data.append('images', file))
    if (files.length) data.append('mainImageIndex', String(Math.min(mainIndex, files.length - 1)))
    else if (editing && existingMain) data.append('mainImagePublicId', existingMain)

    setSaving(true)
    try {
      if (editing) await productService.updateProduct(product._id, data)
      else await productService.createProduct(data)
      toast.success(editing ? 'Product updated' : 'Product added')
      onSaved?.()
      onClose()
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to save product') }
    finally { setSaving(false) }
  }

  return (
    <AdminEntityModal isOpen={isOpen} onClose={onClose} title={editing ? 'Edit Product' : 'Add Product'} size="2xl">
      <form onSubmit={submit} className="space-y-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Input label="Name *" value={form.name} onChange={(v) => change('name', v)} placeholder="Product name" />
          <Input label="Urban Price *" type="number" value={form.urbanPrice} onChange={(v) => change('urbanPrice', v)} min="0" step="0.01" />
          <Input label="Rural Price *" type="number" value={form.ruralPrice} onChange={(v) => change('ruralPrice', v)} min="0" step="0.01" />
          <Input label="MRP / Original Price" type="number" value={form.originalPrice} onChange={(v) => change('originalPrice', v)} min="0" step="0.01" />
          <Input label="Brand" value={form.brand} onChange={(v) => change('brand', v)} />
          <Input label="Opening Inventory *" type="number" value={form.openingInventory} onChange={(v) => change('openingInventory', v)} min="0" disabled={editing} hint={editing ? 'Opening inventory is preserved. Use Fast Inventory Edit for current stock.' : 'Initial stock is created from this value.'} />
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Refundable</span>
            <select className="input-field" value={String(form.isRefundable)} onChange={(e) => change('isRefundable', e.target.value === 'true')}>
              <option value="false">No (default)</option>
              <option value="true">Yes</option>
            </select>
            <span className="mt-1 block text-xs text-secondary">Controls the refundable status shown on the customer product detail page.</span>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Category *</span>
            <select className="input-field" value={form.category} onChange={(e) => change('category', e.target.value)}>
              <option value="">Select category</option>
              {categories.map((category) => <option key={category._id} value={category._id}>{category.sticker} {category.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Unit *</span>
            <input list="product-unit-options" className="input-field uppercase" value={form.unit} onChange={(e) => change('unit', e.target.value.toUpperCase())} placeholder="Select or type e.g. PKT" />
            <datalist id="product-unit-options">{units.map((unit) => <option key={unit._id} value={unit.name} />)}</datalist>
            <span className="mt-1 block text-xs text-secondary">If the typed unit does not exist, it is created automatically on product save.</span>
          </label>
          <label className="md:col-span-2">
            <span className="mb-1 block text-sm font-medium">Description *</span>
            <textarea rows="3" className="input-field" value={form.description} onChange={(e) => change('description', e.target.value)} placeholder="Product description" />
          </label>
        </div>

        <section className="rounded-xl border border-border bg-cream-light p-4">
          <div className="mb-3"><h4 className="font-semibold">Unit Manager</h4><p className="text-xs text-secondary">Add, rename or delete reusable units from the same product popup.</p></div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input className="input-field h-10 flex-1 uppercase" placeholder="e.g. PKT, KG, BOX" value={unitName} onChange={(e) => setUnitName(e.target.value.toUpperCase())} />
            <button type="button" onClick={manageUnit} className="btn-outline flex h-10 items-center justify-center gap-2"><FiPlus /> {editingUnit ? 'Save Unit' : 'Add Unit'}</button>
            {editingUnit && <button type="button" onClick={() => { setEditingUnit(null); setUnitName('') }} className="btn-outline h-10">Cancel</button>}
          </div>
          <div className="no-scrollbar mt-3 flex max-h-28 flex-wrap gap-2 overflow-y-auto">
            {units.map((unit) => <span key={unit._id} className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1.5 text-xs font-semibold">{unit.name}<button type="button" title="Edit unit" onClick={() => { setEditingUnit(unit); setUnitName(unit.name) }}><FiEdit2 /></button><button type="button" title="Delete unit" className="text-red-600" onClick={() => removeUnit(unit)}><FiTrash2 /></button></span>)}
          </div>
        </section>

        <section>
          <div className="mb-2"><h4 className="font-semibold">Product Images *</h4><p className="text-xs text-secondary">Drop or select up to 10 images. Click an image to make it the main cover image used everywhere.</p></div>
          {editing && product?.images?.length > 0 && files.length === 0 && (
            <div className="mb-3 flex flex-wrap gap-3">
              {product.images.map((image) => <button key={image.public_id || image.url} type="button" onClick={() => setExistingMain(image.public_id)} className={`relative h-20 w-20 overflow-hidden rounded-xl border-2 ${existingMain === image.public_id ? 'border-primary' : 'border-border'}`}><img src={image.url} alt="Existing product" className="h-full w-full object-cover" />{existingMain === image.public_id && <span className="absolute inset-x-0 bottom-0 bg-primary py-0.5 text-[9px] text-white">MAIN</span>}</button>)}
            </div>
          )}
          <div
            onDragEnter={(e) => { e.preventDefault(); setDragging(true) }}
            onDragOver={(e) => e.preventDefault()}
            onDragLeave={(e) => { e.preventDefault(); if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false) }}
            onDrop={(e) => { e.preventDefault(); setDragging(false); addImages(e.dataTransfer.files) }}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-xl border-2 border-dashed p-5 transition-colors ${dragging ? 'border-primary bg-primary/5' : 'border-border bg-cream-light hover:border-primary/60'}`}
          >
            <input ref={fileInputRef} type="file" multiple accept="image/*" onChange={(e) => { addImages(e.target.files); e.target.value = '' }} className="hidden" />
            <div className="flex items-center justify-center gap-3 text-center"><FiUploadCloud className="h-7 w-7 text-primary" /><div><p className="text-sm font-semibold">Drop product images here</p><p className="text-xs text-secondary">or click to select · JPG/PNG/WEBP · maximum 10</p></div></div>
          </div>
          {editing && files.length > 0 && <p className="mt-1 text-xs text-orange-700">New selected images will replace the current image set when you save.</p>}
          {previews.length > 0 && <div className="mt-3 flex flex-wrap gap-3">{previews.map((item, index) => <div key={`${item.file.name}-${index}`} className={`relative h-24 w-24 overflow-hidden rounded-xl border-2 ${mainIndex === index ? 'border-primary' : 'border-border'}`}><button type="button" onClick={() => setMainIndex(index)} className="h-full w-full"><img src={item.url} alt={`Selected product ${index + 1}`} className="h-full w-full object-cover" />{mainIndex === index && <span className="absolute inset-x-0 bottom-0 bg-primary py-1 text-[9px] font-semibold text-white">MAIN COVER</span>}</button><button type="button" title="Remove image" onClick={() => removeImage(index)} className="absolute right-1 top-1 rounded-full bg-black/65 p-1 text-white"><FiX /></button></div>)}</div>}
        </section>

        <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" className="btn-outline" onClick={onClose}>Cancel</button><button disabled={saving} className="btn-primary">{saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Product'}</button></div>
      </form>
    </AdminEntityModal>
  )
}

const Input = ({ label, value, onChange, hint, ...props }) => (
  <label className="block">
    <span className="mb-1 block text-sm font-medium">{label}</span>
    <input className="input-field" value={value} onChange={(e) => onChange(e.target.value)} {...props} />
    {hint && <span className="mt-1 block text-xs text-secondary">{hint}</span>}
  </label>
)

export default ProductFormModal
