import api from './api'

const getAssignedOrders = async () => {
  const response = await api.get('/delivery/orders')
  return response.data
}

const getPendingOrders = async () => {
  const response = await api.get('/delivery/orders/pending')
  return response.data
}

const getCompletedOrders = async () => {
  const response = await api.get('/delivery/orders/completed')
  return response.data
}

const getTodayCollection = async () => {
  const response = await api.get('/delivery/collections/today')
  return response.data
}

const acceptOrder = async (orderId) => {
  const response = await api.put(`/delivery/orders/${orderId}/accept`)
  return response.data
}

const rejectOrder = async (orderId, reason) => {
  const response = await api.put(`/delivery/orders/${orderId}/reject`, { reason })
  return response.data
}

const startDelivery = async (orderId) => {
  const response = await api.put(`/delivery/orders/${orderId}/start`)
  return response.data
}

const completeDelivery = async (orderId) => {
  const response = await api.put(`/delivery/orders/${orderId}/complete`)
  return response.data
}

const createWalkInOrder = async (orderData) => {
  const response = await api.post('/delivery/walk-in-order', orderData)
  return response.data
}

const getProfile = async () => {
  const response = await api.get('/delivery/profile')
  return response.data
}

const updateLocation = async (locationData) => {
  const response = await api.put('/delivery/location', locationData)
  return response.data
}

export default {
  getAssignedOrders,
  getPendingOrders,
  getCompletedOrders,
  getTodayCollection,
  acceptOrder,
  rejectOrder,
  startDelivery,
  completeDelivery,
  createWalkInOrder,
  getProfile,
  updateLocation,
}