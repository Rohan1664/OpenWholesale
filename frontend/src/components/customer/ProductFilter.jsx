import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FiFilter, FiX } from 'react-icons/fi'

const ProductFilter = ({ categories, filters, onFilterChange, onClearFilters }) => {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)

  const filterContent = (
    <div className="space-y-4 sm:space-y-6">
      {/* Category Filter */}
      <div>
        <h3 className="text-sm font-semibold mb-3">Category</h3>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          <button
            onClick={() => onFilterChange('category', '')}
            className={`block w-full text-left text-sm ${!filters.category ? 'text-primary font-medium' : 'text-secondary hover:text-primary'}`}
          >
            All Categories
          </button>
          {categories.map(category => (
            <button
              key={category._id}
              onClick={() => onFilterChange('category', category._id)}
              className={`block w-full text-left text-sm ${filters.category === category._id ? 'text-primary font-medium' : 'text-secondary hover:text-primary'}`}
            >
              {category.name}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="text-sm font-semibold mb-3">Price Range</h3>
        <div className="flex space-x-2">
          <input
            type="number"
            placeholder="Min"
            value={filters.minPrice}
            onChange={(e) => onFilterChange('minPrice', e.target.value)}
            className="input-field text-sm"
          />
          <input
            type="number"
            placeholder="Max"
            value={filters.maxPrice}
            onChange={(e) => onFilterChange('maxPrice', e.target.value)}
            className="input-field text-sm"
          />
        </div>
      </div>

      {/* Brand Filter */}
      <div>
        <h3 className="text-sm font-semibold mb-3">Brand</h3>
        <input
          type="text"
          placeholder="Search brand"
          value={filters.brand}
          onChange={(e) => onFilterChange('brand', e.target.value)}
          className="input-field text-sm"
        />
      </div>

      {/* Discount Filter */}
      <div>
        <h3 className="text-sm font-semibold mb-3">Discount</h3>
        <div className="space-y-2">
          {[10, 20, 30, 50].map(discount => (
            <label key={discount} className="flex items-center space-x-2">
              <input
                type="radio"
                name="discount"
                checked={filters.discount === discount}
                onChange={() => onFilterChange('discount', discount)}
                className="rounded"
              />
              <span className="text-sm">{discount}% or more</span>
            </label>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div>
        <h3 className="text-sm font-semibold mb-3">Availability</h3>
        <label className="flex items-center space-x-2">
          <input
            type="checkbox"
            checked={filters.inStock}
            onChange={(e) => onFilterChange('inStock', e.target.checked)}
            className="rounded"
          />
          <span className="text-sm">In Stock Only</span>
        </label>
      </div>

      {/* Clear Filters */}
      <button onClick={onClearFilters} className="btn-outline w-full text-sm">
        Clear All Filters
      </button>
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <div className="card sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto p-3 scrollbar-thin sm:p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">{t('common.filter')}</h2>
            <button onClick={onClearFilters} className="text-sm text-primary">
              Clear
            </button>
          </div>
          {filterContent}
        </div>
      </div>

      {/* Mobile Filter Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="lg:hidden btn-outline flex items-center"
      >
        <FiFilter className="mr-2" />
        {t('common.filter')}
      </button>

      {/* Mobile Filter Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black bg-opacity-50" onClick={() => setIsOpen(false)} />
          <div className="scrollbar-thin absolute right-0 top-0 h-full w-[min(88vw,20rem)] overflow-y-auto bg-white p-4 shadow-xl sm:p-5">
            <div className="mb-4 flex items-center justify-between sm:mb-6">
              <h2 className="text-sm font-semibold sm:text-base">{t('common.filter')}</h2>
              <button onClick={() => setIsOpen(false)}>
                <FiX className="h-5 w-5" />
              </button>
            </div>
            {filterContent}
          </div>
        </div>
      )}
    </>
  )
}

export default ProductFilter