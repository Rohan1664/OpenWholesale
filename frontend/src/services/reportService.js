import api from './api'

const getReport = async (section, report, params = {}) => {
  const response = await api.get(`/report/${section}/${report}`, { params })
  return response.data
}

const downloadReport = async (section, report, params = {}) => {
  return api.get(`/report/${section}/${report}/download`, {
    params,
    responseType: 'blob',
  })
}

export default { getReport, downloadReport }
