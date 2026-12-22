import api from './api'

const submit = async (data) => (await api.post('/feedback', data)).data
const getMy = async () => (await api.get('/feedback/my')).data
const getAll = async () => (await api.get('/feedback')).data
const updateStatus = async (id, status) => (await api.put(`/feedback/${id}/status`, { status })).data
export default { submit, getMy, getAll, updateStatus }
