import api from './api'

const getCart = async () => {
  const response = await api.get('/cart')
  return response.data
}

const addToCart = async (data) => {
  const response = await api.post('/cart/add', data)
  return response.data
}

const updateCartItem = async (productId, quantity) => {
  const response = await api.put(`/cart/${productId}`, { quantity })
  return response.data
}

const removeFromCart = async (productId) => {
  const response = await api.delete(`/cart/${productId}`)
  return response.data
}


const downloadQuotation = async () => {
  return api.get('/cart/quotation/pdf', { responseType: 'blob' })
}

const clearCart = async () => {
  const response = await api.delete('/cart')
  return response.data
}

export default {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  downloadQuotation,
}