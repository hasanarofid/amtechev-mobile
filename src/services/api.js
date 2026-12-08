import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = 'https://amtechev.com/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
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
  login: (email, password) => api.post('/affiliate/login', { email, password }),
  register: (data) => api.post('/affiliate/register', data),
  googleLogin: (data) => api.post('/affiliate/google-login', data),
  getProfile: () => api.get('/affiliate/profile'),
};

export const affiliateService = {
  getDashboard: () => api.get('/affiliate/dashboard'),
  getCommissions: (page = 1) => api.get(`/affiliate/commissions?page=${page}`),
  getPayouts: (page = 1) => api.get(`/affiliate/payouts?page=${page}`),
  requestPayout: (data) => api.post('/affiliate/payouts', data),
};

export default api;
