import api from './api'

const getAllOrders = async (params = {}) => {
  const response = await api.get('/orders', { params })
  return response.data
}

const createOrder = async (orderData) => {
  const response = await api.post('/orders', orderData)
  return response.data
}

const adminCreateOrder = async (orderData) => {
  const response = await api.post('/orders/admin', orderData)
  return response.data
}

const getMyOrders = async () => {
  const response = await api.get('/orders/my-orders')
  return response.data
}

const getOrderById = async (orderId) => {
  const response = await api.get(`/orders/${orderId}`)
  return response.data
}

const updateOrderStatus = async (orderId, status) => {
  const response = await api.put(`/orders/${orderId}/status`, { status })
  return response.data
}


const updateShippingAddress = async (orderId, shippingAddress) => {
  const response = await api.put(`/orders/${orderId}/shipping-address`, { shippingAddress })
  return response.data
}

const updateExpectedShipmentDate = async (orderId, expectedShipmentDate) => {
  const response = await api.put(`/orders/${orderId}/expected-shipment-date`, { expectedShipmentDate })
  return response.data
}

const assignDeliveryPartner = async (orderId, deliveryPartnerId) => {
  const response = await api.put(`/orders/${orderId}/assign`, { deliveryPartnerId })
  return response.data
}

const addOrderItems = async (orderId, items) => {
  const response = await api.post(`/orders/${orderId}/items`, { items })
  return response.data
}

const uploadDeliveryDocuments = async (orderId, files) => {
  const body = new FormData()
  Array.from(files || []).forEach((file) => body.append('documents', file))
  const response = await api.post(`/orders/${orderId}/delivery-documents`, body)
  return response.data
}

const deleteDeliveryDocument = async (orderId, documentId) => {
  const response = await api.delete(`/orders/${orderId}/delivery-documents/${documentId}`)
  return response.data
}



const requestReturn = async (orderId, reason = '', items = [], refundPreference = null, receivingAddress = null) => {
  const response = await api.post(`/orders/${orderId}/return`, {
    reason,
    items,
    ...(refundPreference ? { refundPreference } : {}),
    ...(receivingAddress ? { receivingAddress } : {}),
  })
  return response.data
}


const updateRefundDetails = async (orderId, payload = {}) => {
  const response = await api.put(`/orders/${orderId}/refund-details`, payload)
  return response.data
}

const payRefund = async (orderId, payload = {}) => {
  const response = await api.put(`/orders/${orderId}/refund/payment`, payload)
  return response.data
}

const cancelRefundOrder = async (orderId, reason = '') => {
  const response = await api.put(`/orders/${orderId}/refund/cancel`, { reason })
  return response.data
}

const assignReturnPartner = async (orderId, deliveryPartnerId) => {
  const response = await api.put(`/orders/${orderId}/return/assign`, { deliveryPartnerId })
  return response.data
}

const updateReturnStatus = async (orderId, status, payload = {}) => {
  const response = await api.put(`/orders/${orderId}/return/status`, { status, ...payload })
  return response.data
}

const downloadQuotation = async (orderId) => {
  return api.get(`/orders/${orderId}/quotation/pdf`, { responseType: 'blob' })
}

const uncancelOrder = async (orderId) => {
  const response = await api.put(`/orders/${orderId}/uncancel`)
  return response.data
}

const cancelOrder = async (orderId, reason) => {
  const response = await api.put(`/orders/${orderId}/cancel`, { reason })
  return response.data
}

export default {
  getAllOrders,
  createOrder,
  adminCreateOrder,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  updateShippingAddress,
  updateExpectedShipmentDate,
  assignDeliveryPartner,
  addOrderItems,
  uploadDeliveryDocuments,
  deleteDeliveryDocument,
  cancelOrder,
  uncancelOrder,
  requestReturn,
  updateRefundDetails,
  payRefund,
  cancelRefundOrder,
  assignReturnPartner,
  updateReturnStatus,
  downloadQuotation,
}