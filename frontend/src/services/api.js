import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    const language = localStorage.getItem('i18nextLng') || 'en'
    config.headers['Accept-Language'] = language.startsWith('hi') ? 'hi' : 'en'

    // Let the browser/Axios set the multipart boundary for FormData.
    // Keeping application/json here prevents Multer from parsing uploaded files.
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      delete config.headers['Content-Type']
      delete config.headers['content-type']
    }

    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      const returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`
      window.dispatchEvent(new CustomEvent('openwholesale:login-required', { detail: { returnTo } }))
    }
    return Promise.reject(error)
  }
)

export default api