/**
 * GoalSquad API Service
 * Handles all communication with the Django backend
 */
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = __DEV__ 
  ? 'http://localhost:8000/api' 
  : 'https://api.goalsquad.app/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - add auth token
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        const refreshToken = await AsyncStorage.getItem('refreshToken');
        if (refreshToken) {
          const { data } = await axios.post(`${API_URL}/auth/refresh/`, {
            refresh: refreshToken,
          });
          
          await AsyncStorage.setItem('accessToken', data.access);
          originalRequest.headers.Authorization = `Bearer ${data.access}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
      }
    }
    
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register/', data),
  login: (data) => api.post('/auth/login/', data),
  refresh: (refreshToken) => api.post('/auth/refresh/', { refresh: refreshToken }),
  getMe: () => api.get('/auth/me/'),
  updateMe: (data) => api.patch('/auth/me/', data),
};

// Users API
export const usersAPI = {
  search: (query) => api.get(`/users/search/?q=${query}`),
  getUser: (id) => api.get(`/users/${id}/`),
};

// Friendships API
export const friendsAPI = {
  list: () => api.get('/friendships/friends/'),
  pending: () => api.get('/friendships/pending/'),
  sendRequest: (username) => api.post('/friendships/', { to_username: username }),
  accept: (id) => api.post(`/friendships/${id}/accept/`),
  decline: (id) => api.post(`/friendships/${id}/decline/`),
  remove: (id) => api.delete(`/friendships/${id}/`),
};

// Goals API
export const goalsAPI = {
  list: () => api.get('/goals/'),
  myRooms: () => api.get('/goals/my_rooms/'),
  active: () => api.get('/goals/active/'),
  get: (id) => api.get(`/goals/${id}/`),
  create: (data) => api.post('/goals/', data),
  update: (id, data) => api.patch(`/goals/${id}/`, data),
  delete: (id) => api.delete(`/goals/${id}/`),
  join: (id) => api.post(`/goals/${id}/join/`),
  leave: (id) => api.post(`/goals/${id}/leave/`),
  leaderboard: (id) => api.get(`/goals/${id}/leaderboard/`),
  feed: (id) => api.get(`/goals/${id}/feed/`),
};

// Check-ins API
export const checkinsAPI = {
  list: () => api.get('/checkins/'),
  feed: () => api.get('/checkins/feed/'),
  create: (data) => api.post('/checkins/', data),
  get: (id) => api.get(`/checkins/${id}/`),
  cheer: (id, emoji = '👏') => api.post(`/checkins/${id}/cheer/`, { emoji }),
  uncheer: (id) => api.delete(`/checkins/${id}/uncheer/`),
};

// Invites API
export const invitesAPI = {
  list: () => api.get('/invites/'),
  pending: () => api.get('/invites/pending/'),
  create: (goalRoomId, username) => api.post('/invites/', {
    goal_room_id: goalRoomId,
    invited_username: username,
  }),
  accept: (id) => api.post(`/invites/${id}/accept/`),
  decline: (id) => api.post(`/invites/${id}/decline/`),
};

// Achievements API
export const achievementsAPI = {
  list: () => api.get('/achievements/'),
};

export default api;
