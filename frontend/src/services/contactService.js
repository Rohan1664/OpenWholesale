// frontend/src/services/contactService.js
import api from './api'

const contactService = {
  // Submit contact form (public)
  submitContact: async (data) => {
    const response = await api.post('/contacts', data)
    return response.data
  },

  // Get all contacts (admin only)
  getContacts: async (params = {}) => {
    const response = await api.get('/contacts', { params })
    return response.data
  },

  // Get single contact (admin only)
  getContactById: async (id) => {
    const response = await api.get(`/contacts/${id}`)
    return response.data
  },

  // Update contact status (admin only)
  updateContactStatus: async (id, data) => {
    const response = await api.put(`/contacts/${id}`, data)
    return response.data
  },

  // Delete contact (admin only)
  deleteContact: async (id) => {
    const response = await api.delete(`/contacts/${id}`)
    return response.data
  },

  // Bulk update contacts (admin only)
  bulkUpdateContacts: async (contactIds, status) => {
    const response = await api.post('/contacts/bulk-update', { contactIds, status })
    return response.data
  },

  // NEW: Reply to contact (admin only)
  replyToContact: async (id, data) => {
    const response = await api.post(`/contacts/${id}/reply`, data)
    return response.data
  },
}

export default contactService