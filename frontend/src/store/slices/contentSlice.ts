import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Content } from '@/lib/netflixApiService';

interface ContentState {
  // Featured content
  featuredContent: Content[];
  
  // Search and browse
  searchResults: Content[];
  browseResults: Content[];
  searchQuery: string;
  searchFilters: {
    type?: string;
    genres?: string[];
    year?: number;
    rating?: string;
    language?: string;
    sortBy?: string;
    sortOrder?: string;
  };
  
  // Trending
  trendingContent: Content[];
  
  // Recommendations
  recommendations: Content[];
  
  // User lists
  favorites: Content[];
  watchlist: Content[];
  
  // Currently selected content
  currentContent: Content | null;
  
  // Loading states
  isLoadingFeatured: boolean;
  isLoadingSearch: boolean;
  isLoadingTrending: boolean;
  isLoadingRecommendations: boolean;
  isLoadingContent: boolean;
  
  // Pagination
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

const initialState: ContentState = {
  featuredContent: [],
  searchResults: [],
  browseResults: [],
  searchQuery: '',
  searchFilters: {},
  trendingContent: [],
  recommendations: [],
  favorites: [],
  watchlist: [],
  currentContent: null,
  isLoadingFeatured: false,
  isLoadingSearch: false,
  isLoadingTrending: false,
  isLoadingRecommendations: false,
  isLoadingContent: false,
  pagination: {
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  },
};

const contentSlice = createSlice({
  name: 'content',
  initialState,
  reducers: {
    // Featured content
    setFeaturedContent: (state, action: PayloadAction<Content[]>) => {
      state.featuredContent = action.payload;
    },
    
    setFeaturedLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoadingFeatured = action.payload;
    },
    
    // Search
    setSearchResults: (state, action: PayloadAction<Content[]>) => {
      state.searchResults = action.payload;
    },
    
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload;
    },
    
    setSearchFilters: (state, action: PayloadAction<typeof initialState.searchFilters>) => {
      state.searchFilters = { ...state.searchFilters, ...action.payload };
    },
    
    clearSearchFilters: (state) => {
      state.searchFilters = {};
    },
    
    setSearchLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoadingSearch = action.payload;
    },
    
    // Browse
    setBrowseResults: (state, action: PayloadAction<Content[]>) => {
      state.browseResults = action.payload;
    },
    
    // Trending
    setTrendingContent: (state, action: PayloadAction<Content[]>) => {
      state.trendingContent = action.payload;
    },
    
    setTrendingLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoadingTrending = action.payload;
    },
    
    // Recommendations
    setRecommendations: (state, action: PayloadAction<Content[]>) => {
      state.recommendations = action.payload;
    },
    
    setRecommendationsLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoadingRecommendations = action.payload;
    },
    
    // Current content
    setCurrentContent: (state, action: PayloadAction<Content | null>) => {
      state.currentContent = action.payload;
    },
    
    setContentLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoadingContent = action.payload;
    },
    
    // User lists
    setFavorites: (state, action: PayloadAction<Content[]>) => {
      state.favorites = action.payload;
    },
    
    addToFavorites: (state, action: PayloadAction<Content>) => {
      const exists = state.favorites.find(item => item.id === action.payload.id);
      if (!exists) {
        state.favorites.push(action.payload);
      }
    },
    
    removeFromFavorites: (state, action: PayloadAction<string>) => {
      state.favorites = state.favorites.filter(item => item.id !== action.payload);
    },
    
    setWatchlist: (state, action: PayloadAction<Content[]>) => {
      state.watchlist = action.payload;
    },
    
    addToWatchlist: (state, action: PayloadAction<Content>) => {
      const exists = state.watchlist.find(item => item.id === action.payload.id);
      if (!exists) {
        state.watchlist.push(action.payload);
      }
    },
    
    removeFromWatchlist: (state, action: PayloadAction<string>) => {
      state.watchlist = state.watchlist.filter(item => item.id !== action.payload);
    },
    
    // Pagination
    setPagination: (state, action: PayloadAction<typeof initialState.pagination>) => {
      state.pagination = action.payload;
    },
    
    // Clear all content
    clearContent: (state) => {
      state.searchResults = [];
      state.browseResults = [];
      state.currentContent = null;
      state.searchQuery = '';
      state.searchFilters = {};
    },
  },
});

export const {
  // Featured
  setFeaturedContent,
  setFeaturedLoading,
  
  // Search
  setSearchResults,
  setSearchQuery,
  setSearchFilters,
  clearSearchFilters,
  setSearchLoading,
  
  // Browse
  setBrowseResults,
  
  // Trending
  setTrendingContent,
  setTrendingLoading,
  
  // Recommendations
  setRecommendations,
  setRecommendationsLoading,
  
  // Current content
  setCurrentContent,
  setContentLoading,
  
  // User lists
  setFavorites,
  addToFavorites,
  removeFromFavorites,
  setWatchlist,
  addToWatchlist,
  removeFromWatchlist,
  
  // Pagination
  setPagination,
  
  // Clear
  clearContent,
} = contentSlice.actions;

export default contentSlice.reducer;