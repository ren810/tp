import axios from 'axios';
import Cookies from 'js-cookie';

// API Base Configuration
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance
export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = Cookies.get('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = Cookies.get('refreshToken');
        if (refreshToken) {
          const response = await axios.post(`${BASE_URL}/auth/refresh-token`, {
            refreshToken
          });

          const { accessToken } = response.data.data;
          Cookies.set('accessToken', accessToken, { expires: 1/24 }); // 1 hour

          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        // Refresh failed, redirect to login
        Cookies.remove('accessToken');
        Cookies.remove('refreshToken');
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data: T;
  error?: string;
  details?: any;
}

export interface PaginatedResponse<T> {
  content: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

// Movie type matching backend
export interface Movie {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  bannerUrl?: string;
  duration: number; // in minutes
  genre: string;
  year: number;
  ageRating: string; // G, PG, PG-13, R, NC-17
  cast: string[]; // JSON string array parsed
  director: string;
  views: number;
  createdAt: string;
}

// Series type matching backend
export interface Series {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  bannerUrl?: string;
  genre: string;
  year: number;
  ageRating: string;
  cast: string[];
  creator: string;
  createdAt: string;
  seasons?: Season[];
}

// Generic Content type
export interface Content extends Movie {
  type?: 'movie' | 'series';
}

export interface Season {
  id: string;
  contentId: string;
  seasonNumber: number;
  title?: string;
  description?: string;
  releaseDate?: string;
  posterUrl?: string;
  episodes: Episode[];
}

export interface Episode {
  id: string;
  seasonId: string;
  episodeNumber: number;
  title: string;
  description?: string;
  duration: number;
  releaseDate?: string;
  videoUrl: string;
  thumbnailUrl?: string;
  viewCount: number;
}

// User Types
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  emailVerified: boolean;
  isActive: boolean;
  profile?: UserProfile;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  userId: string;
  avatar?: string;
  bio?: string;
  dateOfBirth?: string;
  country?: string;
  language: string;
  preferredGenres?: string;
  contentRating: string;
  autoplayNext: boolean;
  autoplayPreviews: boolean;
  profilePrivacy: string;
}

// Auth API functions
export const authApi = {
  login: (credentials: { email: string; password: string; deviceInfo?: any }) =>
    api.post<ApiResponse<{ user: User; accessToken: string; refreshToken: string }>>('/auth/login', credentials),

  register: (userData: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    dateOfBirth?: string;
    country?: string;
  }) => api.post<ApiResponse<User>>('/auth/register', userData),

  logout: () => api.post<ApiResponse>('/auth/logout'),

  refreshToken: (refreshToken: string) =>
    api.post<ApiResponse<{ accessToken: string; refreshToken: string }>>('/auth/refresh', { refreshToken }),

  getCurrentUser: () => api.get<ApiResponse<User>>('/auth/me'),

  getSessions: () => api.get<ApiResponse<any[]>>('/auth/sessions'),

  logoutFromSession: (sessionId: string) => api.delete<ApiResponse>(`/auth/sessions/${sessionId}`),
};

// Content API functions
export const contentApi = {
  search: (params: {
    q?: string;
    type?: string;
    genres?: string;
    year?: number;
    rating?: string;
    language?: string;
    sortBy?: string;
    sortOrder?: string;
    page?: number;
    limit?: number;
  }) => api.get<ApiResponse<PaginatedResponse<Content>>>('/content/search', { params }),

  browse: (params: {
    type?: string;
    genres?: string;
    year?: number;
    rating?: string;
    language?: string;
    sortBy?: string;
    sortOrder?: string;
    page?: number;
    limit?: number;
  }) => api.get<ApiResponse<PaginatedResponse<Content>>>('/content/browse', { params }),

  getFeatured: (params: { limit?: number; includeHero?: boolean } = {}) =>
    api.get<ApiResponse<Content[]>>('/content/featured', { params }),

  getById: (id: string, params: { includeUserData?: boolean } = {}) =>
    api.get<ApiResponse<Content>>(`/content/${id}`, { params }),

  getTrending: (params: { type?: string; timeframe?: string; limit?: number } = {}) =>
    api.get<ApiResponse<Content[]>>('/content/trending', { params }),

  getByGenre: (genre: string, params: {
    type?: string;
    sortBy?: string;
    sortOrder?: string;
    page?: number;
    limit?: number;
  } = {}) => api.get<ApiResponse<PaginatedResponse<Content>>>(`/content/genre/${genre}`, { params }),

  getRecommendations: (params: { limit?: number; type?: string; diversify?: boolean } = {}) =>
    api.get<ApiResponse<Content[]>>('/content/recommendations', { params }),

  getStats: (params: { 
    dateFrom?: string; 
    dateTo?: string; 
    groupBy?: string; 
    includeUserStats?: boolean 
  } = {}) => api.get<ApiResponse<any>>('/content/stats', { params }),
};

// User API functions
export const userApi = {
  getProfile: () => api.get<ApiResponse<UserProfile>>('/users/profile'),

  updateProfile: (profileData: Partial<UserProfile>) =>
    api.put<ApiResponse<UserProfile>>('/users/profile', profileData),

  getPreferences: () => api.get<ApiResponse<any>>('/users/preferences'),

  updatePreferences: (preferences: any) =>
    api.put<ApiResponse<any>>('/users/preferences', preferences),

  getDevices: () => api.get<ApiResponse<any[]>>('/users/devices'),

  removeDevice: (deviceId: string) => api.delete<ApiResponse>(`/users/devices/${deviceId}`),

  changePassword: (passwordData: { currentPassword: string; newPassword: string }) =>
    api.put<ApiResponse>('/users/password', passwordData),
};

// Streaming API functions
export const streamingApi = {
  startSession: (data: { contentId?: string; episodeId?: string }) =>
    api.post<ApiResponse<any>>('/streaming/start', data),

  updateProgress: (data: { 
    contentId?: string; 
    episodeId?: string; 
    progress: number; 
    totalDuration: number 
  }) => api.put<ApiResponse>('/streaming/progress', data),

  endSession: (sessionId: string) => api.post<ApiResponse>(`/streaming/end`, { sessionId }),

  getSessions: () => api.get<ApiResponse<any[]>>('/streaming/sessions'),

  getHistory: (params: { page?: number; limit?: number } = {}) =>
    api.get<ApiResponse<PaginatedResponse<any>>>('/streaming/history', { params }),
};

export default api;