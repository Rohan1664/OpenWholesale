import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  FiShoppingCart, 
  FiHeart, 
  FiMinus, 
  FiPlus, 
  FiStar, 
  FiTruck, 
  FiShield,
  FiChevronLeft,
  FiShare2,
  FiCheck,
  FiRefreshCw,
  FiPackage,
  FiArrowRight,
  FiInfo,
  FiMapPin,
  FiClock
} from 'react-icons/fi'
import productService from '../../services/productService'
import reviewService from '../../services/reviewService'
import orderService from '../../services/orderService'
import { addToCart } from '../../redux/slices/cartSlice'
import { addToWishlist, removeFromWishlist } from '../../redux/slices/wishlistSlice'
import { formatCurrency } from '../../utils/formatCurrency'
import ProductCard from '../../components/customer/ProductCard'
import Loader from '../../components/common/Loader'
import toast from 'react-hot-toast'
import { useLoginModal } from '../../context/LoginModalContext'

// Animation variants
const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
}

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1
    }
  }
}

const ProductDetails = () => {
  const { id } = useParams()
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { openLogin } = useLoginModal()
  const { wishlist } = useSelector((state) => state.wishlist)
  const { token, user } = useSelector((state) => state.auth)
  const [product, setProduct] = useState(null)
  const [relatedProducts, setRelatedProducts] = useState([])
  const [quantity, setQuantity] = useState(1)
  const [selectedImage, setSelectedImage] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isWishlisted, setIsWishlisted] = useState(false)
  const [activeTab, setActiveTab] = useState('description')
  const [isAddingToCart, setIsAddingToCart] = useState(false)
  const [reviews, setReviews] = useState([])
  const [eligibleOrders, setEligibleOrders] = useState([])
  const [reviewForm, setReviewForm] = useState({ orderId: '', rating: 5, title: '', comment: '' })
  const [isSubmittingReview, setIsSubmittingReview] = useState(false)
  const imageRef = useRef(null)

  useEffect(() => {
    const fetchProduct = async () => {
      setIsLoading(true)
      try {
        const response = await productService.getProductById(id)
        setProduct(response.data)
        setReviews(Array.isArray(response.data?.reviews) ? response.data.reviews : [])
        const images = response.data?.images || []
        const mainIndex = images.findIndex((image) => image.isMain || image.public_id === response.data?.thumbnail?.public_id)
        setSelectedImage(mainIndex >= 0 ? mainIndex : 0)
        
        // Check if in wishlist
        if (wishlist?.products) {
          setIsWishlisted(wishlist.products.some(p => p._id === id))
        }
        
        // Fetch related products
        if (response.data.category) {
          const relatedRes = await productService.getProductsByCategory(response.data.category._id, { limit: 10, random: true, exclude: id })
          setRelatedProducts((relatedRes.data || []).slice(0, 10))
        }
      } catch (error) {
        console.error('Error fetching product:', error)
        toast.error('Product not found')
        navigate('/shop')
      } finally {
        setIsLoading(false)
      }
    }
    fetchProduct()
  }, [id, navigate, wishlist])

  useEffect(() => {
    if (!token || user?.role !== 'customer' || !product?._id) {
      setEligibleOrders([])
      return
    }
    orderService.getMyOrders().then((response) => {
      const list = Array.isArray(response?.data) ? response.data : response?.data?.orders || []
      const eligible = list.filter((order) =>
        order?.orderStatus === 'delivered' &&
        order?.items?.some((item) => String(item?.product?._id || item?.product) === String(product._id))
      )
      setEligibleOrders(eligible)
      if (eligible.length) setReviewForm((current) => ({ ...current, orderId: current.orderId || eligible[0]._id }))
    }).catch(() => setEligibleOrders([]))
  }, [token, user?.role, product?._id])

  const submitReview = async (event) => {
    event.preventDefault()
    if (!token) {
      openLogin({ returnTo: `/product/${id}` })
      return
    }
    if (!reviewForm.orderId) { toast.error('A delivered order containing this product is required'); return }
    setIsSubmittingReview(true)
    try {
      await reviewService.createReview({ productId: product._id, ...reviewForm, rating: Number(reviewForm.rating) })
      const refreshed = await productService.getProductById(product._id)
      setProduct(refreshed.data)
      setReviews(Array.isArray(refreshed.data?.reviews) ? refreshed.data.reviews : [])
      setReviewForm((current) => ({ ...current, rating: 5, title: '', comment: '' }))
      toast.success('Review added successfully')
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to add review')
    } finally { setIsSubmittingReview(false) }
  }

  const handleAddToCart = async () => {
    if (product.stock === 0) return
    setIsAddingToCart(true)
    try {
      await dispatch(addToCart({ productId: product._id, quantity })).unwrap()
      toast.success(`${product.name} added to cart`)
    } catch (error) {
      toast.error(error?.message || 'Failed to add to cart')
    } finally {
      setIsAddingToCart(false)
    }
  }

  const handleToggleWishlist = () => {
    if (isWishlisted) {
      dispatch(removeFromWishlist(product._id))
      setIsWishlisted(false)
      toast.success('Removed from wishlist')
    } else {
      dispatch(addToWishlist(product._id))
      setIsWishlisted(true)
      toast.success('Added to wishlist')
    }
  }

  const handleBuyNow = async () => {
    if (product.stock === 0) return
    await dispatch(addToCart({ productId: product._id, quantity })).unwrap()
    navigate('/checkout')
  }

  const handleShare = () => {
    const url = window.location.href
    navigator.clipboard?.writeText(url).then(() => {
      toast.success('Product link copied to clipboard')
    }).catch(() => {
      toast.success('Share this product with others')
    })
  }

  const handleImageClick = (index) => {
    setSelectedImage(index)
    imageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  if (isLoading) {
    return <Loader />
  }

  if (!product) {
    return null
  }

  const images = [...(product.images || [])]
  if (product.thumbnail?.url && !images.some((image) => image?.url === product.thumbnail.url || (image?.public_id && image.public_id === product.thumbnail.public_id))) images.unshift({ ...product.thumbnail, isMain: true })
  const isOutOfStock = product.stock === 0
  const discount = product.originalPrice > product.price 
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0

  return (
    <div className="container-custom max-w-6xl py-4 sm:py-6 lg:py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-gray-500 mb-4">
        <Link to="/" className="hover:text-primary transition-colors">Home</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-primary transition-colors">Shop</Link>
        <span>/</span>
        <span className="text-gray-900 font-medium truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2 lg:gap-12">
        {/* Product Images */}
        <motion.div
          initial="hidden"
          animate="visible"
          variants={fadeInUp}
          className="mx-auto grid w-full max-w-[390px] gap-3 lg:grid-cols-[minmax(0,320px)_56px] lg:items-start lg:justify-center"
        >
          {/* Main Image */}
          <div className="relative mx-auto aspect-square w-full max-w-[320px] overflow-hidden rounded-2xl bg-gray-50">
            <img
              ref={imageRef}
              src={images[selectedImage]?.url || product.thumbnail?.url || '/placeholder.png'}
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
              onError={(e) => e.target.src = '/placeholder.png'}
            />
            {discount > 0 && (
              <div className="absolute top-4 left-4 bg-red-500 text-white text-xs font-bold px-3 py-1.5 rounded-full">
                {discount}% OFF
              </div>
            )}
            {isOutOfStock && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <span className="text-white text-xl font-bold bg-red-500 px-6 py-3 rounded-full">Out of Stock</span>
              </div>
            )}
          </div>

          {/* Thumbnails */}
          {images.length > 1 && (
            <div className="grid grid-cols-5 gap-2 lg:grid-cols-1 lg:max-h-[320px] lg:overflow-y-auto lg:pr-1">
              {images.map((image, index) => (
                <button
                  key={index}
                  onClick={() => handleImageClick(index)}
                  className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                    selectedImage === index ? 'border-primary ring-2 ring-primary/20' : 'border-transparent hover:border-gray-300'
                  }`}
                >
                  <img
                    src={image.url}
                    alt={`${product.name} ${index + 1}`}
                    className="w-full h-full object-cover"
                    onError={(e) => e.target.src = '/placeholder.png'}
                  />
                </button>
              ))}
            </div>
          )}
        </motion.div>

        {/* Product Info */}
        <motion.div
          initial="hidden"
          animate="visible"
          variants={fadeInUp}
          className="space-y-4 rounded-xl border border-border bg-white p-3.5 shadow-soft sm:space-y-5 sm:p-5 lg:rounded-2xl lg:p-6"
        >
          {/* Brand & Name */}
          <div>
            {product.brand && (
              <p className="text-sm text-primary font-medium uppercase tracking-wider">{product.brand}</p>
            )}
            <h1 className="mt-1 text-xl font-bold text-dark sm:text-2xl lg:text-3xl">{product.name}</h1>
          </div>

          {/* Rating */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-0.5">
              {[...Array(5)].map((_, i) => (
                <FiStar
                  key={i}
                  className={`w-4 h-4 ${i < Math.round(product.numReviews ? (product.rating || 0) : 5) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
                />
              ))}
            </div>
            <span className="text-sm text-gray-500">{product.numReviews ? `${Number(product.rating || 0).toFixed(1)} · ${product.numReviews} reviews` : '5.0 · No reviews yet'}</span>
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-bold text-primary sm:text-3xl">{formatCurrency(product.price)}</span>
            {product.originalPrice > product.price && (
              <>
                <span className="text-lg text-gray-400 line-through">{formatCurrency(product.originalPrice)}</span>
                <span className="text-sm font-semibold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                  {discount}% OFF
                </span>
              </>
            )}
          </div>

          {/* Stock Status */}
          <div className="flex items-center gap-2 text-sm">
            {isOutOfStock ? (
              <span className="text-red-600 font-medium flex items-center gap-1.5">
                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                Out of Stock
              </span>
            ) : (
              <span className="text-green-600 font-medium flex items-center gap-1.5">
                <span className="w-2 h-2 bg-green-500 rounded-full" />
                In Stock ({product.stock} {product.unit || 'units'})
              </span>
            )}
          </div>

          <div className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${product.isRefundable ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{product.isRefundable ? 'Refundable product' : 'Non-refundable product'}</div>

          {/* Description */}
          <p className="text-gray-600 text-sm leading-relaxed">{product.description}</p>

          {/* Quantity Selector */}
          <div className="flex items-center gap-4">
            <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={isOutOfStock}
                className="p-2 hover:bg-gray-50 transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:p-3"
                aria-label="Decrease quantity"
              >
                <FiMinus className="w-4 h-4 text-gray-500" />
              </button>
              <span className="w-12 text-center font-semibold text-gray-900">{quantity}</span>
              <button
                onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                disabled={isOutOfStock}
                className="p-2 hover:bg-gray-50 transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:p-3"
                aria-label="Increase quantity"
              >
                <FiPlus className="w-4 h-4 text-gray-500" />
              </button>
            </div>
            <span className="text-sm text-gray-500">
              Max: {product.stock} {product.unit || 'units'}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-start">
            <button
              onClick={handleAddToCart}
              disabled={isOutOfStock || isAddingToCart}
              className="btn-primary flex w-full items-center justify-center gap-2 sm:w-auto sm:min-w-44 sm:px-6 sm:py-3.5"
            >
              {isAddingToCart ? (
                <>
                  <FiRefreshCw className="h-4 w-4 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <FiShoppingCart className="h-4 w-4" />
                  Add to Cart
                </>
              )}
            </button>
            <button
              onClick={handleBuyNow}
              disabled={isOutOfStock}
              className="btn-secondary flex w-full items-center justify-center gap-2 sm:w-auto sm:min-w-36 sm:px-5 sm:py-3.5"
            >
              Buy Now
            </button>
            <button
              onClick={handleToggleWishlist}
              className={`flex items-center justify-center rounded-lg border px-3 py-2.5 transition-colors sm:rounded-xl sm:px-4 sm:py-3.5 ${
                isWishlisted 
                  ? 'bg-red-50 border-red-200 text-red-500' 
                  : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
              }`}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            >
              <FiHeart className={`h-5 w-5 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
            <button
              onClick={handleShare}
              className="flex items-center justify-center rounded-lg border border-gray-200 px-3 py-2.5 text-gray-500 transition-colors hover:bg-gray-50 sm:rounded-xl sm:px-4 sm:py-3.5"
              aria-label="Share product"
            >
              <FiShare2 className="h-5 w-5" />
            </button>
          </div>

          {/* Delivery Info */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-2.5">
            <div className="flex items-start gap-3 text-sm">
              <FiTruck className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium text-gray-900">Free Delivery</p>
                <p className="text-gray-500">On orders above ₹500</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <FiShield className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium text-gray-900">Secure Payment</p>
                <p className="text-gray-500">100% secure payment methods</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <FiClock className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium text-gray-900">Fast Delivery</p>
                <p className="text-gray-500">Delivered within 2-3 business days</p>
              </div>
            </div>
          </div>

          {/* Categories & Tags */}
          {product.category && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-gray-500">Category:</span>
              <Link
                to={`/categories?category=${product.category._id}`}
                className="text-primary hover:underline font-medium"
              >
                {product.category.name}
              </Link>
            </div>
          )}
        </motion.div>
      </div>

      {/* Description & Details Tabs */}
      <div className="mt-12">
        <div className="flex border-b border-gray-200 gap-6">
          {['description', 'details', 'reviews'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-3 text-sm font-medium capitalize transition-colors relative ${
                activeTab === tab ? 'text-primary' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {tab}
              {activeTab === tab && (
                <motion.span
                  layoutId="activeTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"
                />
              )}
            </button>
          ))}
        </div>

        <div className="py-6">
          <AnimatePresence mode="wait">
            {activeTab === 'description' && (
              <motion.div
                key="description"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="text-gray-600 text-sm leading-relaxed"
              >
                {product.description || 'No description available.'}
              </motion.div>
            )}
            {activeTab === 'details' && (
              <motion.div
                key="details"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm"
              >
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Product Name</span>
                  <span className="font-medium text-gray-900">{product.name}</span>
                </div>
                {product.brand && (
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">Brand</span>
                    <span className="font-medium text-gray-900">{product.brand}</span>
                  </div>
                )}
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Price</span>
                  <span className="font-medium text-gray-900">{formatCurrency(product.price)}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Refundable</span>
                  <span className={`font-medium ${product.isRefundable ? 'text-green-600' : 'text-gray-700'}`}>{product.isRefundable ? 'Yes' : 'No'}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-500">Stock</span>
                  <span className={`font-medium ${isOutOfStock ? 'text-red-500' : 'text-green-600'}`}>
                    {isOutOfStock ? 'Out of Stock' : `${product.stock} ${product.unit || 'units'}`}
                  </span>
                </div>
                {product.category && (
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">Category</span>
                    <span className="font-medium text-gray-900">{product.category.name}</span>
                  </div>
                )}
                {product.productId && (
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">Product ID</span>
                    <span className="font-medium text-gray-900">{product.productId}</span>
                  </div>
                )}
              </motion.div>
            )}
            {activeTab === 'reviews' && (
              <motion.div key="reviews" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between"><h3 className="font-semibold text-dark">Customer Reviews</h3><span className="text-sm text-secondary">{product.numReviews ? `${Number(product.rating || 0).toFixed(1)} / 5` : '5.0 / 5'}</span></div>
                    {reviews.length ? reviews.map((review) => (
                      <article key={review._id} className="rounded-xl border border-border bg-white p-4">
                        <div className="flex items-start justify-between gap-3"><div><p className="font-semibold text-dark">{review.user?.name || 'Customer'}</p><div className="mt-1 flex gap-0.5">{[0,1,2,3,4].map((i) => <FiStar key={i} className={`h-4 w-4 ${i < review.rating ? 'fill-current text-yellow-400' : 'text-gray-300'}`} />)}</div></div>{review.isVerifiedPurchase && <span className="rounded-full bg-green-50 px-2 py-1 text-[11px] font-semibold text-green-700">Verified purchase</span>}</div>
                        {review.title && <p className="mt-3 text-sm font-semibold">{review.title}</p>}
                        {review.comment && <p className="mt-1 text-sm leading-6 text-secondary">{review.comment}</p>}
                      </article>
                    )) : <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-secondary">No review has been added yet. The product displays 5 stars until the first review is submitted.</div>}
                  </div>

                  <form onSubmit={submitReview} className="h-fit rounded-xl border border-border bg-cream-light p-4">
                    <h3 className="font-semibold text-dark">Add your review</h3>
                    {!token ? <button type="button" onClick={() => openLogin({ returnTo: `/product/${id}` })} className="btn-primary mt-4 w-full">Login to review</button> : eligibleOrders.length ? <>
                      <label className="mt-4 block text-sm font-medium">Delivered order<select value={reviewForm.orderId} onChange={(e) => setReviewForm((v) => ({ ...v, orderId: e.target.value }))} className="input-field mt-1">{eligibleOrders.map((order) => <option key={order._id} value={order._id}>{order.orderNumber}</option>)}</select></label>
                      <div className="mt-4"><span className="text-sm font-medium">Rating</span><div className="mt-2 flex gap-1">{[1,2,3,4,5].map((value) => <button key={value} type="button" onClick={() => setReviewForm((v) => ({ ...v, rating: value }))}><FiStar className={`h-6 w-6 ${value <= reviewForm.rating ? 'fill-current text-yellow-400' : 'text-gray-300'}`} /></button>)}</div></div>
                      <input value={reviewForm.title} onChange={(e) => setReviewForm((v) => ({ ...v, title: e.target.value }))} className="input-field mt-4" placeholder="Review title (optional)" maxLength={100} />
                      <textarea value={reviewForm.comment} onChange={(e) => setReviewForm((v) => ({ ...v, comment: e.target.value }))} className="input-field mt-3" rows={4} placeholder="Share your experience" maxLength={1000} />
                      <button disabled={isSubmittingReview} className="btn-primary mt-4 w-full">{isSubmittingReview ? 'Submitting...' : 'Submit Review'}</button>
                    </> : <p className="mt-3 rounded-lg bg-white p-3 text-sm text-secondary">You can review this product after a delivered order that contains it.</p>}
                  </form>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <motion.section
          initial="hidden"
          animate="visible"
          variants={staggerContainer}
          className="mt-12 pt-8 border-t border-gray-100"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-dark">Related Products</h2>
            <Link
              to={`/categories?category=${product.category?._id}`}
              className="text-sm text-primary hover:underline flex items-center gap-1"
            >
              View All <FiArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-flow-col grid-rows-2 auto-cols-[minmax(155px,1fr)] gap-3 overflow-x-auto pb-2 md:grid-flow-row md:grid-cols-5 md:grid-rows-2 md:overflow-visible">
            {relatedProducts.map((relatedProduct) => (
              <motion.div key={relatedProduct._id} variants={fadeInUp}>
                <ProductCard product={relatedProduct} />
              </motion.div>
            ))}
          </div>
        </motion.section>
      )}
    </div>
  )
}

export default ProductDetails