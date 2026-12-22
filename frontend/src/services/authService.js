import api from './api'

const unwrapAuthResponse = (response) => {
  const payload = response?.data
  return payload?.data || payload
}

const register = async (userData) => {
  const response = await api.post('/auth/register', userData)
  const data = unwrapAuthResponse(response)

  if (data?.token) {
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data))
  }

  return response.data
}

const login = async (userData) => {
  const response = await api.post('/auth/login', userData)
  const data = unwrapAuthResponse(response)

  if (!data?.token) {
    throw new Error('Login succeeded but the server did not return an authentication token.')
  }

  localStorage.setItem('token', data.token)
  localStorage.setItem('user', JSON.stringify(data))

  return response.data
}

const getMe = async () => {
  const response = await api.get('/auth/me')
  return response.data
}

const logout = async () => {
  try {
    const response = await api.post('/auth/logout')
    return response.data
  } finally {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }
}

const forgotPassword = async (email) => {
  const response = await api.post('/auth/forgotpassword', { email })
  return response.data
}

const resetPassword = async (token, password) => {
  const response = await api.put(`/auth/resetpassword/${token}`, { password })
  return response.data
}

const sendResetOtp = async (identifier) => {
  const response = await api.post('/auth/reset-otp/send', { identifier })
  return response.data
}

const resetPasswordWithOtp = async ({ identifier, otp, password }) => {
  const response = await api.post('/auth/reset-otp/verify', { identifier, otp, password })
  return response.data
}

const changePassword = async ({ currentPassword, newPassword }) => {
  const response = await api.put('/auth/change-password', { currentPassword, newPassword })
  return response.data
}

export default {
  register,
  login,
  getMe,
  logout,
  forgotPassword,
  resetPassword,
  sendResetOtp,
  resetPasswordWithOtp,
  changePassword,
}
