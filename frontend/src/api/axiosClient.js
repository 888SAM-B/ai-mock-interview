import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export const TOKEN_STORAGE_KEY = 'intervai_auth_token';

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    if (status === 401 && !error?.config?.skipAuthRedirect) {
      const hadToken = Boolean(localStorage.getItem(TOKEN_STORAGE_KEY));
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      if (hadToken && !['/login', '/register', '/'].includes(window.location.pathname)) {
        window.dispatchEvent(new CustomEvent('intervai:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export const getApiErrorMessage = (err, fallback = 'Something went wrong. Please try again.') => {
  return err?.response?.data?.message || err?.message || fallback;
};

export default axiosClient;
