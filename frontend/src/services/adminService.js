import api from './api'

const getDashboardStats = async (params = {}) => {
  const response = await api.get('/admin/dashboard', { params })
  return response.data
}

const getSalesReport = async (params) => {
  const response = await api.get('/admin/reports/sales', { params })
  return response.data
}

const getInventoryReport = async () => {
  const response = await api.get('/admin/reports/inventory')
  return response.data
}

const getCustomerReport = async () => {
  const response = await api.get('/admin/reports/customers')
  return response.data
}

const getCoupons = async () => {
  const response = await api.get('/admin/coupons')
  return response.data
}

const createCoupon = async (couponData) => {
  const response = await api.post('/admin/coupons', couponData)
  return response.data
}

const updateCoupon = async (couponId, couponData) => {
  const response = await api.put(`/admin/coupons/${couponId}`, couponData)
  return response.data
}

const deleteCoupon = async (couponId) => {
  const response = await api.delete(`/admin/coupons/${couponId}`)
  return response.data
}

const getBanners = async (params = {}) => {
  const response = await api.get('/admin/banners', { params })
  return response.data
}

const getPublicBanners = async () => {
  const response = await api.get('/admin/public/banners')
  return response.data
}

const createBanner = async (bannerData) => {
  const response = await api.post('/admin/banners', bannerData)
  return response.data
}

const updateBanner = async (bannerId, bannerData) => {
  const response = await api.put(`/admin/banners/${bannerId}`, bannerData)
  return response.data
}

const deleteBanner = async (bannerId) => {
  const response = await api.delete(`/admin/banners/${bannerId}`)
  return response.data
}

const getPublicSettings = async () => { const response = await api.get('/admin/public/settings'); return response.data }

const getSettings = async () => {
  const response = await api.get('/admin/settings')
  return response.data
}

const updateSettings = async (settingsData) => {
  const response = await api.put('/admin/settings', settingsData)
  return response.data
}

export default {
  getDashboardStats,
  getSalesReport,
  getInventoryReport,
  getCustomerReport,
  getCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  getBanners,
  getPublicBanners,
  createBanner,
  updateBanner,
  deleteBanner,
  getPublicSettings,
  getSettings,
  updateSettings,
}