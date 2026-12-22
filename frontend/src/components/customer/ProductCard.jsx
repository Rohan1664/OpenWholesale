import { Link } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { FiShoppingCart, FiHeart, FiStar } from 'react-icons/fi'
import { formatCurrency } from '../../utils/formatCurrency'
import { addToCart } from '../../redux/slices/cartSlice'
import { addToWishlist } from '../../redux/slices/wishlistSlice'
import toast from 'react-hot-toast'

const ProductCard = ({ product }) => {
  const { t } = useTranslation()
  const dispatch = useDispatch()

  const handleAddToCart = (e) => {
    e.preventDefault()
    dispatch(addToCart({ productId: product._id, quantity: 1 }))
    toast.success(t('product.addToCart'))
  }

  const handleAddToWishlist = (e) => {
    e.preventDefault()
    dispatch(addToWishlist(product._id))
    toast.success(t('product.addedToWishlist'))
  }

  return (
    <Link to={`/product/${product._id}`} className="card group block h-full transition-shadow hover:shadow-medium">
      <div className="relative aspect-square overflow-hidden bg-cream-light">
        <img
          src={product.thumbnail?.url || '/placeholder.png'}
          alt={product.name}
          className="h-full w-full object-cover transition-transform group-hover:scale-105"
          loading="lazy"
        />
        {product.discount > 0 && (
          <span className="absolute left-2 top-2 rounded bg-red-500 px-1.5 py-1 text-[10px] font-bold text-white sm:px-2 sm:text-xs">
            {product.discount}% {t('product.off')}
          </span>
        )}
        <button
          type="button"
          onClick={handleAddToWishlist}
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white shadow hover:bg-cream sm:h-9 sm:w-9"
          aria-label={t('nav.wishlist')}
        >
          <FiHeart className="h-4 w-4 text-gray-600" />
        </button>
      </div>

      <div className="flex flex-col p-2.5 sm:p-4">
        <p className="mb-1 truncate text-[11px] text-secondary sm:text-xs">{product.brand}</p>
        <h3 className="mb-2 line-clamp-2 min-h-9 text-xs font-medium leading-snug sm:min-h-10 sm:text-sm">
          {product.name}
        </h3>

        <div className="mb-2 flex items-center gap-1 text-[11px] text-secondary">
          <FiStar className="h-3.5 w-3.5 fill-current text-yellow-400" />
          <span className="font-semibold text-dark">{product.numReviews ? Number(product.rating || 0).toFixed(1) : '5.0'}</span>
          <span>({product.numReviews || 0})</span>
        </div>

        <div className="mb-2.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 sm:mb-3 sm:gap-x-2">
          <span className="text-base font-bold text-dark sm:text-lg">
            {formatCurrency(product.price)}
          </span>
          {product.originalPrice > product.price && (
            <span className="text-[11px] text-gray-400 line-through sm:text-sm">
              {formatCurrency(product.originalPrice)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleAddToCart}
          disabled={product.stock === 0}
          className="btn-primary mt-auto flex w-full items-center justify-center gap-1.5 px-2 py-2 text-[11px] leading-tight sm:gap-2 sm:px-3 sm:text-sm"
        >
          <FiShoppingCart className="h-4 w-4 shrink-0" />
          <span>{product.stock === 0 ? t('product.outOfStock') : t('product.addToCart')}</span>
        </button>
      </div>
    </Link>
  )
}

export default ProductCard
