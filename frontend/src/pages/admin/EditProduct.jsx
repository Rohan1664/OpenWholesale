import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FiUpload, FiX } from 'react-icons/fi'
import productService from '../../services/productService'
import categoryService from '../../services/categoryService'
import toast from 'react-hot-toast'
import Loader from '../../components/common/Loader'

const EditProduct = () => {
  const { id } = useParams()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { register, handleSubmit, setValue, formState: { errors } } = useForm()
  const [categories, setCategories] = useState([])
  const [existingImages, setExistingImages] = useState([])
  const [newImages, setNewImages] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [categoriesRes, productRes] = await Promise.all([
          categoryService.getCategories(),
          productService.getProductById(id)
        ])
        setCategories(categoriesRes.data)
        const product = productRes.data
        
        // Set form values
        setValue('name', product.name)
        setValue('description', product.description)
        setValue('category', product.category._id)
        setValue('brand', product.brand)
        setValue('price', product.price)
        setValue('originalPrice', product.originalPrice)
        setValue('stock', product.stock)
        setValue('unit', product.unit)
        setValue('isActive', product.isActive)
        setValue('isFeatured', product.isFeatured)
        setValue('isBestseller', product.isBestseller)
        
        setExistingImages(product.images || [])
      } catch (error) {
        console.error('Error fetching data:', error)
        toast.error('Failed to load product')
        navigate('/admin/products')
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [id, setValue, navigate])

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files)
    setNewImages(prev => [...prev, ...files])
  }

  const removeExistingImage = (index) => {
    setExistingImages(prev => prev.filter((_, i) => i !== index))
  }

  const removeNewImage = (index) => {
    setNewImages(prev => prev.filter((_, i) => i !== index))
  }

  const onSubmit = async (data) => {
    setIsSaving(true)
    try {
      const formData = new FormData()
      Object.keys(data).forEach(key => {
        if (data[key] !== undefined && data[key] !== '') {
          formData.append(key, data[key])
        }
      })
      
      // Append existing images that weren't removed
      existingImages.forEach(image => {
        formData.append('existingImages', JSON.stringify(image))
      })
      
      // Append new images
      newImages.forEach(image => {
        formData.append('images', image)
      })

      await productService.updateProduct(id, formData)
      toast.success('Product updated successfully')
      navigate('/admin/products')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update product')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return <Loader />
  }

  return (
    <div className="max-w-3xl">
      <h2 className="text-2xl font-bold mb-6">Edit Product</h2>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="bg-white rounded-xl shadow-soft p-6 border border-border space-y-4">
          <h3 className="text-lg font-semibold">Basic Information</h3>
          
          <div>
            <label className="block text-sm font-medium mb-1">Product Name</label>
            <input
              type="text"
              {...register('name', { required: 'Product name is required' })}
              className="input-field"
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              {...register('description', { required: 'Description is required' })}
              rows="4"
              className="input-field"
            />
            {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description.message}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <select
                {...register('category', { required: 'Category is required' })}
                className="input-field"
              >
                <option value="">Select Category</option>
                {categories.map(category => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>
              {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Brand</label>
              <input
                type="text"
                {...register('brand', { required: 'Brand is required' })}
                className="input-field"
              />
              {errors.brand && <p className="text-red-500 text-xs mt-1">{errors.brand.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex items-center space-x-2">
              <input type="checkbox" {...register('isActive')} className="rounded" />
              <span className="text-sm">Active</span>
            </label>
            <label className="flex items-center space-x-2">
              <input type="checkbox" {...register('isFeatured')} className="rounded" />
              <span className="text-sm">Featured</span>
            </label>
            <label className="flex items-center space-x-2">
              <input type="checkbox" {...register('isBestseller')} className="rounded" />
              <span className="text-sm">Bestseller</span>
            </label>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-soft p-6 border border-border space-y-4">
          <h3 className="text-lg font-semibold">Pricing & Inventory</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Price</label>
              <input
                type="number"
                step="0.01"
                {...register('price', { required: 'Price is required', min: 0 })}
                className="input-field"
              />
              {errors.price && <p className="text-red-500 text-xs mt-1">{errors.price.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Original Price</label>
              <input
                type="number"
                step="0.01"
                {...register('originalPrice')}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Stock</label>
              <input
                type="number"
                {...register('stock', { required: 'Stock is required', min: 0 })}
                className="input-field"
              />
              {errors.stock && <p className="text-red-500 text-xs mt-1">{errors.stock.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Unit</label>
              <select
                {...register('unit', { required: 'Unit is required' })}
                className="input-field"
              >
                <option value="">Select Unit</option>
                <option value="kg">Kilogram (kg)</option>
                <option value="g">Gram (g)</option>
                <option value="l">Liter (l)</option>
                <option value="ml">Milliliter (ml)</option>
                <option value="packet">Packet</option>
                <option value="box">Box</option>
                <option value="piece">Piece</option>
              </select>
              {errors.unit && <p className="text-red-500 text-xs mt-1">{errors.unit.message}</p>}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-soft p-6 border border-border">
          <h3 className="text-lg font-semibold mb-4">Product Images</h3>
          
          {/* Existing Images */}
          {existingImages.length > 0 && (
            <div className="grid grid-cols-4 gap-4 mb-4">
              {existingImages.map((image, index) => (
                <div key={index} className="relative">
                  <img
                    src={image.url}
                    alt={`Existing ${index + 1}`}
                    className="w-full h-24 object-cover rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => removeExistingImage(index)}
                    className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full"
                  >
                    <FiX className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* New Images */}
          {newImages.length > 0 && (
            <div className="grid grid-cols-4 gap-4 mb-4">
              {newImages.map((image, index) => (
                <div key={index} className="relative">
                  <img
                    src={URL.createObjectURL(image)}
                    alt={`New ${index + 1}`}
                    className="w-full h-24 object-cover rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => removeNewImage(index)}
                    className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full"
                  >
                    <FiX className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
              id="image-upload"
            />
            <label htmlFor="image-upload" className="cursor-pointer">
              <FiUpload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-secondary">Click to upload new images</p>
            </label>
          </div>
        </div>

        <div className="flex space-x-4">
          <button type="submit" disabled={isSaving} className="btn-primary flex-1">
            {isSaving ? t('common.loading') : 'Update Product'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/products')}
            className="btn-outline"
          >
            {t('common.cancel')}
          </button>
        </div>
      </form>
    </div>
  )
}

export default EditProduct
