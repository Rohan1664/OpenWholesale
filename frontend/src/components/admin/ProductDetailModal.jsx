import { useEffect, useMemo, useState } from 'react'
import AdminEntityModal from './AdminEntityModal'
import { formatCurrency } from '../../utils/formatCurrency'

const ProductDetailModal = ({ isOpen, onClose, product }) => {
  const images = useMemo(() => {
    const list = [...(product?.images || [])]
    if (product?.thumbnail?.url && !list.some((image) => image?.url === product.thumbnail.url || (image?.public_id && image.public_id === product.thumbnail.public_id))) {
      list.unshift({ ...product.thumbnail, isMain: true })
    }
    return list
  }, [product])
  const mainIndex = Math.max(0, images.findIndex((image) => image.isMain || image.public_id === product?.thumbnail?.public_id))
  const [selected, setSelected] = useState(0)

  useEffect(() => {
    if (isOpen) setSelected(mainIndex >= 0 ? mainIndex : 0)
  }, [isOpen, mainIndex])

  if (!product) return null
  const current = images[selected]?.url || product.thumbnail?.url || '/placeholder.png'

  return (
    <AdminEntityModal
      isOpen={isOpen}
      onClose={onClose}
      title="Product Details"
      size="xl"
      panelClassName="w-[calc(100%-1.25rem)] max-h-[calc(100dvh-1.25rem)] sm:w-full sm:max-h-[92dvh]"
    >
      <div className="grid gap-4 md:grid-cols-[150px_minmax(0,1fr)] lg:gap-5">
        <div className="min-w-0">
          <div className="mx-auto aspect-square w-full max-w-[120px] overflow-hidden rounded-xl border border-border bg-cream-light sm:max-w-[130px] md:max-w-[140px]">
            <img src={current} alt={product.name} className="h-full w-full object-cover" />
          </div>
          {images.length > 1 && (
            <div className="mx-auto mt-2 flex max-w-[150px] gap-1.5 overflow-x-auto pb-1">
              {images.map((image, index) => (
                <button
                  key={image.public_id || image.url || index}
                  type="button"
                  onClick={() => setSelected(index)}
                  className={`relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border-2 ${selected === index ? 'border-primary' : 'border-border'}`}
                >
                  <img src={image.url} alt="Product" className="h-full w-full object-cover" />
                  {(image.isMain || image.public_id === product.thumbnail?.public_id) && <span className="absolute inset-x-0 bottom-0 bg-primary py-0.5 text-[7px] text-white">MAIN</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-secondary">{product.brand || 'OpenWholesale'}</p>
            <h3 className="text-xl font-bold sm:text-2xl">{product.name}</h3>
            {product.productId && <p className="mt-1 text-xs font-medium text-primary">{product.productId}</p>}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <Info label="Category" value={`${product.category?.sticker || '📦'} ${product.category?.name || '—'}`} />
            <Info label="Unit" value={product.unit || '—'} />
            <Info label="Opening Inventory" value={`${product.openingInventory ?? 0} ${product.unit || ''}`} />
            <Info label="Current Inventory" value={`${product.stock ?? 0} ${product.unit || ''}`} />
            <Info label="MRP" value={product.originalPrice != null ? formatCurrency(product.originalPrice) : '—'} />
            <Info label="Urban Price" value={formatCurrency(product.urbanPrice ?? product.price ?? 0)} />
            <Info label="Rural Price" value={formatCurrency(product.ruralPrice ?? product.price ?? 0)} />
            <Info label="Status" value={product.isActive === false ? 'Inactive' : 'Active'} />
          </div>

          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-secondary">Description</p>
            <p className="whitespace-pre-wrap text-sm leading-6">{product.description || '—'}</p>
          </div>
        </div>
      </div>
    </AdminEntityModal>
  )
}

const Info = ({ label, value }) => (
  <div className="rounded-lg border border-border bg-cream-light p-2.5">
    <p className="text-[10px] font-semibold uppercase tracking-wide text-secondary">{label}</p>
    <p className="mt-1 break-words text-sm font-semibold">{value}</p>
  </div>
)

export default ProductDetailModal
