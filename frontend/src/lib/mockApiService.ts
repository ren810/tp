// Mock API service using static data to replace all backend calls
import {
  sampleMovies,
  sampleSeries,
  sampleContent,
  sampleUser,
  sampleAdminUser,
  sampleProfiles,
  sampleWatchHistory,
  sampleMyList,
  sampleGenres,
  featuredContent,
  trendingContent,
  newReleases,
  adminStats,
  createMockResponse,
  createPaginatedResponse,
  searchContent,
  filterByGenre,
  sampleEpisodes,
  sampleSeasons,
} from '@/data/staticData';

import type {
  Movie,
  Series,
  User,
  Profile,
  WatchHistory,
  MyListItem,
  Episode,
  Season,
  Content,
  ApiResponse,
  PaginatedResponse,
} from './netflixApiService';

// Simulate API delay
const simulateDelay = (ms: number = 300) => new Promise(resolve => setTimeout(resolve, ms));

// Local storage helpers for persistent state across sessions
const getFromStorage = (key: string, defaultValue: any) => {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : defaultValue;
  } catch {
    return defaultValue;
  }
};

const saveToStorage = (key: string, value: any) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Handle storage errors gracefully
  }
};

// Mock data with local storage persistence
let localMovies = getFromStorage('mock_movies', sampleMovies);
let localSeries = getFromStorage('mock_series', sampleSeries);
let localMyList = getFromStorage('mock_mylist', sampleMyList);
let localWatchHistory = getFromStorage('mock_watch_history', sampleWatchHistory);
let localGenres = getFromStorage('mock_genres', sampleGenres);

// Mock Authentication API
export const mockAuthApi = {
  login: async (credentials: { email: string; password: string }) => {
    await simulateDelay();
    const user = credentials.email.includes('admin') ? sampleAdminUser : sampleUser;
    return createMockResponse({
      user,
      tokens: {
        accessToken: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
      },
    });
  },

  register: async (userData: any) => {
    await simulateDelay();
    const user = { ...sampleUser, ...userData };
    return createMockResponse({
      user,
      tokens: {
        accessToken: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
      },
    });
  },

  logout: async () => {
    await simulateDelay();
    return createMockResponse({});
  },

  refreshToken: async (refreshToken: string) => {
    await simulateDelay();
    return createMockResponse({
      accessToken: 'new-mock-access-token',
      refreshToken: 'new-mock-refresh-token',
    });
  },

  getCurrentUser: async () => {
    await simulateDelay();
    return createMockResponse(sampleUser);
  },

  getSessions: async () => {
    await simulateDelay();
    return createMockResponse([]);
  },

  logoutFromSession: async (sessionId: string) => {
    await simulateDelay();
    return createMockResponse({});
  },
};

// Mock Movies API
export const mockMoviesApi = {
  getAll: async (params: any = {}) => {
    await simulateDelay();
    let results = localMovies;
    
    if (params.genre) {
      results = results.filter((movie: Movie) => 
        movie.genre.toLowerCase().includes(params.genre.toLowerCase())
      );
    }
    
    if (params.year) {
      results = results.filter((movie: Movie) => movie.year === params.year);
    }
    
    if (params.search) {
      results = results.filter((movie: Movie) =>
        movie.title.toLowerCase().includes(params.search.toLowerCase()) ||
        movie.description.toLowerCase().includes(params.search.toLowerCase())
      );
    }
    
    return createMockResponse(createPaginatedResponse(results, params.page, params.limit));
  },

  getById: async (id: string) => {
    await simulateDelay();
    const movie = localMovies.find((m: Movie) => m.id === id);
    return movie ? createMockResponse(movie) : createMockResponse(null, false, 'Movie not found');
  },

  getTrending: async (params: any = {}) => {
    await simulateDelay();
    const trending = [...localMovies]
      .sort((a, b) => (b.views || 0) - (a.views || 0))
      .slice(0, params.limit || 10);
    return createMockResponse(trending);
  },

  getNewReleases: async (params: any = {}) => {
    await simulateDelay();
    const newReleases = [...localMovies]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, params.limit || 10);
    return createMockResponse(newReleases);
  },

  getByGenre: async (genre: string, params: any = {}) => {
    await simulateDelay();
    const results = localMovies.filter((movie: Movie) =>
      movie.genre.toLowerCase().includes(genre.toLowerCase())
    );
    return createMockResponse(createPaginatedResponse(results, params.page, params.limit));
  },

  search: async (query: string, params: any = {}) => {
    await simulateDelay();
    const results = localMovies.filter((movie: Movie) =>
      movie.title.toLowerCase().includes(query.toLowerCase()) ||
      movie.description.toLowerCase().includes(query.toLowerCase()) ||
      movie.genre.toLowerCase().includes(query.toLowerCase())
    );
    return createMockResponse(createPaginatedResponse(results, params.page, params.limit));
  },

  incrementViews: async (id: string) => {
    await simulateDelay();
    const movieIndex = localMovies.findIndex((m: Movie) => m.id === id);
    if (movieIndex !== -1) {
      localMovies[movieIndex].views = (localMovies[movieIndex].views || 0) + 1;
      saveToStorage('mock_movies', localMovies);
    }
    return createMockResponse({});
  },
};

// Mock Series API
export const mockSeriesApi = {
  getAll: async (params: any = {}) => {
    await simulateDelay();
    let results = localSeries;
    
    if (params.genre) {
      results = results.filter((series: Series) => 
        series.genre.toLowerCase().includes(params.genre.toLowerCase())
      );
    }
    
    if (params.search) {
      results = results.filter((series: Series) =>
        series.title.toLowerCase().includes(params.search.toLowerCase()) ||
        series.description.toLowerCase().includes(params.search.toLowerCase())
      );
    }
    
    return createMockResponse(createPaginatedResponse(results, params.page, params.limit));
  },

  getById: async (id: string) => {
    await simulateDelay();
    const series = localSeries.find((s: Series) => s.id === id);
    return series ? createMockResponse(series) : createMockResponse(null, false, 'Series not found');
  },

  getTrending: async (params: any = {}) => {
    await simulateDelay();
    return createMockResponse(localSeries.slice(0, params.limit || 10));
  },

  getNewReleases: async (params: any = {}) => {
    await simulateDelay();
    return createMockResponse(localSeries.slice(0, params.limit || 10));
  },

  getByGenre: async (genre: string, params: any = {}) => {
    await simulateDelay();
    const results = localSeries.filter((series: Series) =>
      series.genre.toLowerCase().includes(genre.toLowerCase())
    );
    return createMockResponse(createPaginatedResponse(results, params.page, params.limit));
  },

  search: async (query: string, params: any = {}) => {
    await simulateDelay();
    const results = localSeries.filter((series: Series) =>
      series.title.toLowerCase().includes(query.toLowerCase()) ||
      series.description.toLowerCase().includes(query.toLowerCase())
    );
    return createMockResponse(createPaginatedResponse(results, params.page, params.limit));
  },

  getSeasons: async (seriesId: string) => {
    await simulateDelay();
    const series = localSeries.find((s: Series) => s.id === seriesId);
    return series?.seasons ? createMockResponse(series.seasons) : createMockResponse([]);
  },

  getEpisodes: async (seriesId: string, seasonId: string) => {
    await simulateDelay();
    const series = localSeries.find((s: Series) => s.id === seriesId);
    const season = series?.seasons?.find((s: Season) => s.id === seasonId);
    return season?.episodes ? createMockResponse(season.episodes) : createMockResponse([]);
  },
};

// Mock Content API (unified)
export const mockContentApi = {
  search: async (params: any = {}) => {
    await simulateDelay();
    const results = searchContent(params.q || '', params.type);
    return createMockResponse(createPaginatedResponse(results, params.page, params.limit));
  },

  browse: async (params: any = {}) => {
    await simulateDelay();
    let results = sampleContent;
    
    if (params.type === 'movie') {
      results = results.filter(item => item.type === 'movie');
    } else if (params.type === 'series') {
      results = results.filter(item => item.type === 'series');
    }
    
    if (params.genres) {
      results = results.filter(item =>
        item.genre.toLowerCase().includes(params.genres.toLowerCase())
      );
    }
    
    return createMockResponse(createPaginatedResponse(results, params.page, params.limit));
  },

  getFeatured: async (params: any = {}) => {
    await simulateDelay();
    return createMockResponse(featuredContent.slice(0, params.limit || 6));
  },

  getById: async (id: string) => {
    await simulateDelay();
    const content = sampleContent.find(item => item.id === id);
    return content ? createMockResponse(content) : createMockResponse(null, false, 'Content not found');
  },

  getTrending: async (params: any = {}) => {
    await simulateDelay();
    return createMockResponse(trendingContent.slice(0, params.limit || 8));
  },

  getByGenre: async (genre: string, params: any = {}) => {
    await simulateDelay();
    const results = filterByGenre(genre, params.type);
    return createMockResponse(createPaginatedResponse(results, params.page, params.limit));
  },

  getRecommendations: async (params: any = {}) => {
    await simulateDelay();
    return createMockResponse(sampleContent.slice(0, params.limit || 10));
  },
};

// Mock User API
export const mockUserApi = {
  getProfile: async () => {
    await simulateDelay();
    return createMockResponse(sampleUser.profile);
  },

  updateProfile: async (profileData: any) => {
    await simulateDelay();
    return createMockResponse({ ...sampleUser.profile, ...profileData });
  },

  getPreferences: async () => {
    await simulateDelay();
    return createMockResponse({
      language: 'en',
      autoplayNext: true,
      autoplayPreviews: true,
      contentRating: 'R',
    });
  },

  updatePreferences: async (preferences: any) => {
    await simulateDelay();
    return createMockResponse(preferences);
  },

  getDevices: async () => {
    await simulateDelay();
    return createMockResponse([
      { id: '1', name: 'Chrome Browser', type: 'web', lastActive: '2024-01-15T10:00:00Z' },
      { id: '2', name: 'Mobile App', type: 'mobile', lastActive: '2024-01-14T15:30:00Z' },
    ]);
  },

  removeDevice: async (deviceId: string) => {
    await simulateDelay();
    return createMockResponse({});
  },

  changePassword: async (passwordData: any) => {
    await simulateDelay();
    return createMockResponse({});
  },

  getMyList: async (profileId?: string) => {
    await simulateDelay();
    return createMockResponse(localMyList);
  },

  addToMyList: async (contentId: string, type: 'movie' | 'series') => {
    await simulateDelay();
    const content = type === 'movie' 
      ? localMovies.find((m: Movie) => m.id === contentId)
      : localSeries.find((s: Series) => s.id === contentId);
    
    if (content && !localMyList.find((item: MyListItem) => 
      (item.movieId === contentId && type === 'movie') || 
      (item.seriesId === contentId && type === 'series')
    )) {
      const newItem: MyListItem = {
        id: `list_${Date.now()}`,
        profileId: 'profile1',
        ...(type === 'movie' ? { movieId: contentId, movie: content } : { seriesId: contentId, series: content }),
        addedAt: new Date().toISOString(),
      };
      localMyList.push(newItem);
      saveToStorage('mock_mylist', localMyList);
    }
    
    return createMockResponse({});
  },

  removeFromMyList: async (contentId: string) => {
    await simulateDelay();
    localMyList = localMyList.filter((item: MyListItem) => 
      item.movieId !== contentId && item.seriesId !== contentId
    );
    saveToStorage('mock_mylist', localMyList);
    return createMockResponse({});
  },

  getContinueWatching: async () => {
    await simulateDelay();
    return createMockResponse(localWatchHistory.filter((h: WatchHistory) => !h.completed));
  },

  updateWatchProgress: async (data: any) => {
    await simulateDelay();
    const existingIndex = localWatchHistory.findIndex((h: WatchHistory) => 
      h.movieId === data.contentId || h.episodeId === data.episodeId
    );
    
    if (existingIndex !== -1) {
      localWatchHistory[existingIndex].progress = data.progress;
      localWatchHistory[existingIndex].completed = data.progress >= data.duration * 0.9;
    } else {
      const newHistory: WatchHistory = {
        id: `watch_${Date.now()}`,
        profileId: 'profile1',
        ...(data.contentId ? { movieId: data.contentId } : { episodeId: data.episodeId }),
        progress: data.progress,
        duration: data.duration,
        completed: data.progress >= data.duration * 0.9,
        watchedAt: new Date().toISOString(),
      };
      localWatchHistory.push(newHistory);
    }
    
    saveToStorage('mock_watch_history', localWatchHistory);
    return createMockResponse({});
  },

  getWatchHistory: async () => {
    await simulateDelay();
    return createMockResponse(localWatchHistory);
  },

  likeContent: async (contentId: string, isLike: boolean) => {
    await simulateDelay();
    return createMockResponse({});
  },

  getRecommendations: async () => {
    await simulateDelay();
    return createMockResponse(sampleContent.slice(0, 10));
  },
};

// Mock Profiles API
export const mockProfilesApi = {
  getAll: async () => {
    await simulateDelay();
    return createMockResponse(sampleProfiles);
  },

  create: async (profileData: any) => {
    await simulateDelay();
    const newProfile = {
      id: `profile_${Date.now()}`,
      userId: 'user1',
      ...profileData,
      createdAt: new Date().toISOString(),
    };
    return createMockResponse(newProfile);
  },

  update: async (id: string, profileData: any) => {
    await simulateDelay();
    const profile = sampleProfiles.find(p => p.id === id);
    return createMockResponse({ ...profile, ...profileData });
  },

  delete: async (id: string) => {
    await simulateDelay();
    return createMockResponse({});
  },

  switch: async (id: string) => {
    await simulateDelay();
    return createMockResponse({});
  },
};

// Mock Streaming API
export const mockStreamingApi = {
  startSession: async (data: any) => {
    await simulateDelay();
    return createMockResponse({ sessionId: `session_${Date.now()}` });
  },

  updateProgress: async (data: any) => {
    await simulateDelay();
    return createMockResponse({});
  },

  endSession: async (sessionId: string) => {
    await simulateDelay();
    return createMockResponse({});
  },

  getSessions: async () => {
    await simulateDelay();
    return createMockResponse([]);
  },

  getHistory: async (params: any = {}) => {
    await simulateDelay();
    return createMockResponse(createPaginatedResponse(localWatchHistory, params.page, params.limit));
  },
};

// Mock Admin API
export const mockAdminApi = {
  getStats: async () => {
    await simulateDelay();
    return createMockResponse(adminStats);
  },

  getUsers: async (params: any = {}) => {
    await simulateDelay();
    const users = [sampleUser, sampleAdminUser];
    return createMockResponse(createPaginatedResponse(users, params.page, params.limit));
  },

  deleteUser: async (id: string) => {
    await simulateDelay();
    return createMockResponse({});
  },

  getAllMovies: async (params: any = {}) => {
    await simulateDelay();
    return createMockResponse(createPaginatedResponse(localMovies, params.page, params.limit));
  },

  addMovie: async (formData: FormData) => {
    await simulateDelay();
    const newMovie = {
      id: `movie_${Date.now()}`,
      title: formData.get('title') as string || 'New Movie',
      description: formData.get('description') as string || 'New movie description',
      genre: formData.get('genre') as string || 'Action',
      year: parseInt(formData.get('year') as string) || new Date().getFullYear(),
      duration: parseInt(formData.get('duration') as string) || 120,
      ageRating: formData.get('ageRating') as string || 'PG-13',
      director: formData.get('director') as string || 'Unknown Director',
      cast: (formData.get('cast') as string)?.split(',') || [],
      videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=400&h=600&fit=crop',
      views: 0,
      createdAt: new Date().toISOString(),
    };
    localMovies.push(newMovie);
    saveToStorage('mock_movies', localMovies);
    return createMockResponse(newMovie);
  },

  updateMovie: async (id: string, formData: FormData) => {
    await simulateDelay();
    const movieIndex = localMovies.findIndex((m: Movie) => m.id === id);
    if (movieIndex !== -1) {
      localMovies[movieIndex] = {
        ...localMovies[movieIndex],
        title: formData.get('title') as string || localMovies[movieIndex].title,
        description: formData.get('description') as string || localMovies[movieIndex].description,
        // Add other fields as needed
      };
      saveToStorage('mock_movies', localMovies);
      return createMockResponse(localMovies[movieIndex]);
    }
    return createMockResponse(null, false, 'Movie not found');
  },

  deleteMovie: async (id: string) => {
    await simulateDelay();
    localMovies = localMovies.filter((m: Movie) => m.id !== id);
    saveToStorage('mock_movies', localMovies);
    return createMockResponse({});
  },

  getAllSeries: async (params: any = {}) => {
    await simulateDelay();
    return createMockResponse(createPaginatedResponse(localSeries, params.page, params.limit));
  },

  addSeries: async (formData: FormData) => {
    await simulateDelay();
    const newSeries = {
      id: `series_${Date.now()}`,
      title: formData.get('title') as string || 'New Series',
      description: formData.get('description') as string || 'New series description',
      genre: formData.get('genre') as string || 'Drama',
      year: parseInt(formData.get('year') as string) || new Date().getFullYear(),
      ageRating: formData.get('ageRating') as string || 'TV-14',
      creator: formData.get('creator') as string || 'Unknown Creator',
      cast: (formData.get('cast') as string)?.split(',') || [],
      thumbnailUrl: 'https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=400&h=600&fit=crop',
      createdAt: new Date().toISOString(),
      seasons: [],
    };
    localSeries.push(newSeries);
    saveToStorage('mock_series', localSeries);
    return createMockResponse(newSeries);
  },

  updateSeries: async (id: string, formData: FormData) => {
    await simulateDelay();
    const seriesIndex = localSeries.findIndex((s: Series) => s.id === id);
    if (seriesIndex !== -1) {
      localSeries[seriesIndex] = {
        ...localSeries[seriesIndex],
        title: formData.get('title') as string || localSeries[seriesIndex].title,
        description: formData.get('description') as string || localSeries[seriesIndex].description,
      };
      saveToStorage('mock_series', localSeries);
      return createMockResponse(localSeries[seriesIndex]);
    }
    return createMockResponse(null, false, 'Series not found');
  },

  deleteSeries: async (id: string) => {
    await simulateDelay();
    localSeries = localSeries.filter((s: Series) => s.id !== id);
    saveToStorage('mock_series', localSeries);
    return createMockResponse({});
  },

  getAllSeasons: async (params: any = {}) => {
    await simulateDelay();
    return createMockResponse(createPaginatedResponse(sampleSeasons, params.page, params.limit));
  },

  addSeason: async (seriesId: string, seasonData: any) => {
    await simulateDelay();
    return createMockResponse({
      id: `season_${Date.now()}`,
      seriesId,
      ...seasonData,
      episodes: [],
    });
  },

  updateSeason: async (id: string, seasonData: any) => {
    await simulateDelay();
    return createMockResponse({ id, ...seasonData });
  },

  deleteSeason: async (id: string) => {
    await simulateDelay();
    return createMockResponse({});
  },

  getAllEpisodes: async (params: any = {}) => {
    await simulateDelay();
    return createMockResponse(createPaginatedResponse(sampleEpisodes, params.page, params.limit));
  },

  addEpisode: async (seasonId: string, formData: FormData) => {
    await simulateDelay();
    return createMockResponse({
      id: `episode_${Date.now()}`,
      seasonId,
      title: formData.get('title') as string || 'New Episode',
      episodeNumber: parseInt(formData.get('episodeNumber') as string) || 1,
      duration: parseInt(formData.get('duration') as string) || 45,
      videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
      viewCount: 0,
    });
  },

  updateEpisode: async (id: string, formData: FormData) => {
    await simulateDelay();
    return createMockResponse({ id, title: formData.get('title') });
  },

  deleteEpisode: async (id: string) => {
    await simulateDelay();
    return createMockResponse({});
  },

  getGenres: async () => {
    await simulateDelay();
    return createMockResponse(localGenres);
  },

  addGenre: async (name: string) => {
    await simulateDelay();
    if (!localGenres.includes(name)) {
      localGenres.push(name);
      saveToStorage('mock_genres', localGenres);
    }
    return createMockResponse(name);
  },
};

// Unified Mock API Service
export const mockNetflixApiService = {
  auth: mockAuthApi,
  movies: mockMoviesApi,
  series: mockSeriesApi,
  content: mockContentApi,
  user: mockUserApi,
  profiles: mockProfilesApi,
  streaming: mockStreamingApi,
  admin: mockAdminApi,
  
  // Auth helpers (mock versions)
  setAuthToken: (token: string) => {
    // Mock implementation - just log in demo mode
    console.log('Mock: Setting auth token:', token);
  },
  
  clearAuthToken: () => {
    console.log('Mock: Clearing auth token');
  },
  
  addResponseInterceptor: (onFulfilled?: any, onRejected?: any) => {
    console.log('Mock: Adding response interceptor');
    return 0; // Mock interceptor ID
  },
  
  removeInterceptor: (interceptor: number) => {
    console.log('Mock: Removing interceptor:', interceptor);
  },
  
  request: (config: any) => {
    console.log('Mock: Making request:', config);
    return Promise.resolve({ data: createMockResponse({}) });
  },
};

export default mockNetflixApiService;