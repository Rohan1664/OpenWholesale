import { useCallback, useEffect, useState } from 'react'
import { FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi'
import toast from 'react-hot-toast'
import DataTable from '../../components/admin/DataTable'
import AdminListToolbar, { FilterSelect } from '../../components/admin/AdminListToolbar'
import AdminEntityModal from '../../components/admin/AdminEntityModal'
import CategoryDetailModal from '../../components/admin/CategoryDetailModal'
import ViewModeToggle from '../../components/admin/ViewModeToggle'
import CardPagination from '../../components/admin/CardPagination'
import ImageDropzone from '../../components/admin/ImageDropzone'
import ReloadButton from '../../components/admin/ReloadButton'
import categoryService from '../../services/categoryService'
import useDebouncedValue from '../../hooks/useDebouncedValue'
import { formatDate } from '../../utils/formatDate'
import useStaffContext from '../../hooks/useStaffContext'
import { CACHE_TTL, adminCacheKey, invalidateAdminCache, readAdminCache, writeAdminCache } from '../../stores/useAdminCacheStore'

const initial = { search: '', sortBy: 'displayOrder', sortOrder: 'asc', page: 1, pageSize: 20 }
const empty = { name: '', description: '', sticker: '', displayOrder: 0, image: null }

const Categories = () => {
  const { isPartner } = useStaffContext()
  const [query, setQuery] = useState(initial)
  const search = useDebouncedValue(query.search)
  const [rows, setRows] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, pages: 1, total: 0 })
  const [loading, setLoading] = useState(false)
  const [view, setView] = useState('table')
  const [detail, setDetail] = useState(null)
  const [modal, setModal] = useState({ open: false, category: null })
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async (force = false) => {
    const params = { paginated: true, search: search || undefined, sortBy: query.sortBy, sortOrder: query.sortOrder, page: query.page, pageSize: query.pageSize }
    const cacheKey = adminCacheKey('categories', params)
    if (!force) {
      const cached = readAdminCache(cacheKey, CACHE_TTL.THREE_HOURS)
      if (cached) {
        const d = cached || {}
        setRows(d.categories || [])
        setPagination({ page: d.page || 1, pageSize: d.pageSize || query.pageSize, pages: d.pages || 1, total: d.total || 0 })
        setLoading(false)
        return
      }
    }
    setLoading(true)
    try {
      const response = await categoryService.getCategories(params)
      const d = response.data || {}
      setRows(d.categories || [])
      setPagination({ page: d.page || 1, pageSize: d.pageSize || query.pageSize, pages: d.pages || 1, total: d.total || 0 })
      writeAdminCache(cacheKey, d)
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to load categories') }
    finally { setLoading(false) }
  }, [search, query.sortBy, query.sortOrder, query.page, query.pageSize])

  useEffect(() => { load() }, [load])
  useEffect(() => { setQuery((q) => ({ ...q, page: 1 })) }, [search])

  const open = (category = null) => {
    setModal({ open: true, category })
    setForm(category ? { name: category.name || '', description: category.description || '', sticker: category.sticker || '', displayOrder: category.displayOrder || 0, image: null } : empty)
  }

  const save = async (e) => {
    e.preventDefault()
    if (!form.name) { toast.error('Category name is required'); return }
    setSaving(true)
    try {
      const body = new FormData(); body.append('name', form.name); body.append('description', form.description || ''); body.append('sticker', form.sticker || ''); body.append('displayOrder', form.displayOrder || 0); if (form.image) body.append('image', form.image);
      modal.category ? await categoryService.updateCategory(modal.category._id, body) : await categoryService.createCategory(body)
      toast.success(modal.category ? 'Category updated' : 'Category added')
      setModal({ open: false, category: null })
      invalidateAdminCache('categories')
      invalidateAdminCache('products')
      invalidateAdminCache('inventory')
      invalidateAdminCache('dashboard')
      await load(true)
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to save category') }
    finally { setSaving(false) }
  }

  const remove = async (c) => {
    if (!window.confirm(`Delete ${c.name}?`)) return
    try { await categoryService.deleteCategory(c._id); toast.success('Category deleted'); invalidateAdminCache('categories'); invalidateAdminCache('products'); invalidateAdminCache('inventory'); invalidateAdminCache('dashboard'); await load(true) }
    catch (error) { toast.error(error?.response?.data?.message || 'Unable to delete category') }
  }

  const columns = [
    { key: 'sticker', label: 'Sticker', render: (c) => c.image?.url ? <img src={c.image.url} alt={c.name} className="h-10 w-10 rounded-lg object-cover" /> : <span className="text-2xl">{c.sticker || '📦'}</span> },
    { key: 'name', label: 'Category', sortable: true, render: (c) => <div className="min-w-40"><p className="font-semibold">{c.name}</p><p className="text-xs text-secondary">{c.slug}</p></div> },
    { key: 'description', label: 'Description', render: (c) => <p className="max-w-xl truncate">{c.description || '—'}</p> },
    { key: 'displayOrder', label: 'Display Order', sortable: true },
    { key: 'createdAt', label: 'Created', sortable: true, render: (c) => formatDate(c.createdAt) },
    ...(!isPartner ? [{ key: 'actions', label: 'Actions', compact: true, className: 'whitespace-nowrap', render: (c) => <div className="flex gap-1"><button title="Edit" onClick={(event) => { event.stopPropagation(); open(c) }} className="rounded-lg border border-border p-2"><FiEdit2 /></button><button title="Delete" onClick={(event) => { event.stopPropagation(); remove(c) }} className="rounded-lg border border-border p-2 text-red-600"><FiTrash2 /></button></div> }] : []),
  ]

  const change = (key, value) => setQuery((q) => ({ ...q, [key]: value, page: 1 }))

  return <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-xl font-bold sm:text-2xl">Categories</h2><p className="text-xs text-secondary">Table/card view, category stickers, search, sorting and pagination</p></div>
      <div className="flex items-center gap-2"><ReloadButton onClick={() => load(true)} loading={loading} /><ViewModeToggle value={view} onChange={setView} />{!isPartner && <button onClick={() => open()} className="btn-primary flex items-center gap-2"><FiPlus /> Add Category</button>}</div>
    </div>

    <AdminListToolbar search={query.search} onSearchChange={(v) => change('search', v)} searchPlaceholder="Search category or description..." onReset={() => setQuery(initial)}>
      <FilterSelect label="Sort" value={query.sortBy} onChange={(v) => change('sortBy', v)}><option value="displayOrder">Display order</option><option value="name">Name</option><option value="createdAt">Created</option><option value="updatedAt">Updated</option></FilterSelect>
      <FilterSelect label="Order" value={query.sortOrder} onChange={(v) => change('sortOrder', v)}><option value="asc">Ascending</option><option value="desc">Descending</option></FilterSelect>
    </AdminListToolbar>

    {view === 'table' ? (
      <DataTable columns={columns} rows={rows} loading={loading} onRowClick={setDetail} sortBy={query.sortBy} sortOrder={query.sortOrder} onSort={(sortBy, sortOrder) => setQuery((q) => ({ ...q, sortBy, sortOrder, page: 1 }))} pagination={pagination} onPageChange={(page) => setQuery((q) => ({ ...q, page }))} onPageSizeChange={(pageSize) => setQuery((q) => ({ ...q, pageSize, page: 1 }))} />
    ) : (
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
          {loading ? <div className="flex h-full items-center justify-center text-secondary">Loading categories...</div> : rows.length === 0 ? <div className="rounded-xl border border-border bg-white p-12 text-center text-secondary">No categories found</div> : <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{rows.map((category) => <article key={category._id} onClick={() => setDetail(category)} className="cursor-pointer rounded-xl border border-border bg-white p-4 shadow-soft transition hover:border-primary/40 hover:shadow-medium"><div className="flex items-start gap-3"><div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cream-light text-3xl">{category.image?.url ? <img src={category.image.url} alt={category.name} className="h-full w-full object-cover" /> : (category.sticker || '📦')}</div><div className="min-w-0 flex-1"><h3 className="truncate font-semibold">{category.name}</h3><p className="text-xs text-secondary">Order {category.displayOrder ?? 0}</p><p className="mt-2 line-clamp-2 text-sm text-secondary">{category.description || 'No description'}</p></div></div><div className="mt-4 flex items-center justify-between border-t border-border pt-3"><span className="text-xs text-secondary">{formatDate(category.createdAt)}</span>{!isPartner && <div className="flex gap-1"><button title="Edit" onClick={(e) => { e.stopPropagation(); open(category) }} className="rounded-lg border border-border p-2"><FiEdit2 /></button><button title="Delete" onClick={(e) => { e.stopPropagation(); remove(category) }} className="rounded-lg border border-border p-2 text-red-600"><FiTrash2 /></button></div>}</div></article>)}</div>}
        </div>
        <CardPagination pagination={pagination} onPageChange={(page) => setQuery((q) => ({ ...q, page }))} onPageSizeChange={(pageSize) => setQuery((q) => ({ ...q, pageSize, page: 1 }))} />
      </div>
    )}

    {!isPartner && <AdminEntityModal isOpen={modal.open} onClose={() => setModal({ open: false, category: null })} title={modal.category ? 'Edit Category' : 'Add Category'}>
      <form onSubmit={save} className="space-y-4">
        <label className="block"><span className="mb-1 block text-sm font-medium">Category Name *</span><input className="input-field" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></label>
        <label className="block"><span className="mb-1 block text-sm font-medium">Description</span><textarea rows="3" className="input-field" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></label>
        <ImageDropzone
          label="Category Image"
          files={form.image ? [form.image] : []}
          onFilesChange={(files) => setForm((current) => ({ ...current, image: files?.[0] || null }))}
          existingUrl={modal.category?.image?.url || ''}
          hint="Drag category image here or click to browse"
        />
        <div className="grid grid-cols-2 gap-3"><label><span className="mb-1 block text-sm font-medium">Sticker</span><input className="input-field" value={form.sticker} onChange={(e) => setForm((f) => ({ ...f, sticker: e.target.value }))} placeholder="Leave blank for unique auto sticker" /><span className="mt-1 block text-xs text-secondary">Blank = next different available sticker.</span></label><label><span className="mb-1 block text-sm font-medium">Display Order</span><input type="number" min="0" className="input-field" value={form.displayOrder} onChange={(e) => setForm((f) => ({ ...f, displayOrder: e.target.value }))} /></label></div>
        <div className="flex justify-end gap-2 border-t border-border pt-4"><button type="button" className="btn-outline" onClick={() => setModal({ open: false, category: null })}>Cancel</button><button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Category'}</button></div>
      </form>
    </AdminEntityModal>}
    <CategoryDetailModal isOpen={Boolean(detail)} category={detail} onClose={() => setDetail(null)} />
  </div>
}

export default Categories
