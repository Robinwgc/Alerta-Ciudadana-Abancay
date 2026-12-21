// Angular's development server uses a separate local backend; production
// serves the API under the same HTTPS origin as the frontend.
export const API_URL = typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
  window.location.port === '4200'
  ? 'http://localhost:8080/api'
  : '/api';
