import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// Base URL disesuaikan dengan IP laptop / server backend yang aktif
const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  'http://192.168.1.23:9090/v1/api';

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Request Interceptor: Menyisipkan token auth dari SecureStore (pengganti localStorage)
client.interceptors.request.use(
  async (config) => {
    try {
      const token = await SecureStore.getItemAsync('token');
      if (token) {
        config.headers.Authorization = `${token}`;
        config.headers['token'] = token; // untuk kompatibilitas endpoint backend
      }
    } catch (error) {
      console.error('Error fetching token from SecureStore:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Menangani response & expired token (401)
client.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.status === 401) {
      console.warn('Unauthorized (401)! Clearing token...');
      await SecureStore.deleteItemAsync('token').catch(() => { });
    }
    return Promise.reject(error);
  }
);

export default client;
