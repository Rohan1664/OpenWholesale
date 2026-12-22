import api from './api'

const getInvoiceByOrder = async (orderId) => {
  const response = await api.get(`/invoices/order/${orderId}`)
  return response.data
}

const getInvoicePdf = async (orderId, download = false) => {
  const response = await api.get(`/invoices/order/${orderId}/pdf`, {
    params: { download },
    responseType: 'blob',
  })
  return response
}

const getMyInvoices = async () => {
  const response = await api.get('/invoices/my-invoices')
  return response.data
}

const getAllInvoices = async () => {
  const response = await api.get('/invoices')
  return response.data
}

export default {
  getInvoiceByOrder,
  getInvoicePdf,
  getMyInvoices,
  getAllInvoices,
}