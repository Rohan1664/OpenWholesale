import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FiX } from 'react-icons/fi'
import productService from '../../services/productService'
import { formatCurrency } from '../../utils/formatCurrency'
import toast from 'react-hot-toast'

const ProductSearch = ({ className = '' }) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const searchRef = useRef(null)
  const debounceRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    if (query.trim().length < 1) {
      setResults([])
      setIsOpen(false)
      return
    }

    debounceRef.current = setTimeout(async () => {
      setIsLoading(true)
      try {
        const response = await productService.getProducts({ keyword: query.trim(), page: 1, pageSize: 10 })
        const products = Array.isArray(response?.data?.products) ? response.data.products : []
        setResults(products.slice(0, 10))
        setIsOpen(true)
      } catch (error) {
        console.error('Search error:', error)
        toast.error(error?.response?.data?.message || error?.message || 'Search failed. Please try again.')
      } finally {
        setIsLoading(false)
      }
    }, 300)

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [query])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (query.trim()) {
      navigate(`/shop?search=${encodeURIComponent(query.trim())}`)
      setIsOpen(false)
      setQuery('')
    }
  }

  const handleProductClick = (productId) => {
    navigate(`/product/${productId}`)
    setIsOpen(false)
    setQuery('')
  }

  return (
    <div ref={searchRef} className={`relative flex-1 ${className || 'max-w-xl'}`}>
      <form onSubmit={handleSubmit} className="flex">
        <div className="relative flex-1">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('common.search')}
            className="input-field pr-10"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setResults([])
                setIsOpen(false)
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <FiX className="w-4 h-4" />
            </button>
          )}
        </div>
        <button type="submit" className="btn-primary rounded-l-none ml-2">
          {t('common.search')}
        </button>
      </form>

      {/* Search Results Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-medium border border-border overflow-hidden z-50">
          {isLoading ? (
            <div className="p-4 text-center text-secondary">Searching...</div>
          ) : results.length > 0 ? (
            <div className="max-h-96 overflow-y-auto">
              <div className="sticky top-0 z-10 border-b border-border bg-white px-3 py-2 text-xs font-semibold uppercase tracking-wide text-secondary">
                Recommended products
              </div>
              {results.slice(0, 10).map(product => (
                <button
                  key={product._id}
                  onClick={() => handleProductClick(product._id)}
                  className="w-full flex items-center space-x-3 p-3 hover:bg-cream transition-colors"
                >
                  <img
                    src={product.thumbnail?.url || '/placeholder.png'}
                    alt={product.name}
                    className="w-12 h-12 object-cover rounded-lg"
                  />
                  <div className="flex-1 text-left">
                    <p className="font-medium text-sm">{product.name}</p>
                    <p className="text-xs text-secondary">{product.brand}</p>
                  </div>
                  <span className="font-semibold text-sm">
                    {formatCurrency(product.price)}
                  </span>
                </button>
              ))}
              <button
                onClick={handleSubmit}
                className="w-full p-3 text-center text-primary hover:bg-cream text-sm font-medium"
              >
                View All Results
              </button>
            </div>
          ) : (
            <div className="p-4 text-center text-secondary">No products found</div>
          )}
        </div>
      )}
    </div>
  )
}

export default ProductSearch
