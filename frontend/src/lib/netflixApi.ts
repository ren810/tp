import { api } from './api';

// Types matching your backend
export interface Movie {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  bannerUrl?: string;
  duration: number;
  genre: string;
  year: number;
  ageRating: string;
  cast: string[];
  director: string;
  views: number;
  createdAt: string;
}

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

export interface Season {
  id: string;
  seriesId: string;
  seasonNumber: number;
  title: string;
  year: number;
  episodes: Episode[];
}

export interface Episode {
  id: string;
  seasonId: string;
  episodeNumber: number;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  duration: number;
  views: number;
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
    api.post('/auth/login', credentials),

  register: (userData: {
    email: string;
    password: string;
    firstName: string;
    lastName?: string;
  }) => api.post('/auth/register', userData),

  logout: () => api.post('/auth/logout'),

  getCurrentUser: () => api.get('/auth/me'),

  refreshToken: (refreshToken: string) =>
    api.post('/auth/refresh-token', { refreshToken }),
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
  }) => api.get('/movies', { params }),

  // GET /api/movies/:id - Get movie by ID
  getById: (id: string) => api.get(`/movies/${id}`),

  // GET /api/movies/trending - Get trending movies
  getTrending: (params?: { limit?: number }) => api.get('/movies/trending', { params }),

  // GET /api/movies/new - Get new releases  
  getNewReleases: (params?: { limit?: number }) => api.get('/movies/new', { params }),

  // GET /api/movies/genre/:genre - Get movies by genre
  getByGenre: (genre: string, params?: {
    page?: number;
    limit?: number;
  }) => api.get(`/movies/genre/${genre}`, { params }),

  // GET /api/movies/search?q=query - Search movies
  search: (query: string, params?: { page?: number; limit?: number }) =>
    api.get('/movies/search', { params: { ...params, q: query } }),

  // POST /api/movies/:id/view - Increment view count (requires auth)
  incrementViews: (id: string) => api.post(`/movies/${id}/view`),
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
  }) => api.get('/series', { params }),

  // GET /api/series/:id - Get series by ID
  getById: (id: string) => api.get(`/series/${id}`),

  // GET /api/series/trending - Get trending series
  getTrending: (params?: { limit?: number }) => api.get('/series/trending', { params }),

  // GET /api/series/new - Get new series releases
  getNewReleases: (params?: { limit?: number }) => api.get('/series/new', { params }),

  // GET /api/series/genre/:genre - Get series by genre
  getByGenre: (genre: string, params?: {
    page?: number;
    limit?: number;
  }) => api.get(`/series/genre/${genre}`, { params }),

  // GET /api/series/search?q=query - Search series
  search: (query: string, params?: { page?: number; limit?: number }) =>
    api.get('/series/search', { params: { ...params, q: query } }),

  // GET /api/series/:id/seasons - Get seasons for a series
  getSeasons: (seriesId: string) => api.get(`/series/${seriesId}/seasons`),

  // GET /api/series/:seriesId/seasons/:seasonId/episodes - Get episodes for a season
  getEpisodes: (seriesId: string, seasonId: string) =>
    api.get(`/series/${seriesId}/seasons/${seasonId}/episodes`),
};

// Profiles API
export const profilesApi = {
  getAll: () => api.get('/profiles'),

  create: (profileData: { name: string; isKid?: boolean; avatar?: string }) =>
    api.post('/profiles', profileData),

  update: (id: string, profileData: { name?: string; avatar?: string }) =>
    api.put(`/profiles/${id}`, profileData),

  delete: (id: string) => api.delete(`/profiles/${id}`),

  switch: (id: string) => api.post(`/profiles/switch/${id}`),
};

// User Features API
export const userApi = {
  // My List
  getMyList: (profileId?: string) => api.get('/user/mylist', { 
    params: profileId ? { profileId } : undefined 
  }),

  addToMyList: (contentId: string, type: 'movie' | 'series') =>
    api.post('/user/mylist/add', { contentId, type }),

  removeFromMyList: (contentId: string) =>
    api.delete(`/user/mylist/${contentId}`),

  // Watch History
  getContinueWatching: () => api.get('/user/continue-watching'),

  updateWatchProgress: (data: {
    contentId?: string;
    episodeId?: string;
    progress: number;
    duration: number;
  }) => api.post('/user/watch-progress', data),

  getWatchHistory: () => api.get('/user/history'),

  // Likes
  likeContent: (contentId: string, isLike: boolean) =>
    api.post(`/user/like/${contentId}`, { isLike }),

  // Recommendations
  getRecommendations: () => api.get('/user/recommendations'),
};

// Admin API
export const adminApi = {
  // Dashboard
  getStats: () => api.get('/admin/stats'),

  // Users
  getUsers: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get('/admin/users', { params }),

  deleteUser: (id: string) => api.delete(`/admin/users/${id}`),

  // Movies
  getAllMovies: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get('/admin/movies', { params }),

  addMovie: (formData: FormData) =>
    api.post('/admin/movies', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  updateMovie: (id: string, formData: FormData) =>
    api.put(`/admin/movies/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  deleteMovie: (id: string) => api.delete(`/admin/movies/${id}`),

  // Series
  getAllSeries: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get('/admin/series', { params }),

  addSeries: (formData: FormData) =>
    api.post('/admin/series', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  updateSeries: (id: string, formData: FormData) =>
    api.put(`/admin/series/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  deleteSeries: (id: string) => api.delete(`/admin/series/${id}`),

  // Seasons - Fixed to match backend routes
  getAllSeasons: (params?: { seriesId?: string; page?: number; limit?: number }) =>
    api.get('/admin/seasons', { params }),

  addSeason: (seriesId: string, seasonData: {
    seasonNumber: number;
    title: string;
    year: number;
  }) => api.post(`/admin/series/${seriesId}/seasons`, seasonData),

  updateSeason: (id: string, seasonData: {
    seasonNumber?: number;
    title?: string;
    year?: number;
  }) => api.put(`/admin/seasons/${id}`, seasonData),

  deleteSeason: (id: string) => api.delete(`/admin/seasons/${id}`),

  // Episodes - Fixed to match backend routes
  getAllEpisodes: (params?: { 
    seasonId?: string; 
    seriesId?: string; 
    page?: number; 
    limit?: number;
  }) => api.get('/admin/episodes', { params }),

  addEpisode: (seasonId: string, formData: FormData) => {
    return api.post(`/admin/seasons/${seasonId}/episodes`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  updateEpisode: (id: string, formData: FormData) =>
    api.put(`/admin/episodes/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  deleteEpisode: (id: string) => api.delete(`/admin/episodes/${id}`),

  // Genres
  getGenres: () => api.get('/admin/genres'),

  addGenre: (name: string) => api.post('/admin/genres', { name }),
};

// Helper methods for token management and interceptors
const authHelpers = {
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

// User profile API
export const userProfileApi = {
  getProfile: () => api.get('/user/profile'),
  
  updateProfile: (data: {
    name?: string;
    email?: string;
    avatar?: string;
  }) => api.put('/user/profile', data),
};

// Unified API object
export const netflixApiService = {
  auth: authApi,
  movies: moviesApi,
  series: seriesApi,
  profiles: profilesApi,
  user: {
    ...userApi,
    ...userProfileApi,
  },
  admin: adminApi,
  
  // Auth helpers
  setAuthToken: authHelpers.setAuthToken,
  clearAuthToken: authHelpers.clearAuthToken,
  addResponseInterceptor: authHelpers.addResponseInterceptor,
  removeInterceptor: authHelpers.removeInterceptor,
  request: authHelpers.request,
};

export default netflixApiService;
