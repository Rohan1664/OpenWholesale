import api from './api'

const getProducts = async (params = {}) => {
  const response = await api.get('/products', { params })
  return response.data
}

const getProductById = async (id) => {
  const response = await api.get(`/products/${id}`)
  return response.data
}

const getFeaturedProducts = async () => {
  const response = await api.get('/products/featured')
  return response.data
}

const getBestsellerProducts = async () => {
  const response = await api.get('/products/bestsellers')
  return response.data
}

const getProductsByCategory = async (categoryId, params = {}) => {
  const response = await api.get(`/products/category/${categoryId}`, { params })
  return response.data
}

const createProduct = async (productData) => {
  const response = await api.post('/products', productData)
  return response.data
}

const updateProduct = async (id, productData) => {
  const response = await api.put(`/products/${id}`, productData)
  return response.data
}

const updateStock = async (id, payload) => {
  const response = await api.patch(`/products/${id}/stock`, payload)
  return response.data
}

const deleteProduct = async (id) => {
  const response = await api.delete(`/products/${id}`)
  return response.data
}

export default {
  getProducts,
  getProductById,
  getFeaturedProducts,
  getBestsellerProducts,
  getProductsByCategory,
  createProduct,
  updateProduct,
  updateStock,
  deleteProduct,
}