import axios from 'axios'

// Địa chỉ API local server
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://192.168.1.100:3001/api'

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor - Thêm token vào header
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('admin_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor - Xử lý errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token hết hạn hoặc không hợp lệ
      localStorage.removeItem('admin_token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// API Services
export const dashboardService = {
  getStats: () => api.get('/admin/dashboard/stats'),
  getRecentOrders: (limit = 10) => api.get(`/admin/orders/recent?limit=${limit}`),
}

export const orderService = {
  getAll: () => api.get('/admin/orders'),
  getById: (id: string) => api.get(`/admin/orders/${id}`),
  updateStatus: (id: string, status: string) => 
    api.patch(`/admin/orders/${id}/status`, { status }),
}

export const staffService = {
  getAll: () => api.get('/admin/staff'),
  create: (data: any) => api.post('/admin/staff', data),
  update: (id: string, data: any) => api.patch(`/admin/staff/${id}`, data),
  delete: (id: string) => api.delete(`/admin/staff/${id}`),
}

export const menuService = {
  getAll: () => api.get('/admin/menu'),
  create: (data: any) => api.post('/admin/menu', data),
  update: (id: string, data: any) => api.patch(`/admin/menu/${id}`, data),
  delete: (id: string) => api.delete(`/admin/menu/${id}`),
}

// Public/External API Services
const EMPLOYEES_BASE_URL = 'http://172.31.114.119:3006'
// const USERS_BASE_URL = 'http://localhost:3000'
const USERS_BASE_URL = 'http://10.129.198.119:3000'

export const employeesApi = axios.create({
  baseURL: USERS_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Attach access token (from login) to employee API
employeesApi.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('admin_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

export const employeesService = {
  getAll: () => employeesApi.get('/employees'),
  // Optional: depends on API support
  create: (data: any) => employeesApi.post('/employees', data),
}

// Users API (local, no token)
export const usersApi = axios.create({
  baseURL: USERS_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Attach access token to users API
usersApi.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('admin_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

export const usersService = {
  getAll: () => usersApi.get('/users'),
  create: (data: any) => usersApi.post('/users', {
    name: data.name,
    username: data.account,  // Chuyển account -> username
    password: data.password,
    role: mapRoleToBackend(data.role),  // Map role sang format backend
  }),
  update: (id: string | number, data: any) => {
    const payload: any = {
      name: data.name,
      username: data.account,  // Chuyển account -> username
      role: mapRoleToBackend(data.role),
    }
    if (data.password) {
      payload.password = data.password
    }
    return usersApi.patch(`/users/${id}`, payload)
  },
  delete: (id: string | number) => usersApi.delete(`/users/${id}`),
}

// Helper function để map role
function mapRoleToBackend(role: string): string {
  const roleMap: Record<string, string> = {
    'server': 'WAITER',
    'kitchen': 'CHEF',
    'manager': 'ADMIN',
  }
  return roleMap[role] || 'WAITER'
}

// Auth service: dùng chung server với users (`http://localhost:3006`)
export const authService = {
  login: (data: { username: string; password: string }) =>
    usersApi.post('/auth/login', data),
}

// Categories API
export const categoriesApi = axios.create({
  baseURL: USERS_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

export const categoriesService = {
  getAll: () => categoriesApi.get('/categories'),
}

// Products API - GET (no access token)
export const productsApi = axios.create({
  baseURL: USERS_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Products API - POST/PATCH/DELETE (with access token, support FormData)
export const productsApiWithAuth = axios.create({
  baseURL: USERS_BASE_URL,
  timeout: 15000,
})

productsApiWithAuth.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('admin_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    
    // Không set Content-Type nếu là FormData (để browser tự động set boundary)
    if (!(config.data instanceof FormData)) {
      config.headers['Content-Type'] = 'application/json'
    }
    
    return config
  },
  (error) => Promise.reject(error)
)

export const productsService = {
  getAll: () => productsApi.get('/products'),
  getById: (id: string | number) => productsApi.get(`/products/${id}`),
  create: (data: any) => productsApiWithAuth.post('/products', data),
  update: (id: string | number, data: any) => productsApiWithAuth.put(`/products/${id}`, data),
  delete: (id: string | number) => productsApiWithAuth.delete(`/products/${id}`),
}

// Tables API (no access token)
export const tablesApi = axios.create({
  baseURL: USERS_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

tablesApi.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('admin_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

export const tablesService = {
  getAll: () => tablesApi.get('/tables'),
  getById: (id: string | number) => tablesApi.get(`/tables/${id}`),
  create: (data: any) => tablesApi.post('/tables', data),
  update: (id: string | number, data: any) => tablesApi.patch(`/tables/${id}`, data),
  delete: (id: string | number) => tablesApi.delete(`/tables/${id}`),
}

// Orders overview API (no access token)
export const ordersApi = axios.create({
  baseURL: USERS_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Attach access token to orders APIs (e.g. /orders/revenue)
ordersApi.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('admin_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

export const ordersService = {
  getOverview: () => ordersApi.get('/orders'),
  getRevenue: (params: { startDate: string; endDate: string; type: 'hour' | 'day' | 'month' }) =>
    ordersApi.get('/orders/revenue', { params }),
}