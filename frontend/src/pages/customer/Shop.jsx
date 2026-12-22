import { useState, useEffect, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  FiFilter, 
  FiX, 
  
  FiGrid, 
  FiList, 
  FiChevronDown,
  FiChevronUp,
  FiRefreshCw,
  FiSliders,
  FiTag,
  FiDollarSign,
  FiPackage,
  FiArrowRight,
  FiShoppingCart
} from 'react-icons/fi'
import ProductCard from '../../components/customer/ProductCard'
import productService from '../../services/productService'
import categoryService from '../../services/categoryService'
import Loader from '../../components/common/Loader'
import toast from 'react-hot-toast'

// Animation variants
const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } }
}

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.1
    }
  }
}

const Shop = () => {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [viewMode, setViewMode] = useState('grid')
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '')
  const [expandedFilters, setExpandedFilters] = useState({
    category: true,
    price: true,
    sort: true
  })
  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
    sort: searchParams.get('sort') || '',
    minPrice: '',
    maxPrice: '',
    brand: '',
    inStock: false,
    onSale: false,
  })

  const activeFilterCount = useMemo(() => {
    let count = 0
    if (filters.category) count++
    if (filters.sort) count++
    if (filters.minPrice) count++
    if (filters.maxPrice) count++
    if (filters.brand) count++
    if (filters.inStock) count++
    if (filters.onSale) count++
    return count
  }, [filters])

  useEffect(() => {
    const urlSearch = searchParams.get('search') || ''
    const urlCategory = searchParams.get('category') || ''
    const urlSort = searchParams.get('sort') || ''

    setSearchTerm((current) => current === urlSearch ? current : urlSearch)
    setFilters((current) => {
      if (current.category === urlCategory && current.sort === urlSort) return current
      return { ...current, category: urlCategory, sort: urlSort }
    })
  }, [searchParams])

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await categoryService.getCategories()
        setCategories(response.data.filter(cat => cat.isActive !== false))
      } catch (error) {
        console.error('Error fetching categories:', error)
        toast.error(error?.response?.data?.message || error?.message || 'Unable to load data. Please try again.')
      }
    }
    fetchCategories()
  }, [])

  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoading(true)
      try {
        const params = {
          category: filters.category || undefined,
          sort: filters.sort || undefined,
          minPrice: filters.minPrice || undefined,
          maxPrice: filters.maxPrice || undefined,
          brand: filters.brand || undefined,
          inStock: filters.inStock ? true : undefined,
          onSale: filters.onSale ? true : undefined,
          keyword: searchTerm.trim() || undefined,
          page: 1,
          pageSize: 20,
        }

        const response = await productService.getProducts(params)
        setProducts((response.data.products || []).slice(0, 20))
      } catch (error) {
        console.error('Error fetching products:', error)
        toast.error(error?.response?.data?.message || error?.message || 'Unable to load data. Please try again.')
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    }
    
    const timer = setTimeout(() => {
      fetchProducts()
    }, 300)

    return () => clearTimeout(timer)
  }, [filters, searchTerm])

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
    if (key === 'sort' || key === 'category') {
      const next = new URLSearchParams(searchParams)
      if (value) next.set(key, value)
      else next.delete(key)
      setSearchParams(next, { replace: true })
    }
  }

  const handleToggleFilter = (key) => {
    setFilters((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const clearFilters = () => {
    setFilters({
      category: '',
      sort: '',
      minPrice: '',
      maxPrice: '',
      brand: '',
      inStock: false,
      onSale: false,
    })
    setSearchTerm('')
    setSearchParams({}, { replace: true })
  }

  const handleRefresh = () => {
    setIsRefreshing(true)
    const params = {
      category: filters.category || undefined,
      sort: filters.sort || undefined,
      minPrice: filters.minPrice || undefined,
      maxPrice: filters.maxPrice || undefined,
      brand: filters.brand || undefined,
      inStock: filters.inStock ? true : undefined,
      onSale: filters.onSale ? true : undefined,
      keyword: searchTerm.trim() || undefined,
      page: 1,
      pageSize: 20,
    }
    
    productService.getProducts(params)
      .then(response => {
        setProducts((response.data.products || []).slice(0, 20))
        toast.success('Products refreshed')
      })
      .catch(error => {
        console.error('Error refreshing products:', error)
        toast.error('Failed to refresh products')
      })
      .finally(() => setIsRefreshing(false))
  }

  const toggleFilterSection = (section) => {
    setExpandedFilters(prev => ({ ...prev, [section]: !prev[section] }))
  }

  if (isLoading) {
    return <Loader />
  }

  return (
    <div className="container-custom py-6 sm:py-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl font-bold text-dark flex items-center gap-2">
            <FiPackage className="text-primary" />
            {t('shop.title')}
          </h1>
          {/* <p className="text-sm text-secondary mt-1">
            {products.length} products found
          </p> */}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Search */}
          {/* <div className="relative hidden sm:block sm:max-w-xs">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary h-4 w-4" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-border bg-white pl-9 pr-4 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
            />
          </div> */}

          {/* Mobile Search */}
          {/* <div className="relative sm:hidden flex-1 min-w-[140px]">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary h-4 w-4" />
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-border bg-white pl-9 pr-4 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
            />
          </div> */}

          {/* View toggle
          <div className="hidden sm:flex rounded-lg border border-border overflow-hidden">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 transition-colors ${
                viewMode === 'grid' ? 'bg-primary text-white' : 'bg-white text-secondary hover:bg-cream'
              }`}
              aria-label="Grid view"
            >
              <FiGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 transition-colors ${
                viewMode === 'list' ? 'bg-primary text-white' : 'bg-white text-secondary hover:bg-cream'
              }`}
              aria-label="List view"
            >
              <FiList className="h-4 w-4" />
            </button>
          </div> */}

          {/* Filter toggle */}
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className="btn-outline flex items-center px-3 py-2 text-sm relative lg:hidden"
          >
            {showFilters ? <FiX className="mr-2" /> : <FiFilter className="mr-2" />}
            <span className="hidden xs:inline">Filters</span>
            {activeFilterCount > 0 && (
              <span className="ml-1 bg-primary text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="p-2 rounded-lg border border-border hover:bg-cream transition-colors disabled:opacity-50"
            aria-label="Refresh"
          >
            <FiRefreshCw className={`h-4 w-4 text-secondary ${isRefreshing ? 'animate-spin' : ''}`} />
          </button> */}
        </div>
      </div>

      {/* Active filters tags */}
      {activeFilterCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center gap-2 mb-4"
        >
          <span className="text-sm text-secondary">Active filters:</span>
          {filters.category && (
            <span className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs px-2 py-1 rounded-full">
              {categories.find(c => c._id === filters.category)?.name || 'Category'}
              <button onClick={() => handleFilterChange('category', '')} className="hover:text-primary-dark">
                ✕
              </button>
            </span>
          )}
          {filters.minPrice && (
            <span className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs px-2 py-1 rounded-full">
              Min: ₹{filters.minPrice}
              <button onClick={() => handleFilterChange('minPrice', '')} className="hover:text-primary-dark">
                ✕
              </button>
            </span>
          )}
          {filters.maxPrice && (
            <span className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs px-2 py-1 rounded-full">
              Max: ₹{filters.maxPrice}
              <button onClick={() => handleFilterChange('maxPrice', '')} className="hover:text-primary-dark">
                ✕
              </button>
            </span>
          )}
          {filters.inStock && (
            <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full">
              In Stock
              <button onClick={() => handleToggleFilter('inStock')} className="hover:text-green-900">
                ✕
              </button>
            </span>
          )}
          {filters.onSale && (
            <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 text-xs px-2 py-1 rounded-full">
              On Sale
              <button onClick={() => handleToggleFilter('onSale')} className="hover:text-red-900">
                ✕
              </button>
            </span>
          )}
          <button onClick={clearFilters} className="text-xs text-red-500 hover:text-red-700">
            Clear all
          </button>
        </motion.div>
      )}

      <div className="flex flex-col lg:flex-row lg:gap-6">
        {/* Filters Sidebar */}
        <div className={`${
          showFilters ? 'block' : 'hidden'
        } lg:block w-full lg:w-72 lg:shrink-0 mb-5 lg:mb-0`}>
          <div className="card max-h-[70vh] overflow-y-auto overscroll-contain p-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2">
                <FiSliders className="text-primary" />
                {t('shop.filters')}
              </h2>
              <button type="button" onClick={clearFilters} className="text-sm text-primary hover:underline">
                Clear All
              </button>
            </div>

            <div className="space-y-4">
              {/* Category Filter */}
              <div className="border-b border-border pb-4">
                <button
                  onClick={() => toggleFilterSection('category')}
                  className="flex items-center justify-between w-full text-left"
                >
                  <h3 className="text-sm font-medium">{t('shop.category')}</h3>
                  {expandedFilters.category ? <FiChevronUp /> : <FiChevronDown />}
                </button>
                {expandedFilters.category && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="mt-2 max-h-52 space-y-1.5 overflow-y-auto pr-1"
                  >
                    <button
                      type="button"
                      onClick={() => handleFilterChange('category', '')}
                      className={`block w-full text-left text-sm px-2 py-1.5 rounded-lg transition-colors ${
                        !filters.category ? 'bg-primary/10 text-primary font-medium' : 'text-secondary hover:bg-cream'
                      }`}
                    >
                      All Categories
                    </button>
                    {categories.map((category) => (
                      <button
                        key={category._id}
                        type="button"
                        onClick={() => handleFilterChange('category', category._id)}
                        className={`flex w-full text-left text-sm px-2 py-1.5 rounded-lg transition-colors items-center gap-2 ${
                          filters.category === category._id ? 'bg-primary/10 text-primary font-medium' : 'text-secondary hover:bg-cream'
                        }`}
                      >
                        <span>{category.sticker || '📦'}</span>
                        {category.name}
                      </button>
                    ))}
                  </motion.div>
                )}
              </div>

              {/* Price Range Filter */}
              <div className="border-b border-border pb-4">
                <button
                  onClick={() => toggleFilterSection('price')}
                  className="flex items-center justify-between w-full text-left"
                >
                  <h3 className="text-sm font-medium flex items-center gap-2">
                    <FiDollarSign className="text-primary" />
                    {t('shop.priceRange')}
                  </h3>
                  {expandedFilters.price ? <FiChevronUp /> : <FiChevronDown />}
                </button>
                {expandedFilters.price && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="mt-2"
                  >
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        placeholder="Min ₹"
                        value={filters.minPrice}
                        onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                        className="input-field min-w-0 px-3 text-sm"
                      />
                      <input
                        type="number"
                        placeholder="Max ₹"
                        value={filters.maxPrice}
                        onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                        className="input-field min-w-0 px-3 text-sm"
                      />
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Sort Filter */}
              <div className="border-b border-border pb-4">
                <button
                  onClick={() => toggleFilterSection('sort')}
                  className="flex items-center justify-between w-full text-left"
                >
                  <h3 className="text-sm font-medium flex items-center gap-2">
                    <FiTag className="text-primary" />
                    {t('shop.sortBy')}
                  </h3>
                  {expandedFilters.sort ? <FiChevronUp /> : <FiChevronDown />}
                </button>
                {expandedFilters.sort && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="mt-2"
                  >
                    <select
                      value={filters.sort}
                      onChange={(e) => handleFilterChange('sort', e.target.value)}
                      className="input-field text-sm"
                    >
                      <option value="">{t('shop.default')}</option>
                      <option value="price-asc">{t('shop.priceLowToHigh')}</option>
                      <option value="price-desc">{t('shop.priceHighToLow')}</option>
                      <option value="newest">{t('shop.newest')}</option>
                      <option value="popular">{t('shop.popular')}</option>
                      <option value="discount">{t('shop.discount')}</option>
                    </select>
                  </motion.div>
                )}
              </div>

              {/* Additional Filters */}
              <div>
                <h3 className="text-sm font-medium mb-2">Additional</h3>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.inStock}
                      onChange={() => handleToggleFilter('inStock')}
                      className="w-4 h-4 text-primary rounded border-border focus:ring-primary"
                    />
                    In Stock Only
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.onSale}
                      onChange={() => handleToggleFilter('onSale')}
                      className="w-4 h-4 text-primary rounded border-border focus:ring-primary"
                    />
                    On Sale
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Products Grid */}
        <div className="flex-1 min-w-0">
          {products.length > 0 ? (
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className={viewMode === 'grid' 
                ? 'grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4'
                : 'space-y-3'
              }
            >
              <AnimatePresence>
                {products.map((product) => (
                  <motion.div
                    key={product._id}
                    variants={fadeInUp}
                    layout
                    className={viewMode === 'list' ? 'w-full' : ''}
                  >
                    {viewMode === 'grid' ? (
                      <ProductCard product={product} />
                    ) : (
                      <ProductListItem product={product} />
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-16 bg-white rounded-xl border border-border"
            >
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="text-lg font-semibold text-dark">No products found</h3>
              <p className="text-sm text-secondary mt-1">
                Try adjusting your filters or search terms
              </p>
              <button
                onClick={clearFilters}
                className="mt-4 text-primary hover:text-primary-dark font-medium"
              >
                Clear all filters
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}

// List View Component - Fixed with proper data handling
const ProductListItem = ({ product }) => {
  // Get the first image from images array or thumbnail
  const getImageUrl = () => {
    if (product?.images && product.images.length > 0) {
      return product.images[0]?.url || '/placeholder.png'
    }
    if (product?.thumbnail?.url) {
      return product.thumbnail.url
    }
    return '/placeholder.png'
  }

  const imageUrl = getImageUrl()
  const hasDiscount = product?.originalPrice && product.originalPrice > product?.price

  return (
    <Link
      to={`/product/${product._id}`}
      className="group flex items-center gap-4 p-4 bg-white rounded-xl border border-border hover:shadow-md hover:border-primary/30 transition-all duration-200"
    >
      {/* Product Image */}
      <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-cream-light">
        <img
          src={imageUrl}
          alt={product.name || 'Product'}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
          onError={(e) => {
            e.target.src = '/placeholder.png'
          }}
        />
      </div>

      {/* Product Info */}
      <div className="flex-1 min-w-0">
        <h3 className="font-medium text-dark group-hover:text-primary transition-colors line-clamp-1">
          {product.name || 'Product'}
        </h3>
        {product.brand && (
          <p className="text-sm text-secondary line-clamp-1">{product.brand}</p>
        )}
        <div className="flex items-center gap-3 mt-1 flex-wrap">
          <span className="font-bold text-primary">₹{product.price || 0}</span>
          {hasDiscount && (
            <>
              <span className="text-sm text-gray-400 line-through">₹{product.originalPrice}</span>
              <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">
                {product.discount || Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% OFF
              </span>
            </>
          )}
        </div>
        {/* Show category if available */}
        {product.category?.name && (
          <p className="text-xs text-secondary mt-0.5">
            {product.category.name}
          </p>
        )}
      </div>

      {/* Status and Action */}
      <div className="text-right flex-shrink-0">
        {product.stock > 0 ? (
          <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">In Stock</span>
        ) : (
          <span className="text-xs text-red-600 bg-red-50 px-2 py-1 rounded-full">Out of Stock</span>
        )}
        <div className="text-primary opacity-0 group-hover:opacity-100 transition-opacity mt-2 flex items-center justify-end gap-1">
          <span className="text-sm font-medium">View Details</span>
          <FiArrowRight className="h-4 w-4" />
        </div>
      </div>
    </Link>
  )
}

export default Shop