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
  seriesId?: string;
  seasonNumber: number;
  title: string;
  description?: string;
  releaseDate?: string;
  year?: number;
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
  viewCount?: number;
  views?: number;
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

export interface Profile {
  id: string;
  userId: string;
  name: string;
  avatar?: string;
  isKid: boolean;
  createdAt: string;
}

export interface WatchHistory {
  id: string;
  profileId: string;
  movieId?: string;
  episodeId?: string;
  progress: number;
  duration: number;
  completed: boolean;
  watchedAt: string;
  movie?: Movie;
  episode?: Episode;
}

export interface MyListItem {
  id: string;
  profileId: string;
  movieId?: string;
  seriesId?: string;
  addedAt: string;
  movie?: Movie;
  series?: Series;
}

// Authentication API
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
    api.post<ApiResponse<{ accessToken: string; refreshToken: string }>>('/auth/refresh-token', { refreshToken }),

  getCurrentUser: () => api.get<ApiResponse<User>>('/auth/me'),

  getSessions: () => api.get<ApiResponse<any[]>>('/auth/sessions'),

  logoutFromSession: (sessionId: string) => api.delete<ApiResponse>(`/auth/sessions/${sessionId}`),
};

// Movies API - Matching exact backend routes
export const moviesApi = {
  // GET /api/movies - Get all movies with filters, pagination, search
  getAll: (params?: {
    page?: number;
    limit?: number;
    genre?: string;
    year?: number;
    ageRating?: string;
    search?: string;
    sortBy?: string;
    sortOrder?: string;
  }) => api.get<ApiResponse<PaginatedResponse<Movie>>>('/movies', { params }),

  // GET /api/movies/:id - Get movie by ID
  getById: (id: string) => api.get<ApiResponse<Movie>>(`/movies/${id}`),

  // GET /api/movies/trending - Get trending movies
  getTrending: (params?: { limit?: number }) => api.get<ApiResponse<Movie[]>>('/movies/trending', { params }),

  // GET /api/movies/new - Get new releases  
  getNewReleases: (params?: { limit?: number }) => api.get<ApiResponse<Movie[]>>('/movies/new', { params }),

  // GET /api/movies/genre/:genre - Get movies by genre
  getByGenre: (genre: string, params?: {
    page?: number;
    limit?: number;
  }) => api.get<ApiResponse<PaginatedResponse<Movie>>>(`/movies/genre/${genre}`, { params }),

  // GET /api/movies/search?q=query - Search movies
  search: (query: string, params?: { page?: number; limit?: number }) =>
    api.get<ApiResponse<PaginatedResponse<Movie>>>('/movies/search', { params: { ...params, q: query } }),

  // POST /api/movies/:id/view - Increment view count (requires auth)
  incrementViews: (id: string) => api.post<ApiResponse>(`/movies/${id}/view`),
};

// Series API - Matching exact backend routes
export const seriesApi = {
  // GET /api/series - Get all series with filters, pagination, search
  getAll: (params?: {
    page?: number;
    limit?: number;
    genre?: string;
    year?: number;
    ageRating?: string;
    search?: string;
    sortBy?: string;
    sortOrder?: string;
  }) => api.get<ApiResponse<PaginatedResponse<Series>>>('/series', { params }),

  // GET /api/series/:id - Get series by ID
  getById: (id: string) => api.get<ApiResponse<Series>>(`/series/${id}`),

  // GET /api/series/trending - Get trending series
  getTrending: (params?: { limit?: number }) => api.get<ApiResponse<Series[]>>('/series/trending', { params }),

  // GET /api/series/new - Get new series releases
  getNewReleases: (params?: { limit?: number }) => api.get<ApiResponse<Series[]>>('/series/new', { params }),

  // GET /api/series/genre/:genre - Get series by genre
  getByGenre: (genre: string, params?: {
    page?: number;
    limit?: number;
  }) => api.get<ApiResponse<PaginatedResponse<Series>>>(`/series/genre/${genre}`, { params }),

  // GET /api/series/search?q=query - Search series
  search: (query: string, params?: { page?: number; limit?: number }) =>
    api.get<ApiResponse<PaginatedResponse<Series>>>('/series/search', { params: { ...params, q: query } }),

  // GET /api/series/:id/seasons - Get seasons for a series
  getSeasons: (seriesId: string) => api.get<ApiResponse<Season[]>>(`/series/${seriesId}/seasons`),

  // GET /api/series/:seriesId/seasons/:seasonId/episodes - Get episodes for a season
  getEpisodes: (seriesId: string, seasonId: string) =>
    api.get<ApiResponse<Episode[]>>(`/series/${seriesId}/seasons/${seasonId}/episodes`),
};

// Content API functions (unified content access)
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
};

// Profiles API
export const profilesApi = {
  getAll: () => api.get<ApiResponse<Profile[]>>('/profiles'),

  create: (profileData: { name: string; isKid?: boolean; avatar?: string }) =>
    api.post<ApiResponse<Profile>>('/profiles', profileData),

  update: (id: string, profileData: { name?: string; avatar?: string }) =>
    api.put<ApiResponse<Profile>>(`/profiles/${id}`, profileData),

  delete: (id: string) => api.delete<ApiResponse>(`/profiles/${id}`),

  switch: (id: string) => api.post<ApiResponse>(`/profiles/switch/${id}`),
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

  // My List
  getMyList: (profileId?: string) => api.get<ApiResponse<MyListItem[]>>('/user/mylist', { 
    params: profileId ? { profileId } : undefined 
  }),

  addToMyList: (contentId: string, type: 'movie' | 'series') =>
    api.post<ApiResponse>('/user/mylist/add', { contentId, type }),

  removeFromMyList: (contentId: string) =>
    api.delete<ApiResponse>(`/user/mylist/${contentId}`),

  // Watch History
  getContinueWatching: () => api.get<ApiResponse<WatchHistory[]>>('/user/continue-watching'),

  updateWatchProgress: (data: {
    contentId?: string;
    episodeId?: string;
    progress: number;
    duration: number;
  }) => api.post<ApiResponse>('/user/watch-progress', data),

  getWatchHistory: () => api.get<ApiResponse<WatchHistory[]>>('/user/history'),

  // Likes
  likeContent: (contentId: string, isLike: boolean) =>
    api.post<ApiResponse>(`/user/like/${contentId}`, { isLike }),

  // Recommendations
  getRecommendations: () => api.get<ApiResponse<Content[]>>('/user/recommendations'),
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

// Admin API
export const adminApi = {
  // Dashboard
  getStats: () => api.get<ApiResponse<any>>('/admin/stats'),

  // Users
  getUsers: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get<ApiResponse<PaginatedResponse<User>>>('/admin/users', { params }),

  deleteUser: (id: string) => api.delete<ApiResponse>(`/admin/users/${id}`),

  // Movies
  getAllMovies: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get<ApiResponse<PaginatedResponse<Movie>>>('/admin/movies', { params }),

  addMovie: (formData: FormData) =>
    api.post<ApiResponse<Movie>>('/admin/movies', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  updateMovie: (id: string, formData: FormData) =>
    api.put<ApiResponse<Movie>>(`/admin/movies/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  deleteMovie: (id: string) => api.delete<ApiResponse>(`/admin/movies/${id}`),

  // Series
  getAllSeries: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get<ApiResponse<PaginatedResponse<Series>>>('/admin/series', { params }),

  addSeries: (formData: FormData) =>
    api.post<ApiResponse<Series>>('/admin/series', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  updateSeries: (id: string, formData: FormData) =>
    api.put<ApiResponse<Series>>(`/admin/series/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  deleteSeries: (id: string) => api.delete<ApiResponse>(`/admin/series/${id}`),

  // Seasons
  getAllSeasons: (params?: { seriesId?: string; page?: number; limit?: number }) =>
    api.get<ApiResponse<PaginatedResponse<Season>>>('/admin/seasons', { params }),

  addSeason: (seriesId: string, seasonData: {
    seasonNumber: number;
    title: string;
    year: number;
  }) => api.post<ApiResponse<Season>>(`/admin/series/${seriesId}/seasons`, seasonData),

  updateSeason: (id: string, seasonData: {
    seasonNumber?: number;
    title?: string;
    year?: number;
  }) => api.put<ApiResponse<Season>>(`/admin/seasons/${id}`, seasonData),

  deleteSeason: (id: string) => api.delete<ApiResponse>(`/admin/seasons/${id}`),

  // Episodes
  getAllEpisodes: (params?: { 
    seasonId?: string; 
    seriesId?: string; 
    page?: number; 
    limit?: number;
  }) => api.get<ApiResponse<PaginatedResponse<Episode>>>('/admin/episodes', { params }),

  addEpisode: (seasonId: string, formData: FormData) => 
    api.post<ApiResponse<Episode>>(`/admin/seasons/${seasonId}/episodes`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  updateEpisode: (id: string, formData: FormData) =>
    api.put<ApiResponse<Episode>>(`/admin/episodes/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  deleteEpisode: (id: string) => api.delete<ApiResponse>(`/admin/episodes/${id}`),

  // Genres
  getGenres: () => api.get<ApiResponse<string[]>>('/admin/genres'),

  addGenre: (name: string) => api.post<ApiResponse<string>>('/admin/genres', { name }),
};

// Helper methods for token management and interceptors
export const authHelpers = {
  setAuthToken: (token: string) => {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  },
  
  clearAuthToken: () => {
    delete api.defaults.headers.common['Authorization'];
  },
  
  addResponseInterceptor: (onFulfilled?: any, onRejected?: any) => {
    return api.interceptors.response.use(onFulfilled, onRejected);
  },
  
  removeInterceptor: (interceptor: number) => {
    api.interceptors.response.eject(interceptor);
  },
  
  request: (config: any) => {
    return api.request(config);
  },
};

// Unified API object
export const netflixApiService = {
  auth: authApi,
  movies: moviesApi,
  series: seriesApi,
  profiles: profilesApi,
  content: contentApi,
  user: userApi,
  streaming: streamingApi,
  admin: adminApi,
  
  // Auth helpers
  setAuthToken: authHelpers.setAuthToken,
  clearAuthToken: authHelpers.clearAuthToken,
  addResponseInterceptor: authHelpers.addResponseInterceptor,
  removeInterceptor: authHelpers.removeInterceptor,
  request: authHelpers.request,
};

export default netflixApiService;