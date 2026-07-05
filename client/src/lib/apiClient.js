import axios from 'axios';

import {
  getAccessToken,
  setAccessToken,
  notifySessionExpired,
} from './tokenStore.js';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

/**
 * Shared Axios instance.
 *  - `withCredentials` sends the httpOnly refresh cookie on auth requests.
 *  - A request interceptor attaches the in-memory access token.
 *  - A response interceptor transparently refreshes on a 401 (expired access
 *    token) and retries the original request once. Concurrent 401s share a
 *    single in-flight refresh.
 */
const apiClient = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 15000,
});

// Requests to these paths must never trigger the refresh-and-retry flow: a 401
// from them is a genuine auth failure, not an expired access token.
const AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

function isAuthPath(url = '') {
  return AUTH_PATHS.some((p) => url.includes(p));
}

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Single-flight refresh: many parallel requests failing with 401 share one
// refresh call rather than stampeding the endpoint.
let refreshPromise = null;

function refreshAccessToken() {
  if (!refreshPromise) {
    // Bare axios call (not apiClient) so it can't recurse through this
    // response interceptor.
    refreshPromise = axios
      .post(`${baseURL}/auth/refresh`, {}, { withCredentials: true })
      .then((res) => {
        const token = res.data?.data?.accessToken;
        setAccessToken(token);
        return token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    if (status === 401 && original && !original._retry && !isAuthPath(original.url)) {
      original._retry = true;
      try {
        const token = await refreshAccessToken();
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${token}`;
        return apiClient(original);
      } catch {
        notifySessionExpired();
      }
    }

    return Promise.reject(error);
  },
);

export { baseURL };
export default apiClient;
