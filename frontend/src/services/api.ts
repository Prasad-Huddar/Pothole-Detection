import axios from 'axios';

const DEFAULT_PROD_API = 'https://pothole-detection-api-vsgm.onrender.com';

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? DEFAULT_PROD_API : '/api')
).replace(/\/$/, '');

/**
 * Resolve backend media/output paths cleanly in both local proxy (/api/outputs/...)
 * and separate cloud backend deployments (e.g. Render).
 */
export const resolveMediaUrl = (url?: string | null): string | undefined => {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
  const customBase = (
    import.meta.env.VITE_API_URL ||
    (import.meta.env.PROD ? DEFAULT_PROD_API : '')
  ).replace(/\/$/, '');
  if (customBase) {
    const cleanPath = url.startsWith('/api/') ? url.slice(4) : url;
    return `${customBase}${cleanPath.startsWith('/') ? '' : '/'}${cleanPath}`;
  }
  return url;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
});

export const detectionApi = {
  analyzeImage: (file: File, confidence: number = 0.15) => {
    const form = new FormData();
    form.append('file', file);
    form.append('confidence', String(confidence));
    return api.post('/detect/image', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const videoApi = {
  analyzeVideo: (
    file: File,
    confidence: number = 0.20,
    slowMotion: boolean = true,
    onUploadProgress?: (pct: number, loadedMb: number, totalMb: number) => void,
  ) => {
    const form = new FormData();
    form.append('file', file);
    form.append('confidence', String(confidence));
    form.append('slow_motion', slowMotion ? 'true' : 'false');
    return api.post('/detect/video', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 300000,
      onUploadProgress: (evt) => {
        if (onUploadProgress && evt.total) {
          const pct = Math.min(100, Math.round((evt.loaded / evt.total) * 100));
          onUploadProgress(pct, evt.loaded / (1024 * 1024), evt.total / (1024 * 1024));
        }
      },
    });
  },
  getStatus: (jobId: string) => api.get(`/detect/video/${jobId}/status`),
};

export const analyticsApi = {
  getStats: () => api.get('/analytics/stats'),
  getDetections: () => api.get('/analytics/detections'),
  getSources: () => api.get('/analytics/sources'),
  updateSourceLocation: (id: string, data: { road_label?: string; lat?: number; lng?: number }) =>
    api.patch(`/analytics/sources/${id}/location`, data),
  resetActivity: () => api.post('/analytics/reset'),
  updateStatus: (id: string, status: string) => api.patch(`/analytics/detections/${id}/status`, { status }),
};

export const modelApi = {
  getInfo: () => api.get('/model/info'),
};

export const systemApi = {
  getHealth: () => api.get('/health'),
};

export const authApi = {
  login: (data: { email: string; password: string }) => api.post('/auth/login', data),
  signup: (data: { name: string; email: string; password: string; role?: string; department?: string }) => api.post('/auth/signup', data),
  getMe: () => api.get('/auth/me'),
};

export default api;
