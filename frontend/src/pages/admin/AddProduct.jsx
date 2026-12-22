import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FiUpload, FiX } from 'react-icons/fi'
import productService from '../../services/productService'
import categoryService from '../../services/categoryService'
import toast from 'react-hot-toast'

const AddProduct = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors } } = useForm()
  const [categories, setCategories] = useState([])
  const [images, setImages] = useState([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await categoryService.getCategories()
        setCategories(response.data)
      } catch (error) {
        console.error('Error fetching categories:', error)
        toast.error(error?.response?.data?.message || error?.message || 'Unable to load data. Please try again.')
      }
    }
    fetchCategories()
  }, [])

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || [])
    const allowed = files.filter(file => file.type.startsWith('image/'))
    if (allowed.length !== files.length) toast.error('Only image files are allowed')
    if (allowed.length + images.length > 10) {
      toast.error('You can upload a maximum of 10 images')
      return
    }
    setImages(prev => [...prev, ...allowed])
    e.target.value = ''
  }

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index))
  }

  const onSubmit = async (data) => {
    if (images.length === 0) {
      toast.error('Please select at least one product image')
      return
    }

    setIsLoading(true)
    const uploadToast = toast.loading('Uploading and compressing images...')
    try {
      const formData = new FormData()
      Object.keys(data).forEach(key => {
        if (data[key] !== undefined && data[key] !== '') {
          formData.append(key, data[key])
        }
      })
      images.forEach(image => {
        formData.append('images', image)
      })

      const response = await productService.createProduct(formData)
      toast.dismiss(uploadToast)
      toast.success(response?.message || 'Product created successfully. Images uploaded to Cloudinary.')
      navigate('/admin/products')
    } catch (error) {
      toast.dismiss(uploadToast)
      toast.error(error.response?.data?.message || error.message || 'Failed to create product. Check Cloudinary configuration.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="max-w-3xl">
      <h2 className="text-2xl font-bold mb-6">Add Product</h2>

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
              <p className="text-sm text-secondary">Click to upload images</p>
            </label>
          </div>

          {images.length > 0 && (
            <div className="grid grid-cols-4 gap-4 mt-4">
              {images.map((image, index) => (
                <div key={index} className="relative">
                  <img
                    src={URL.createObjectURL(image)}
                    alt={`Preview ${index + 1}`}
                    className="w-full h-24 object-cover rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full"
                  >
                    <FiX className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button type="submit" disabled={isLoading} className="btn-primary w-full">
          {isLoading ? t('common.loading') : 'Create Product'}
        </button>
      </form>
    </div>
  )
}

export default AddProduct
