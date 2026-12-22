import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FiShoppingCart, FiArrowRight, FiDownload, FiPackage } from 'react-icons/fi'
import toast from 'react-hot-toast'
import CartItem from '../../components/customer/CartItem'
import { getCart } from '../../redux/slices/cartSlice'
import { formatCurrency } from '../../utils/formatCurrency'
import Loader from '../../components/common/Loader'
import cartService from '../../services/cartService'
import { downloadBlobResponse } from '../../utils/downloadFile'

const Cart = () => {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { cart, isLoading } = useSelector((state) => state.cart)
  const [downloading, setDownloading] = useState(false)
  const [selected, setSelected] = useState([])

  useEffect(() => { dispatch(getCart()) }, [dispatch])
  useEffect(() => { if (cart?.items?.length) setSelected((prev) => prev.length ? prev.filter((id)=>cart.items.some((x)=>x.product._id===id)) : cart.items.map((x)=>x.product._id)) }, [cart?.items?.length])

  const downloadQuotation = async () => {
    try {
      setDownloading(true)
      const response = await cartService.downloadQuotation()
      downloadBlobResponse(response, 'cart-quotation.pdf')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not download quotation')
    } finally {
      setDownloading(false)
    }
  }

  if (isLoading && !cart) return <Loader />

  if (!cart || !cart.items?.length) {
    return (
      <div className="container-custom py-16 text-center">
        <FiShoppingCart className="mx-auto mb-4 h-16 w-16 text-gray-300" />
        <h2 className="mb-2 text-xl font-bold sm:text-2xl">{t('cart.empty')}</h2>
        <p className="mb-6 text-secondary">Build your wholesale order by adding the products your shop needs.</p>
        <Link to="/shop" className="btn-primary inline-block">{t('cart.continueShopping')}</Link>
      </div>
    )
  }

  const selectedItems = cart.items.filter((item)=>selected.includes(item.product._id))
  const subtotal = selectedItems.reduce((sum,item)=>sum+Number(item.product.price||0)*Number(item.quantity||0),0)
  const delivery = subtotal > 500 ? 0 : 50
  const grandTotal = subtotal + delivery

  return (
    <div className="container-custom py-4 sm:py-6 lg:py-8">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl text-dark"><FiShoppingCart className="text-primary" /> Wholesale Cart</h1>
          <p className="mt-1 text-sm text-secondary">{cart.items.length} product lines · {cart.totalItems || 0} total units</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={downloadQuotation} disabled={downloading} className="btn-outline inline-flex items-center gap-2"><FiDownload /> {downloading ? 'Preparing...' : 'Download Quotation'}</button>
          <Link to="/shop" className="btn-outline inline-flex items-center gap-2"><FiPackage /> Add More Products</Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="overflow-hidden rounded-xl border border-border bg-white shadow-sm">
          <div className="scrollbar-thin overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-cream text-xs uppercase tracking-wide text-secondary">
                <tr>
                  <th className="px-3 py-3"><input type="checkbox" checked={selected.length===cart.items.length} onChange={(e)=>setSelected(e.target.checked?cart.items.map((x)=>x.product._id):[])} /></th><th className="px-3 py-3">Product</th><th className="px-3 py-3">Category</th><th className="px-3 py-3">Price</th><th className="px-3 py-3">Qty</th><th className="px-3 py-3">Unit</th><th className="px-3 py-3 text-right">Amount</th><th className="px-3 py-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {cart.items.map((item) => (
                  <CartItem
                    key={item.product._id}
                    item={item}
                    selected={selected.includes(item.product._id)}
                    onSelectedChange={(checked) => setSelected((prev) => checked
                      ? [...new Set([...prev, item.product._id])]
                      : prev.filter((id) => id !== item.product._id))}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="h-fit rounded-xl border border-border bg-white p-5 shadow-sm xl:sticky xl:top-28">
          <h2 className="mb-4 text-lg font-semibold">Order Summary</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-secondary">Products subtotal</span><span className="font-semibold">{formatCurrency(subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-secondary">Delivery</span><span className="font-semibold">{delivery ? formatCurrency(delivery) : 'FREE'}</span></div>
            <div className="rounded-lg bg-green-50 px-3 py-2 text-xs font-medium text-green-700">All taxes are included in product prices.</div>
            <div className="flex justify-between border-t border-border pt-3 text-lg font-bold"><span>Total</span><span className="text-primary">{formatCurrency(grandTotal)}</span></div>
          </div>
          <button type="button" disabled={!selected.length} onClick={() => { localStorage.setItem('checkoutSelectedProducts', JSON.stringify(selected)); navigate('/checkout') }} className="btn-primary mt-5 w-full">Proceed to Checkout <FiArrowRight className="ml-2 inline-block" /></button>
        </aside>
      </div>
    </div>
  )
}

export default Cart
