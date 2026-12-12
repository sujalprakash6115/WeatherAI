import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const message =
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      'Network error';
    return Promise.reject(new Error(message));
  }
);

// Location
export const searchLocations = (q) =>
  api.get('/location/search', { params: { q } }).then((r) => r.data);

// Weather
export const getCurrentWeather = (lat, lon, timezone = 'auto') =>
  api
    .get('/weather/current', { params: { lat, lon, timezone } })
    .then((r) => r.data);

export const getForecast = (lat, lon) =>
  api.get('/weather/forecast', { params: { lat, lon } }).then((r) => r.data);

export const getHistorical = (lat, lon, start, end) =>
  api
    .get('/weather/historical', { params: { lat, lon, start, end } })
    .then((r) => r.data);

export const getAirQuality = (lat, lon) =>
  api.get('/weather/air-quality', { params: { lat, lon } }).then((r) => r.data);

// Records CRUD
export const getRecords = () => api.get('/records').then((r) => r.data);
export const getRecord = (id) => api.get(`/records/${id}`).then((r) => r.data);
export const createRecord = (payload) =>
  api.post('/records', payload).then((r) => r.data);
export const updateRecord = (id, payload) =>
  api.put(`/records/${id}`, payload).then((r) => r.data);
export const deleteRecord = (id) =>
  api.delete(`/records/${id}`).then((r) => r.data);

// Export
export const exportJSON = () =>
  api.get('/export/json', { responseType: 'blob' }).then((r) => r.data);
export const exportCSV = () =>
  api.get('/export/csv', { responseType: 'blob' }).then((r) => r.data);

// AI
export const askAssistant = (payload) =>
  api.post('/ai/assistant', payload).then((r) => r.data);

export default api;
