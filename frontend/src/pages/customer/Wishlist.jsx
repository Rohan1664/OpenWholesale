import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiHeart, FiShoppingCart, FiTrash2 } from 'react-icons/fi'
import toast from 'react-hot-toast'
import { getWishlist, removeFromWishlist } from '../../redux/slices/wishlistSlice'
import { addToCart } from '../../redux/slices/cartSlice'
import { formatCurrency } from '../../utils/formatCurrency'
import Loader from '../../components/common/Loader'

const Wishlist = () => {
  const dispatch = useDispatch()
  const { wishlist, isLoading } = useSelector((state) => state.wishlist)
  const products = wishlist?.products || []
  const [qty, setQty] = useState({})
  const [selected, setSelected] = useState({})
  const [adding, setAdding] = useState(false)

  useEffect(() => { dispatch(getWishlist()) }, [dispatch])
  useEffect(() => {
    setQty((current) => Object.fromEntries(products.map((p) => [p._id, current[p._id] || 1])))
    // setSelected((current) => Object.fromEntries(products.map((p) => [p._id, current[p._id] ?? true])))
  }, [products.length])

  const selectedCount = useMemo(() => products.filter((p) => selected[p._id]).length, [products, selected])

  const safeQty = (product, value) => {
    const stock = Math.max(1, Number(product.stock || 1))
    return Math.max(1, Math.min(Math.floor(Number(value) || 1), stock))
  }

  const addOne = async (product) => {
    try {
      await dispatch(addToCart({ productId: product._id, quantity: safeQty(product, qty[product._id]) })).unwrap()
      await dispatch(removeFromWishlist(product._id)).unwrap()
      toast.success(`${product.name} added to cart`)
    } catch (error) { toast.error(error || 'Unable to add product') }
  }

  const addSelected = async () => {
    const rows = products.filter((p) => selected[p._id])
    if (!rows.length) return toast.error('Select at least one product')
    try {
      setAdding(true)
      for (const product of rows) {
        await dispatch(addToCart({ productId: product._id, quantity: safeQty(product, qty[product._id]) })).unwrap()
        await dispatch(removeFromWishlist(product._id)).unwrap()
      }
      toast.success(`${rows.length} product lines added to cart`)
    } catch (error) { toast.error(error || 'Unable to add all selected products') }
    finally { setAdding(false) }
  }

  if (isLoading && !wishlist) return <Loader />

  return (
    <div className="container-custom py-4 sm:py-6 lg:py-8">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl"><FiHeart className="text-primary" /> Saved Products</h1><p className="mt-1 text-sm text-secondary">Prepare bulk quantities here, then move many product lines to cart together.</p></div>
        {products.length > 0 && <button type="button" onClick={addSelected} disabled={adding} className="btn-primary inline-flex items-center gap-2"><FiShoppingCart /> {adding ? 'Adding...' : `Add Selected (${selectedCount})`}</button>}
      </div>

      {!products.length ? (
        <div className="py-16 text-center"><FiHeart className="mx-auto mb-4 h-16 w-16 text-gray-300" /><p className="text-secondary">Your wishlist is empty</p></div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-white shadow-sm">
          <div className="scrollbar-thin overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-cream text-xs uppercase text-secondary"><tr><th className="px-3 py-3">Select</th><th className="px-3 py-3">Product</th><th className="px-3 py-3">Category</th><th className="px-3 py-3">Price</th><th className="px-3 py-3">Stock</th><th className="px-3 py-3">Order Qty</th><th className="px-3 py-3">Actions</th></tr></thead>
              <tbody className="divide-y divide-border">
                {products.map((product) => <tr key={product._id} className="hover:bg-cream-light/50">
                  <td className="px-3 py-3"><input type="checkbox" checked={Boolean(selected[product._id])} onChange={(e) => setSelected((s) => ({ ...s, [product._id]: e.target.checked }))} /></td>
                  <td className="min-w-[260px] px-3 py-3"><div className="flex items-center gap-3"><img src={product.thumbnail?.url || '/placeholder.png'} alt={product.name} className="h-12 w-12 rounded-lg object-cover" /><div><p className="font-semibold">{product.name}</p><p className="text-xs text-secondary">{product.productId || ''}</p></div></div></td>
                  <td className="px-3 py-3 text-secondary">{product.category?.name || product.brand || '-'}</td>
                  <td className="px-3 py-3 font-semibold">{formatCurrency(product.price)}</td>
                  <td className="px-3 py-3">{product.stock} {product.unit}</td>
                  <td className="px-3 py-3"><input type="number" min="1" max={product.stock || 1} value={qty[product._id] || 1} onChange={(e) => setQty((q) => ({ ...q, [product._id]: e.target.value }))} onBlur={(e) => setQty((q) => ({ ...q, [product._id]: safeQty(product, e.target.value) }))} className="input-field w-24 py-2 text-center" /></td>
                  <td className="px-3 py-3"><div className="flex gap-2"><button onClick={() => addOne(product)} className="btn-outline px-3 py-2 text-xs hover:bg-orange-500 hover:text-cyan-50">Add to Cart</button><button onClick={() => dispatch(removeFromWishlist(product._id))} className="rounded-lg border border-border p-2 text-red-600 hover:bg-red-50"><FiTrash2 /></button></div></td>
                </tr>)}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default Wishlist
