import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
});

api.interceptors.request.use((config) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export { api };

export const authAPI = {
  register: (name, email, password) =>
    api.post('/auth/register', { name, email, password }),
  login: (email, password) =>
    api.post('/auth/login', { email, password }),
  logout: () => api.post('/auth/logout'),
};

export const productsAPI = {
  getProducts: () => api.get('/products'),
  addProduct: (url) => api.post('/products', { url }),
  getProduct: (id) => api.get(`/products/${id}`),
  deleteProduct: (id) => api.delete(`/products/${id}`),
  getHistory: (id, days = 30) => api.get(`/products/${id}/history?days=${days}`),
  getStats: (id) => api.get(`/products/${id}/stats`),
  setAlert: (id, targetPrice) =>
    api.patch(`/products/${id}/alert`, { target_price: targetPrice }),
};
