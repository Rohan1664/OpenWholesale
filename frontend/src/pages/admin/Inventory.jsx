import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FiEdit3 } from 'react-icons/fi'
import toast from 'react-hot-toast'
import DataTable from '../../components/admin/DataTable'
import AdminListToolbar, { FilterSelect } from '../../components/admin/AdminListToolbar'
import AdminEntityModal from '../../components/admin/AdminEntityModal'
import ReloadButton from '../../components/admin/ReloadButton'
import productService from '../../services/productService'
import categoryService from '../../services/categoryService'
import useDebouncedValue from '../../hooks/useDebouncedValue'
import { formatCurrency } from '../../utils/formatCurrency'
import { CACHE_TTL, adminCacheKey, invalidateAdminCache, readAdminCache, writeAdminCache } from '../../stores/useAdminCacheStore'

const initial = { search: '', category: '', stockStatus: '', sortBy: 'stock', sortOrder: 'asc', page: 1, pageSize: 20 }

const Inventory = () => {
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState(() => ({ ...initial, stockStatus: searchParams.get('stockStatus') || '' }))
  const search = useDebouncedValue(query.search)
  const [rows, setRows] = useState([])
  const [categories, setCategories] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, pages: 1, total: 0 })
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(null)
  const [stock, setStock] = useState('')
  const [saving, setSaving] = useState(false)

  const loadCategories = useCallback(async (force = false) => {
    const cacheKey = adminCacheKey('categories', { list: 'all' })
    if (!force) {
      const cached = readAdminCache(cacheKey, CACHE_TTL.THREE_HOURS)
      if (cached) { setCategories(cached); return }
    }
    try {
      const response = await categoryService.getCategories()
      const list = Array.isArray(response.data) ? response.data : []
      setCategories(list)
      writeAdminCache(cacheKey, list)
    } catch { /* inventory can still load without category options */ }
  }, [])

  const load = useCallback(async (force = false) => {
    const params = {
      keyword: search || undefined,
      category: query.category || undefined,
      stockStatus: query.stockStatus || undefined,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      page: query.page,
      pageSize: query.pageSize,
    }
    const cacheKey = adminCacheKey('inventory', params)
    if (!force) {
      const cached = readAdminCache(cacheKey, CACHE_TTL.THREE_HOURS)
      if (cached) {
        setRows(cached.products || [])
        setPagination({ page: cached.page || 1, pageSize: cached.pageSize || query.pageSize, pages: cached.pages || 1, total: cached.total || 0 })
        setLoading(false)
        return
      }
    }
    setLoading(true)
    try {
      const response = await productService.getProducts(params)
      const data = response.data || {}
      setRows(data.products || [])
      setPagination({ page: data.page || 1, pageSize: data.pageSize || query.pageSize, pages: data.pages || 1, total: data.total || 0 })
      writeAdminCache(cacheKey, data)
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to load inventory')
    } finally { setLoading(false) }
  }, [search, query.category, query.stockStatus, query.sortBy, query.sortOrder, query.page, query.pageSize])

  useEffect(() => { loadCategories() }, [loadCategories])
  useEffect(() => { load() }, [load])
  useEffect(() => setQuery((current) => ({ ...current, page: 1 })), [search])

  const patch = (key, value) => setQuery((current) => ({ ...current, [key]: value, ...(key !== 'page' ? { page: 1 } : {}) }))
  const refreshAll = async () => Promise.all([loadCategories(true), load(true)])

  const save = async (event) => {
    event.preventDefault()
    const quantity = Number(stock)
    if (!Number.isFinite(quantity) || quantity < 0) { toast.error('Enter a valid stock quantity'); return }
    setSaving(true)
    try {
      await productService.updateStock(editing._id, { stock: quantity })
      toast.success('Inventory updated')
      setEditing(null)
      invalidateAdminCache('inventory')
      invalidateAdminCache('products')
      invalidateAdminCache('dashboard')
      await refreshAll()
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to update inventory')
    } finally { setSaving(false) }
  }

  const stockStatus = (product) => product.stock === 0
    ? <span className="rounded-full bg-red-50 px-2 py-1 text-xs font-semibold text-red-700">Out of stock</span>
    : product.stock <= 10
      ? <span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">Low stock</span>
      : <span className="rounded-full bg-green-50 px-2 py-1 text-xs font-semibold text-green-700">In stock</span>

  const columns = [
    { key: 'name', label: 'Product', sortable: true, render: (product) => <div className="min-w-44"><p className="font-semibold">{product.name}</p><p className="text-xs text-secondary">{product.category?.sticker} {product.category?.name}</p></div> },
    { key: 'stock', label: 'Current Stock', sortable: true, render: (product) => <b>{product.stock} {product.unit}</b> },
    { key: 'urbanPrice', label: 'Urban Price', sortable: true, render: (product) => formatCurrency(product.urbanPrice ?? product.price) },
    { key: 'ruralPrice', label: 'Rural Price', sortable: true, render: (product) => formatCurrency(product.ruralPrice ?? product.price) },
    { key: 'value', label: 'Stock Value', render: (product) => formatCurrency((product.stock || 0) * (product.urbanPrice ?? product.price ?? 0)) },
    { key: 'status', label: 'Status', render: stockStatus },
    { key: 'actions', label: 'Edit', compact: true, className: 'whitespace-nowrap', render: (product) => <button title="Edit stock" aria-label={`Edit stock for ${product.name}`} onClick={() => { setEditing(product); setStock(String(product.stock ?? 0)) }} className="rounded-lg border border-border p-2 text-primary hover:bg-cream"><FiEdit3 /></button> },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-xl font-bold sm:text-2xl">Inventory</h2><p className="text-xs text-secondary">Fast stock correction while order placement continues to reduce inventory automatically</p></div>
        <ReloadButton onClick={refreshAll} loading={loading} />
      </div>
      <AdminListToolbar search={query.search} onSearchChange={(value) => patch('search', value)} onReset={() => setQuery(initial)} searchPlaceholder="Search product or brand...">
        <FilterSelect label="Category" value={query.category} onChange={(value) => patch('category', value)}><option value="">All categories</option>{categories.map((category) => <option key={category._id} value={category._id}>{category.sticker} {category.name}</option>)}</FilterSelect>
        <FilterSelect label="Stock" value={query.stockStatus} onChange={(value) => patch('stockStatus', value)}><option value="">All stock</option><option value="in_stock">In stock</option><option value="low_stock">Low stock</option><option value="out_of_stock">Out of stock</option></FilterSelect>
      </AdminListToolbar>
      <DataTable columns={columns} rows={rows} loading={loading} sortBy={query.sortBy} sortOrder={query.sortOrder} onSort={(sortBy, sortOrder) => setQuery((current) => ({ ...current, sortBy, sortOrder, page: 1 }))} pagination={pagination} onPageChange={(page) => patch('page', page)} onPageSizeChange={(pageSize) => setQuery((current) => ({ ...current, pageSize, page: 1 }))} />
      <AdminEntityModal isOpen={Boolean(editing)} onClose={() => setEditing(null)} title="Fast Inventory Edit">
        <form onSubmit={save} className="space-y-4">
          <div className="rounded-lg bg-cream-light p-3"><p className="font-semibold">{editing?.name}</p><p className="text-xs text-secondary">Unit: {editing?.unit}</p></div>
          <label><span className="mb-1 block text-sm font-medium">Current Stock</span><input type="number" min="0" className="input-field" value={stock} onChange={(event) => setStock(event.target.value)} /></label>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setEditing(null)} className="btn-outline">Cancel</button><button disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Update Stock'}</button></div>
        </form>
      </AdminEntityModal>
    </div>
  )
}

export default Inventory
