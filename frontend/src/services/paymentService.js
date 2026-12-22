import api from './api'

const getAllPayments = async (params = {}) => {
  const response = await api.get('/payments', { params })
  return response.data
}

const getMyPayments = async () => {
  const response = await api.get('/payments/my-payments')
  return response.data
}

const recordPayment = async (paymentData) => {
  const response = await api.post('/payments', paymentData)
  return response.data
}

const recordCreditPayment = async (paymentData) => {
  const response = await api.post('/payments/credit', paymentData)
  return response.data
}

const getCreditPaymentEligibility = async (customerId) => {
  const response = await api.get(`/payments/credit/eligibility/${customerId}`)
  return response.data
}

const getPaymentById = async (paymentId) => {
  const response = await api.get(`/payments/${paymentId}`)
  return response.data
}

const getPaymentStats = async () => {
  const response = await api.get('/payments/stats')
  return response.data
}

const getPaymentSettings = async () => {
  const response = await api.get('/payments/settings')
  return response.data
}

export default {
  getAllPayments,
  getMyPayments,
  recordPayment,
  recordCreditPayment,
  getCreditPaymentEligibility,
  getPaymentById,
  getPaymentStats,
  getPaymentSettings,
}