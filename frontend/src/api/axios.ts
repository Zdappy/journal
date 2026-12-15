import axios from 'axios';

// Базовый URL твоего бэкенда
const api = axios.create({
  baseURL: 'http://localhost:3000/api',
});

// Перехватчик: перед каждым запросом добавляем токен из localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Перехватчик: если сервер вернул 401 (токен истек), выкидываем на логин
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login'; // принудительный редирект
    }
    return Promise.reject(error);
  }
);

export default api;