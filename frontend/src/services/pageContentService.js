import api from './api'

const getAllPageContents = async () => {
  const response = await api.get('/page-content')
  return response.data
}

const getPageContent = async (pageKey) => {
  const response = await api.get(`/page-content/${pageKey}`)
  return response.data
}

const updatePageContent = async (pageKey, payload) => {
  const response = await api.put(`/page-content/${pageKey}`, payload)
  return response.data
}

export default {
  getAllPageContents,
  getPageContent,
  updatePageContent,
}
