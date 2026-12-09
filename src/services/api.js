import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://amtechev.com/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authService = {
  login: (phone, password) => api.post('/v1/installer/auth/login', { phone, password }),
  getProfile: () => api.get('/v1/installer/profile'),
  logout: () => api.post('/v1/installer/auth/logout'),
};

export const installerService = {
  getHome: () => api.get('/v1/installer/home'),
  getClaims: (params = {}) => api.get('/v1/installer/claims', { params }),
  getPayments: (params = {}) => api.get('/v1/installer/payments', { params }),
  getJobs: (params = {}) => api.get('/v1/installer/jobs', { params }),
};

export default api;
