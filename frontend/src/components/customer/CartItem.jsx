import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { FiTrash2, FiPlus, FiMinus } from 'react-icons/fi'
import toast from 'react-hot-toast'
import { formatCurrency } from '../../utils/formatCurrency'
import { updateCartItem, removeFromCart } from '../../redux/slices/cartSlice'

const CartItem = ({ item, selected = false, onSelectedChange }) => {
  const dispatch = useDispatch()
  const [quantity, setQuantity] = useState(Number(item.quantity || 1))
  const [busy, setBusy] = useState(false)

  useEffect(() => setQuantity(Number(item.quantity || 1)), [item.quantity])

  const saveQuantity = async (next) => {
    const value = Math.max(1, Math.floor(Number(next) || 1))
    if (busy || value === Number(item.quantity)) {
      setQuantity(value)
      return
    }
    setQuantity(value)
    setBusy(true)
    try {
      await dispatch(updateCartItem({ productId: item.product._id, quantity: value })).unwrap()
    } catch (error) {
      setQuantity(Number(item.quantity || 1))
      toast.error(error || 'Unable to update quantity')
    } finally {
      setBusy(false)
    }
  }

  const handleRemove = async () => {
    try {
      await dispatch(removeFromCart(item.product._id)).unwrap()
    } catch (error) {
      toast.error(error || 'Unable to remove product')
    }
  }

  const price = Number(item.product?.price || 0)
  const category = item.product?.category?.name || item.product?.brand || '-'

  return (
    <tr className="border-b border-border last:border-b-0 hover:bg-cream-light/50">
      <td className="px-3 py-3 text-center">
        <input
          type="checkbox"
          checked={selected}
          onChange={(event) => onSelectedChange?.(event.target.checked)}
          aria-label={`Select ${item.product.name}`}
        />
      </td>
      <td className="min-w-[260px] px-3 py-3">
        <div className="flex items-center gap-3">
          <img src={item.product.thumbnail?.url || '/placeholder.png'} alt={item.product.name} className="h-12 w-12 shrink-0 rounded-lg object-cover" />
          <div className="min-w-0">
            <p className="font-semibold text-dark line-clamp-2">{item.product.name}</p>
            <p className="mt-0.5 text-xs text-secondary">{item.product.productId || ''}</p>
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap px-3 py-3 text-sm text-secondary">{category}</td>
      <td className="whitespace-nowrap px-3 py-3 font-semibold">{formatCurrency(price)}</td>
      <td className="px-3 py-3">
        <div className="inline-flex items-center rounded-lg border border-border bg-white">
          <button type="button" disabled={busy || quantity <= 1} onClick={() => saveQuantity(quantity - 1)} className="p-2 disabled:opacity-40" aria-label="Decrease quantity"><FiMinus className="h-3.5 w-3.5" /></button>
          <input
            type="number"
            min="1"
            max={item.product?.stock || undefined}
            value={quantity}
            disabled={busy}
            onChange={(e) => setQuantity(e.target.value)}
            onBlur={(e) => saveQuantity(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.currentTarget.blur() } }}
            className="w-16 border-x border-border py-1.5 text-center text-sm font-semibold outline-none"
          />
          <button type="button" disabled={busy || (item.product?.stock && quantity >= item.product.stock)} onClick={() => saveQuantity(Number(quantity) + 1)} className="p-2 disabled:opacity-40" aria-label="Increase quantity"><FiPlus className="h-3.5 w-3.5" /></button>
        </div>
      </td>
      <td className="whitespace-nowrap px-3 py-3 text-sm text-secondary">{item.product?.unit || 'UNIT'}</td>
      <td className="whitespace-nowrap px-3 py-3 text-right font-bold">{formatCurrency(price * Number(item.quantity || 0))}</td>
      <td className="px-3 py-3 text-center">
        <button type="button" onClick={handleRemove} className="rounded-lg p-2 text-red-500 hover:bg-red-50" aria-label="Remove product"><FiTrash2 className="h-4 w-4" /></button>
      </td>
    </tr>
  )
}

export default CartItem
