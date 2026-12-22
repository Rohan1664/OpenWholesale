import { useEffect, useMemo, useState } from 'react'
import { FiCheck, FiMinus, FiPlus, FiShoppingBag, FiX } from 'react-icons/fi'
import toast from 'react-hot-toast'
import AdminEntityModal from './AdminEntityModal'
import categoryService from '../../services/categoryService'
import productService from '../../services/productService'
import useDebouncedValue from '../../hooks/useDebouncedValue'
import { formatCurrency } from '../../utils/formatCurrency'

const ProductPickerModal = ({
  isOpen,
  onClose,
  customer,
  initialItems = [],
  onConfirm,
  title = 'Select Products',
}) => {
  const [categories, setCategories] = useState([])
  const [categoryId, setCategoryId] = useState('')
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState({})
  const [reviewOpen, setReviewOpen] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    setCategoryId('')
    setSearch('')
    setReviewOpen(false)
    const next = {}
    initialItems.forEach((item) => {
      const product = item.product || item
      if (product?._id) next[product._id] = { product, quantity: Number(item.quantity || 1) }
    })
    setSelected(next)
    categoryService.getCategories().then((response) => {
      const list = Array.isArray(response?.data) ? response.data : response?.data?.categories || []
      setCategories(list)
    }).catch(() => setCategories([]))
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    let cancelled = false
    const load = async () => {
      setLoading(true)
      try {
        const response = await productService.getProducts({
          keyword: debouncedSearch || undefined,
          category: categoryId || undefined,
          page: 1,
          pageSize: 20,
          sortBy: 'name',
          sortOrder: 'asc',
          inStock: true,
        })
        if (!cancelled) setProducts(response?.data?.products || [])
      } catch (error) {
        if (!cancelled) {
          setProducts([])
          toast.error(error?.response?.data?.message || 'Unable to load products')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [isOpen, categoryId, debouncedSearch])

  const effectivePrice = (product) => Number(
    customer?.isUrban
      ? (product?.urbanPrice ?? product?.price)
      : (product?.ruralPrice ?? product?.price)
  ) || 0

  const toggle = (product) => {
    setSelected((current) => {
      const next = { ...current }
      if (next[product._id]) delete next[product._id]
      else next[product._id] = { product, quantity: 1 }
      return next
    })
  }

  const setQty = (productId, value) => {
    setSelected((current) => {
      const item = current[productId]
      if (!item) return current
      const max = Math.max(1, Number(item.product.stock || 1))
      const quantity = Math.max(1, Math.min(Number(value) || 1, max))
      return { ...current, [productId]: { ...item, quantity } }
    })
  }

  const selectedItems = useMemo(() => Object.values(selected), [selected])
  const total = useMemo(() => selectedItems.reduce((sum, item) => sum + effectivePrice(item.product) * item.quantity, 0), [selectedItems, customer])

  const confirm = () => {
    onConfirm?.(selectedItems)
    onClose?.()
  }

  const QtyControl = ({ item, compact = false }) => (
    <div className="flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
      <button type="button" onClick={() => setQty(item.product._id, item.quantity - 1)} className={`${compact ? 'p-1' : 'p-1.5'} rounded border border-border bg-white hover:bg-cream`}><FiMinus className="h-3.5 w-3.5" /></button>
      <input
        type="number"
        min="1"
        max={item.product.stock || 1}
        value={item.quantity}
        onChange={(event) => setQty(item.product._id, event.target.value)}
        className={`${compact ? 'h-7 w-11 text-xs' : 'h-8 w-14 text-sm'} rounded border border-border px-1 text-center`}
      />
      <button type="button" onClick={() => setQty(item.product._id, item.quantity + 1)} className={`${compact ? 'p-1' : 'p-1.5'} rounded border border-border bg-white hover:bg-cream`}><FiPlus className="h-3.5 w-3.5" /></button>
    </div>
  )

  return (
    <AdminEntityModal isOpen={isOpen} onClose={onClose} title={title} size="2xl" bodyClassName="modal-body-flush">
      <div className="flex h-[78dvh] max-h-[760px] min-h-0 flex-col overflow-hidden sm:h-[74dvh]">
        <div className="shrink-0 border-b border-border p-2.5 sm:p-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold sm:text-sm">{customer?.shopName || customer?.ownerName || customer?.name || 'Customer'}</p>
              <p className="text-[10px] text-secondary sm:text-xs">{customer?.isUrban ? 'Urban price' : 'Rural price'} will be used automatically.</p>
            </div>
            <div className="relative min-w-0 flex-1 sm:max-w-md">
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search product or product ID..." className="input-field h-9 sm:h-10" />
            </div>
          </div>

          <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto pb-0.5 lg:hidden">
            <button onClick={() => setCategoryId('')} className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold ${!categoryId ? 'border-primary bg-primary text-white' : 'border-border bg-white'}`}>All</button>
            {categories.map((category) => (
              <button key={category._id} onClick={() => setCategoryId(category._id)} className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] ${categoryId === category._id ? 'border-primary bg-primary text-white' : 'border-border bg-white'}`}>
                {category.sticker || '📦'} {category.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid min-h-0 flex-1 overflow-hidden lg:grid-cols-[170px_minmax(0,1fr)_280px] xl:grid-cols-[190px_minmax(0,1fr)_310px]">
          <aside className="scrollbar-thin hidden min-h-0 overflow-auto border-r border-border bg-cream-light p-2 lg:block">
            <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-wide text-secondary">Categories</p>
            <button onClick={() => setCategoryId('')} className={`mb-1 w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold ${!categoryId ? 'bg-primary text-white' : 'hover:bg-white'}`}>All Categories</button>
            {categories.map((category) => (
              <button key={category._id} onClick={() => setCategoryId(category._id)} className={`mb-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs ${categoryId === category._id ? 'bg-primary text-white' : 'hover:bg-white'}`}>
                <span>{category.sticker || '📦'}</span><span className="truncate">{category.name}</span>
              </button>
            ))}
          </aside>

          <section className="scrollbar-thin min-h-0 overflow-auto bg-white p-2 sm:p-3">
            {loading ? (
              <div className="flex h-full min-h-44 items-center justify-center text-xs text-secondary sm:text-sm">Loading products...</div>
            ) : products.length === 0 ? (
              <div className="flex h-full min-h-44 items-center justify-center text-xs text-secondary sm:text-sm">No products found</div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => {
                  const item = selected[product._id]
                  const active = Boolean(item)
                  const image = product.thumbnail?.url || product.images?.find((imageItem) => imageItem.isMain)?.url || product.images?.[0]?.url
                  return (
                    <div key={product._id} className={`relative rounded-xl border p-2 transition sm:p-2.5 ${active ? 'border-primary bg-primary/5 ring-1 ring-primary/20' : 'border-border hover:border-primary/50'}`}>
                      <button type="button" onClick={() => toggle(product)} className="flex w-full items-center gap-2 text-left sm:gap-3">
                        {image ? <img src={image} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover sm:h-14 sm:w-14" /> : <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-cream sm:h-14 sm:w-14"><FiShoppingBag /></div>}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold sm:text-sm">{product.name}</p>
                          <p className="truncate text-[10px] text-secondary sm:text-[11px]">{product.productId || '—'}</p>
                          <p className="text-[10px] text-secondary sm:text-[11px]">Stock: {product.stock || 0} {product.unit}</p>
                          <p className="mt-0.5 text-xs font-bold text-primary sm:text-sm">{formatCurrency(effectivePrice(product))}</p>
                        </div>
                        {active && <span className="absolute right-2 top-2 rounded-full bg-primary p-1 text-white"><FiCheck className="h-3 w-3" /></span>}
                      </button>
                      {active && (
                        <div className="mt-2 flex items-center justify-between border-t border-primary/10 pt-2 lg:hidden">
                          <QtyControl item={item} compact />
                          <b className="text-xs">{formatCurrency(effectivePrice(item.product) * item.quantity)}</b>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          <aside className="hidden min-h-0 flex-col border-l border-border bg-white lg:flex">
            <div className="shrink-0 border-b border-border px-3 py-2.5">
              <div className="flex items-center justify-between"><b className="text-sm">Selected Products</b><span className="rounded-full bg-cream px-2 py-1 text-[10px] font-semibold">{selectedItems.length}</span></div>
              <p className="mt-1 text-[10px] text-secondary">Set quantity before adding to order.</p>
            </div>
            <div className="scrollbar-thin min-h-0 flex-1 overflow-auto p-2">
              {selectedItems.length === 0 ? <p className="p-5 text-center text-xs text-secondary">Select products from the list.</p> : selectedItems.map((item) => (
                <div key={item.product._id} className="mb-2 rounded-lg border border-border p-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0"><p className="truncate text-xs font-semibold sm:text-sm">{item.product.name}</p><p className="text-[10px] text-secondary">{item.product.productId || '—'}</p></div>
                    <button type="button" onClick={() => toggle(item.product)} className="rounded p-1 text-red-600 hover:bg-red-50"><FiX /></button>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <QtyControl item={item} />
                    <b className="text-xs sm:text-sm">{formatCurrency(effectivePrice(item.product) * item.quantity)}</b>
                  </div>
                </div>
              ))}
            </div>
            <div className="shrink-0 border-t border-border p-3">
              <div className="mb-2 flex justify-between text-xs"><span className="text-secondary">Selected value</span><b>{formatCurrency(total)}</b></div>
              <button type="button" onClick={confirm} disabled={!selectedItems.length} className="btn-primary w-full disabled:opacity-50">Add Selected Products</button>
            </div>
          </aside>
        </div>

        <div className="shrink-0 border-t border-border bg-white p-2.5 lg:hidden">
          {reviewOpen && selectedItems.length > 0 && (
            <div className="scrollbar-thin mb-2 max-h-40 overflow-y-auto rounded-lg border border-border bg-cream-light p-2">
              {selectedItems.map((item) => (
                <div key={item.product._id} className="mb-1.5 flex items-center justify-between gap-2 rounded-lg bg-white p-2 last:mb-0">
                  <div className="min-w-0 flex-1"><p className="truncate text-[11px] font-semibold">{item.product.name}</p><p className="text-[10px] text-secondary">{formatCurrency(effectivePrice(item.product))}</p></div>
                  <QtyControl item={item} compact />
                  <button type="button" onClick={() => toggle(item.product)} className="rounded p-1 text-red-600"><FiX className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
          )}
          <div className="flex items-center gap-2">
            <button type="button" disabled={!selectedItems.length} onClick={() => setReviewOpen((value) => !value)} className="btn-outline min-w-0 flex-1 truncate text-left">
              {selectedItems.length} selected · {formatCurrency(total)}
            </button>
            <button type="button" onClick={confirm} disabled={!selectedItems.length} className="btn-primary shrink-0 disabled:opacity-50">Add Products</button>
          </div>
        </div>
      </div>
    </AdminEntityModal>
  )
}

export default ProductPickerModal
