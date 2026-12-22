import api from './api'

const getProductReviews = async (productId) => {
  const response = await api.get(`/reviews/product/${productId}`)
  return response.data
}

const createReview = async (payload) => {
  const response = await api.post('/reviews', payload)
  return response.data
}

const updateReview = async (id, payload) => {
  const response = await api.put(`/reviews/${id}`, payload)
  return response.data
}

const deleteReview = async (id) => {
  const response = await api.delete(`/reviews/${id}`)
  return response.data
}

export default { getProductReviews, createReview, updateReview, deleteReview }
