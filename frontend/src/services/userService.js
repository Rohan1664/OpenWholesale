import api from './api'

const getAllUsers = async (params = {}) => {
  const response = await api.get('/users', { params })
  return response.data
}

const createUser = async (userData) => {
  const response = await api.post('/users', userData)
  return response.data
}

const getUserById = async (id) => {
  const response = await api.get(`/users/${id}`)
  return response.data
}

const getCustomerSummary = async (id) => {
  const response = await api.get(`/users/${id}/customer-summary`)
  return response.data
}

const getCustomerStatement = async (id, params = {}) => {
  const response = await api.get(`/users/${id}/statement`, { params })
  return response.data
}

const getDeliveryPartnerSummary = async (id) => {
  const response = await api.get(`/users/${id}/delivery-summary`)
  return response.data
}

const getProfile = async () => {
  const response = await api.get('/users/profile')
  return response.data
}

const updateUser = async (id, userData) => {
  const response = await api.put(`/users/${id}`, userData)
  return response.data
}

const deleteUser = async (id) => {
  const response = await api.delete(`/users/${id}`)
  return response.data
}

const updateProfile = async (userData) => {
  const response = await api.put('/users/profile', userData)
  return response.data
}


const lookupIfsc = async (ifsc) => {
  const response = await api.get(`/users/ifsc/${encodeURIComponent(String(ifsc || '').trim().toUpperCase())}`)
  return response.data
}

const getAddresses = async () => {
  const response = await api.get('/users/addresses')
  return response.data
}

const addAddress = async (addressData) => {
  const response = await api.post('/users/addresses', addressData)
  return response.data
}

const updateAddress = async (addressId, addressData) => {
  const response = await api.put(`/users/addresses/${addressId}`, addressData)
  return response.data
}

const deleteAddress = async (addressId) => {
  const response = await api.delete(`/users/addresses/${addressId}`)
  return response.data
}

const setDefaultAddress = async (addressId) => {
  const response = await api.put(`/users/addresses/${addressId}/default`)
  return response.data
}

export default {
  getAllUsers,
  createUser,
  getUserById,
  getCustomerSummary,
  getCustomerStatement,
  getDeliveryPartnerSummary,
  updateUser,
  deleteUser,
  getProfile,
  updateProfile,
  lookupIfsc,
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
}