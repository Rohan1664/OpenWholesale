import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import useStaffContext from '../../hooks/useStaffContext'
import { FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi'
import toast from 'react-hot-toast'
import DataTable from '../../components/admin/DataTable'
import AdminListToolbar, { FilterSelect } from '../../components/admin/AdminListToolbar'
import ProductFormModal from '../../components/admin/ProductFormModal'
import ProductDetailModal from '../../components/admin/ProductDetailModal'
import ReloadButton from '../../components/admin/ReloadButton'
import productService from '../../services/productService'
import categoryService from '../../services/categoryService'
import useDebouncedValue from '../../hooks/useDebouncedValue'
import { formatCurrency } from '../../utils/formatCurrency'
import { CACHE_TTL, adminCacheKey, invalidateAdminCache, readAdminCache, writeAdminCache } from '../../stores/useAdminCacheStore'

const initial = { search: '', category: '', stockStatus: '', sortBy: 'createdAt', sortOrder: 'desc', page: 1, pageSize: 20 }

const Products = () => {
  const [searchParams] = useSearchParams()
  const { isPartner } = useStaffContext()
  const [query, setQuery] = useState(() => ({ ...initial, search: searchParams.get('search') || '', stockStatus: searchParams.get('stockStatus') || '' }))
  const debouncedSearch = useDebouncedValue(query.search)
  const [rows, setRows] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, pages: 1, total: 0 })
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [modal, setModal] = useState({ open: false, product: null })
  const [detail, setDetail] = useState(null)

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
    } catch { /* category filter can stay empty while products still load */ }
  }, [])

  useEffect(() => { loadCategories() }, [loadCategories])

  const load = useCallback(async (force = false) => {
    const params = {
      keyword: debouncedSearch || undefined, category: query.category || undefined, stockStatus: query.stockStatus || undefined,
      sortBy: query.sortBy, sortOrder: query.sortOrder, page: query.page, pageSize: query.pageSize,
    }
    const cacheKey = adminCacheKey('products', params)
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
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to load products') }
    finally { setLoading(false) }
  }, [debouncedSearch, query.category, query.stockStatus, query.sortBy, query.sortOrder, query.page, query.pageSize])

  useEffect(() => { load() }, [load])
  useEffect(() => { setQuery((q) => ({ ...q, page: 1 })) }, [debouncedSearch])

  const remove = async (product) => {
    if (!window.confirm(`Delete ${product.name}?`)) return
    try { await productService.deleteProduct(product._id); toast.success('Product deleted'); invalidateAdminCache('products'); invalidateAdminCache('inventory'); invalidateAdminCache('dashboard'); await Promise.all([loadCategories(true), load(true)]) }
    catch (error) { toast.error(error?.response?.data?.message || 'Unable to delete product') }
  }
  const refreshAll = async () => {
    await Promise.all([loadCategories(true), load(true)])
  }
  const handleProductSaved = async () => {
    invalidateAdminCache('products')
    invalidateAdminCache('inventory')
    invalidateAdminCache('dashboard')
    await refreshAll()
  }
  const patch = (key, value) => setQuery((q) => ({ ...q, [key]: value, ...(key !== 'page' ? { page: 1 } : {}) }))

  const columns = [
    { key: 'image', label: 'Image', render: (p) => <img src={p.thumbnail?.url || p.images?.find((image) => image.isMain)?.url || p.images?.[0]?.url || '/placeholder.png'} alt="" className="h-11 w-11 rounded-lg border border-border object-cover" /> },
    { key: 'sku', label: 'Product ID / SKU', sortable: true, render: (p) => <div className="min-w-28"><p className="font-semibold text-primary">{p.productId || '—'}</p><p className="text-xs text-secondary">{p.sku || '—'}</p></div> },
    { key: 'name', label: 'Product', sortable: true, render: (p) => <div className="min-w-44"><p className="font-semibold">{p.title || p.name}</p>{p.title && p.title !== p.name && <p className="text-xs text-secondary">{p.name}</p>}</div> },
    { key: 'category', label: 'Category', render: (p) => <span className="whitespace-nowrap">{p.category?.sticker || '📦'} {p.category?.name || '—'}</span> },
    { key: 'urbanPrice', label: 'Urban Price', sortable: true, render: (p) => formatCurrency(p.urbanPrice ?? p.price) },
    { key: 'ruralPrice', label: 'Rural Price', sortable: true, render: (p) => formatCurrency(p.ruralPrice ?? p.price) },
    { key: 'stock', label: 'Stock', sortable: true, render: (p) => <span className={p.stock === 0 ? 'font-semibold text-red-600' : p.stock <= 10 ? 'font-semibold text-amber-600' : 'font-semibold text-green-700'}>{p.stock} {p.unit}</span> },
    ...(!isPartner ? [{ key: 'actions', label: 'Actions', compact: true, className: 'whitespace-nowrap', render: (p) => <div className="flex gap-1"><button title="Edit" onClick={(event) => { event.stopPropagation(); setModal({ open: true, product: p }) }} className="rounded-lg border border-border p-2 hover:bg-cream"><FiEdit2 /></button><button title="Delete" onClick={(event) => { event.stopPropagation(); remove(p) }} className="rounded-lg border border-border p-2 text-red-600 hover:bg-red-50"><FiTrash2 /></button></div> }] : []),
  ]

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
      <div className="flex shrink-0 items-center justify-between gap-3"><div><h2 className="text-xl font-bold sm:text-2xl">Products</h2><p className="text-xs text-secondary">Urban/rural pricing, images, units and stock master</p></div><div className="flex items-center gap-2"><ReloadButton onClick={refreshAll} loading={loading} />{!isPartner && <button onClick={() => setModal({ open: true, product: null })} className="btn-primary flex items-center gap-2 whitespace-nowrap"><FiPlus /> Add Product</button>}</div></div>
      <div className="grid shrink-0 grid-cols-2 gap-2 lg:grid-cols-4"><Card label="Results" value={pagination.total} /><Card label="Visible Low Stock" value={rows.filter((p) => p.stock > 0 && p.stock <= 10).length} /><Card label="Visible Out of Stock" value={rows.filter((p) => p.stock === 0).length} /><Card label="Page" value={`${pagination.page}/${pagination.pages}`} /></div>
      <AdminListToolbar search={query.search} onSearchChange={(v) => patch('search', v)} searchPlaceholder="Search product, SKU, brand..." onReset={() => setQuery(initial)}>
        <FilterSelect label="Category" value={query.category} onChange={(v) => patch('category', v)}><option value="">All categories</option>{categories.map((c) => <option key={c._id} value={c._id}>{c.sticker} {c.name}</option>)}</FilterSelect>
        <FilterSelect label="Stock" value={query.stockStatus} onChange={(v) => patch('stockStatus', v)}><option value="">All stock</option><option value="in_stock">In stock</option><option value="low_stock">Low stock</option><option value="out_of_stock">Out of stock</option></FilterSelect>
      </AdminListToolbar>
      <DataTable columns={columns} rows={rows} loading={loading} onRowClick={setDetail} sortBy={query.sortBy} sortOrder={query.sortOrder} onSort={(sortBy, sortOrder) => setQuery((q) => ({ ...q, sortBy, sortOrder, page: 1 }))} pagination={pagination} onPageChange={(page) => patch('page', page)} onPageSizeChange={(pageSize) => setQuery((q) => ({ ...q, pageSize, page: 1 }))} />
      {!isPartner && <ProductFormModal isOpen={modal.open} product={modal.product} onClose={() => setModal({ open: false, product: null })} onSaved={handleProductSaved} />}
      <ProductDetailModal isOpen={Boolean(detail)} product={detail} onClose={() => setDetail(null)} />
    </div>
  )
}

const Card = ({ label, value }) => <div className="rounded-xl border border-border bg-white px-4 py-3 shadow-soft"><p className="text-[11px] uppercase tracking-wide text-secondary">{label}</p><p className="mt-1 text-lg font-bold">{value}</p></div>
export default Products
