import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { resolveSafeApiUrl } from '../utils/security';

const isDev = typeof __DEV__ !== 'undefined' && __DEV__;
const API_URL = resolveSafeApiUrl(process.env.EXPO_PUBLIC_API_URL, { isDev });

const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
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

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    if (status === 401 && !url.includes('/auth/login')) {
      await AsyncStorage.multiRemove(['token', 'user']);
    }
    return Promise.reject(error);
  }
);

export const authService = {
  login: (phone, password) => api.post('/v1/installer/auth/login', { phone, password }),
  getProfile: () => api.get('/v1/installer/profile'),
  logout: (payload = {}) => api.post('/v1/installer/auth/logout', payload),
};

export const installerService = {
  getHome: () => api.get('/v1/installer/home'),
  getClaims: (params = {}) => api.get('/v1/installer/claims', { params }),
  getPayments: (params = {}) => api.get('/v1/installer/payments', { params }),
  getJobs: (params = {}) => api.get('/v1/installer/jobs', { params }),
  getJobTracking: (confirmationId) => api.get(`/v1/installer/jobs/${confirmationId}/tracking`),
  updateJobLocation: (confirmationId, payload) =>
    api.post(`/v1/installer/jobs/${confirmationId}/location`, payload),
  getClaimableJobs: () => api.get('/v1/installer/jobs/claimable'),
  getEvidences: (confirmationId) => api.get(`/v1/installer/jobs/${confirmationId}/evidences`),
  uploadEvidence: (confirmationId, formData, onProgress, timeout = 60000) =>
    api.post(`/v1/installer/jobs/${confirmationId}/evidences`, formData, {
      timeout,
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress
        ? (evt) => {
            if (evt.total) {
              onProgress(Math.round((evt.loaded * 100) / evt.total));
            }
          }
        : undefined,
    }),
  deleteEvidence: (evidenceId) => api.delete(`/v1/installer/evidences/${evidenceId}`),
  checkInJob: (confirmationId, payload = {}) =>
    api.post(`/v1/installer/jobs/${confirmationId}/check-in`, payload),
  updateJobStatus: (confirmationId, payload) =>
    api.post(`/v1/installer/jobs/${confirmationId}/status`, payload),
  getSiteInspection: (confirmationId) =>
    api.get(`/v1/installer/jobs/${confirmationId}/site-inspection`),
  saveSiteInspection: (confirmationId, payload) =>
    api.post(`/v1/installer/jobs/${confirmationId}/site-inspection`, payload),
  getCompletionReport: (confirmationId) =>
    api.get(`/v1/installer/jobs/${confirmationId}/completion`),
  saveCompletionReport: (confirmationId, payload) =>
    api.post(`/v1/installer/jobs/${confirmationId}/completion`, payload),
  getAutoClaimPreview: (confirmationId) =>
    api.get(`/v1/installer/jobs/${confirmationId}/auto-claim-preview`),
  submitAutoClaim: (confirmationId, payload) =>
    api.post(`/v1/installer/jobs/${confirmationId}/auto-claim`, payload),
  submitClaim: (confirmationId, payload) =>
    api.post(`/v1/installer/jobs/${confirmationId}/claims`, payload),
  getInspectionVisits: () => api.get('/v1/installer/inspection-visits'),
  uploadInspectionVisitMedia: (visitId, formData) =>
    api.post(`/v1/installer/inspection-visits/${visitId}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    }),
  submitInspectionVisit: (visitId, payload) =>
    api.post(`/v1/installer/inspection-visits/${visitId}/submit`, payload),
};

export const adminService = {
  getJobs: (status = 'all', params = {}) => api.get('/v1/admin/jobs', { params: { status, ...params } }),
  getJobDetail: (confirmationId) => api.get(`/v1/admin/jobs/${confirmationId}`),
  assignInstaller: (confirmationId, payload) =>
    api.post(`/v1/admin/jobs/${confirmationId}/assign`, payload),
  verifyInstallation: (confirmationId, payload) =>
    api.post(`/v1/admin/jobs/${confirmationId}/verify`, payload),
  reviewSiteInspection: (confirmationId, payload) =>
    api.post(`/v1/admin/jobs/${confirmationId}/review-inspection`, payload),
  getInspectionReport: (confirmationId, lang, signal) =>
    api.get(`/v1/admin/jobs/${confirmationId}/inspection-report`, {
      params: { lang, format: 'preview' },
      timeout: 60000,
      signal,
    }),
  downloadInspectionReport: (confirmationId, lang, signal) =>
    api.get(`/v1/admin/jobs/${confirmationId}/inspection-report`, {
      params: { lang },
      responseType: 'arraybuffer',
      timeout: 60000,
      signal,
    }),
  getClaims: (status = 'all', params = {}) => api.get('/v1/admin/claims', { params: { status, ...params } }),
  reviewClaim: (claimId, payload) => api.post(`/v1/admin/claims/${claimId}/review`, payload),
  reviewClaimItem: (claimId, itemId, payload) =>
    api.post(`/v1/admin/claims/${claimId}/items/${itemId}/review`, payload),
  updateClaimItem: (claimId, itemId, payload) =>
    api.put(`/v1/admin/claims/${claimId}/items/${itemId}`, payload),
  addClaimDeduction: (claimId, payload) =>
    api.post(`/v1/admin/claims/${claimId}/deduction`, payload),
  payClaim: (claimId, formData) =>
    api.post(`/v1/admin/claims/${claimId}/pay`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getAlerts: (params = {}) => api.get('/v1/admin/alerts', { params }),
  getReports: (params = {}) => api.get('/v1/admin/reports', { params }),
  getWarrantyDetail: (type, id) => api.get(`/v1/admin/warranty/${type}/${id}`),
  updateWarrantyStatus: (type, id, payload) =>
    api.post(`/v1/admin/warranty/${type}/${id}/status`, payload),
  assignWarrantyInspection: (id, payload) =>
    api.post(`/v1/admin/warranty/inspection/${id}/assign`, payload),
  createInspectionVisit: (payload) =>
    api.post('/v1/admin/inspection-visits', payload),
};

export default api;
