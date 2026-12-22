import api from './api'

const validateCoupon = async (code, orderAmount, customerId) => {
  const response = await api.post('/coupons/validate', { code, orderAmount, ...(customerId ? { customerId } : {}) })
  return response.data
}

export default { validateCoupon }
