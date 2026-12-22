import api from './api'
const getUnits=async()=>(await api.get('/units')).data;const createUnit=async p=>(await api.post('/units',p)).data;const updateUnit=async(id,p)=>(await api.put(`/units/${id}`,p)).data;const deleteUnit=async id=>(await api.delete(`/units/${id}`)).data;export default{getUnits,createUnit,updateUnit,deleteUnit}
