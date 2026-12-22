import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import categoryService from '../../services/categoryService'
import productService from '../../services/productService'
import ProductCard from '../../components/customer/ProductCard'
import Loader from '../../components/common/Loader'
import toast from 'react-hot-toast'

const Categories = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedId = searchParams.get('category') || ''
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [loadingCategories, setLoadingCategories] = useState(true)
  const [loadingProducts, setLoadingProducts] = useState(false)

  useEffect(() => {
    categoryService.getCategories()
      .then((response) => {
        const list = Array.isArray(response?.data) ? response.data : response?.data?.categories || []
        setCategories(list.filter((item) => item?.isActive !== false))
      })
      .catch((error) => toast.error(error?.response?.data?.message || 'Unable to load categories'))
      .finally(() => setLoadingCategories(false))
  }, [])

  useEffect(() => {
    setLoadingProducts(true)
    const request = selectedId
      ? productService.getProductsByCategory(selectedId, { limit: 20 })
      : productService.getProducts({ page: 1, pageSize: 20 })

    request
      .then((response) => {
        const list = Array.isArray(response?.data) ? response.data : response?.data?.products || []
        setProducts(list.slice(0, 20))
      })
      .catch((error) => {
        setProducts([])
        toast.error(error?.response?.data?.message || 'Unable to load products')
      })
      .finally(() => setLoadingProducts(false))
  }, [selectedId])

  const selectedCategory = categories.find((category) => category._id === selectedId)
  const chooseCategory = (id) => setSearchParams(id ? { category: id } : {})

  if (loadingCategories) return <Loader />

  const FilterButton = ({ category, all = false }) => {
    const id = all ? '' : category?._id
    const active = selectedId === id
    const imageUrl = category?.image?.url
    return (
      <button
        type="button"
        onClick={() => chooseCategory(id)}
        className={`flex w-full min-w-[112px] items-center gap-1.5 rounded-lg border px-1.5 py-1 text-left transition lg:min-w-0 ${active ? 'border-primary bg-primary/5 text-primary shadow-sm' : 'border-border bg-white hover:border-primary/40 hover:bg-cream-light'}`}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-md bg-cream-light text-base">
          {imageUrl ? <img src={imageUrl} alt={category.name} className="h-full w-full object-cover" /> : (all ? '🛍️' : category?.sticker || '📦')}
        </span>
        <span className="min-w-0 truncate text-xs font-semibold">{all ? 'All Categories' : category?.name}</span>
      </button>
    )
  }

  return (
    <div className="container-custom py-6 sm:py-8">
      <div className="grid gap-4 lg:grid-cols-[190px_minmax(0,1fr)] xl:grid-cols-[200px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-xl border border-border bg-white p-2 shadow-soft">
            <div className="mb-2 flex items-center justify-between px-1">
              <h2 className="text-sm font-bold text-dark">Categories</h2>
              <span className="text-xs text-secondary">{categories.length}</span>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 lg:max-h-[68vh] lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden lg:pr-1">
              <FilterButton all />
              {categories.map((category) => <FilterButton key={category._id} category={category} />)}
            </div>
          </div>
        </aside>

        <section className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-dark">
              {selectedCategory ? selectedCategory.name : 'All Products'}
            </h2>
            <span className="text-xs text-secondary">{products.length} products</span>
          </div>

          {loadingProducts ? (
            <Loader />
          ) : products.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {products.map((product) => <ProductCard key={product._id} product={product} />)}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-white py-14 text-center">
              <div className="text-4xl">📦</div>
              <p className="mt-3 font-semibold text-dark">{selectedCategory ? 'No products in this category yet' : 'No products available yet'}</p>
              <p className="mt-1 text-sm text-secondary">Choose another category from the filter.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default Categories
