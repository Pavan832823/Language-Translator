import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || '/api'

// ─── Axios Instance ────────────────────────────────────────────────────────

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000, // 60s for translation requests
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor - attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor - handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token')
      localStorage.removeItem('auth_user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// ─── Auth API ──────────────────────────────────────────────────────────────

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
}

// ─── Translation API ───────────────────────────────────────────────────────

export const translationAPI = {
  translate: (data) => api.post('/translate', data),
  translateMulti: (data) => api.post('/translate/multi', data),
  getLanguages: () => api.get('/languages'),
}

// ─── File Translation API ──────────────────────────────────────────────────

export const fileAPI = {
  translateFile: (formData) =>
    api.post('/translate/file', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000, // 2 min for files
    }),
  translateImage: (formData) =>
    api.post('/translate/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 90000,
    }),
  downloadTranslation: (formData) =>
    api.post('/translate/file/download', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      responseType: 'blob',
      timeout: 120000,
    }),
}

// ─── History API ───────────────────────────────────────────────────────────

export const historyAPI = {
  getHistory: (params = {}) => api.get('/history', { params }),
  getHistoryItem: (id) => api.get(`/history/${id}`),
  deleteHistory: (id) => api.delete(`/history/${id}`),
  clearHistory: () => api.delete('/history'),
}

// ─── Utilities ─────────────────────────────────────────────────────────────

export function getErrorMessage(error) {
  if (error.response?.data?.detail) {
    const detail = error.response.data.detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail)) return detail.map(e => e.msg).join(', ')
  }
  if (error.message) return error.message
  return 'An unexpected error occurred'
}

export default api
