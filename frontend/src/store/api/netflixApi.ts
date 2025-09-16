import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import Cookies from 'js-cookie';
import type { 
  ApiResponse, 
  PaginatedResponse, 
  Content, 
  User, 
  UserProfile 
} from '@/lib/api';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Base query with auth header
const baseQuery = fetchBaseQuery({
  baseUrl: BASE_URL,
  credentials: 'include',
  prepareHeaders: (headers) => {
    const token = Cookies.get('accessToken');
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

// Enhanced base query with token refresh
const baseQueryWithReauth = async (args: any, api: any, extraOptions: any) => {
  let result = await baseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    // Try to get a new token
    const refreshToken = Cookies.get('refreshToken');
    if (refreshToken) {
      const refreshResult = await baseQuery(
        {
          url: '/auth/refresh',
          method: 'POST',
          body: { refreshToken },
        },
        api,
        extraOptions
      );

      if (refreshResult.data) {
        const { accessToken } = (refreshResult.data as ApiResponse<any>).data;
        
        // Store the new token
        Cookies.set('accessToken', accessToken, { expires: 1/24 }); // 1 hour
        
        // Retry the original query
        result = await baseQuery(args, api, extraOptions);
      } else {
        // Refresh failed - logout
        Cookies.remove('accessToken');
        Cookies.remove('refreshToken');
        window.location.href = '/login';
      }
    }
  }

  return result;
};

export const netflixApi = createApi({
  reducerPath: 'netflixApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Auth', 
    'Content', 
    'User', 
    'Profile', 
    'Streaming', 
    'Recommendation',
    'Watchlist',
    'Favorites'
  ],
  endpoints: (builder) => ({
    // Authentication endpoints
    login: builder.mutation<
      ApiResponse<{ user: User; tokens: { accessToken: string; refreshToken: string } }>,
      { email: string; password: string; deviceInfo?: any }
    >({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: credentials,
      }),
      invalidatesTags: ['Auth', 'User', 'Profile'],
    }),

    register: builder.mutation<
      ApiResponse<{ user: User; tokens: { accessToken: string; refreshToken: string } }>,
      {
        email: string;
        password: string;
        firstName: string;
        lastName: string;
        dateOfBirth?: string;
        country?: string;
      }
    >({
      query: (userData) => ({
        url: '/auth/register',
        method: 'POST',
        body: userData,
      }),
    }),

    logout: builder.mutation<ApiResponse, void>({
      query: () => ({
        url: '/auth/logout',
        method: 'POST',
      }),
      invalidatesTags: ['Auth', 'User', 'Profile'],
    }),

    getCurrentUser: builder.query<ApiResponse<User>, void>({
      query: () => '/user/profile',
      providesTags: ['Auth', 'User'],
    }),

    // Content endpoints
    searchContent: builder.query<
      ApiResponse<{ content: Content[]; query: string; pagination: any }>,
      {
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
      }
    >({
      query: (params) => ({
        url: '/content/search',
        params: params,
      }),
      providesTags: ['Content'],
    }),

    browseContent: builder.query<
      ApiResponse<{ content: Content[]; pagination: any }>,
      {
        type?: string;
        genres?: string;
        year?: number;
        rating?: string;
        language?: string;
        sortBy?: string;
        sortOrder?: string;
        page?: number;
        limit?: number;
      }
    >({
      query: (params) => ({
        url: '/content',
        params: params,
      }),
      providesTags: ['Content'],
    }),

    getFeaturedContent: builder.query<
      ApiResponse<{ featured: Content[] }>,
      { limit?: number; includeHero?: boolean }
    >({
      query: (params = {}) => ({
        url: '/content/featured',
        params: params,
      }),
      providesTags: ['Content'],
    }),

    getContentById: builder.query<
      ApiResponse<Content>,
      { id: string; includeUserData?: boolean }
    >({
      query: ({ id, ...params }) => ({
        url: `/content/${id}`,
        params: params,
      }),
      providesTags: (result, error, { id }) => [
        { type: 'Content' as const, id },
        'Content',
      ],
    }),

    getTrendingContent: builder.query<
      ApiResponse<{ trending: Content[] }>,
      { type?: string; timeframe?: string; limit?: number }
    >({
      query: (params = {}) => ({
        url: '/content/trending',
        params: params,
      }),
      providesTags: ['Content'],
    }),

    getContentByGenre: builder.query<
      ApiResponse<PaginatedResponse<Content>>,
      {
        genre: string;
        type?: string;
        sortBy?: string;
        sortOrder?: string;
        page?: number;
        limit?: number;
      }
    >({
      query: ({ genre, ...params }) => ({
        url: `/content/genre/${genre}`,
        params: params,
      }),
      providesTags: ['Content'],
    }),

    getRecommendations: builder.query<
      ApiResponse<Content[]>,
      { limit?: number; type?: string; diversify?: boolean }
    >({
      query: (params = {}) => ({
        url: '/content/recommendations',
        params: params,
      }),
      providesTags: ['Recommendation'],
    }),

    // User profile endpoints
    getUserProfile: builder.query<ApiResponse<UserProfile>, void>({
      query: () => '/users/profile',
      providesTags: ['Profile'],
    }),

    updateUserProfile: builder.mutation<
      ApiResponse<UserProfile>,
      Partial<UserProfile>
    >({
      query: (profileData) => ({
        url: '/users/profile',
        method: 'PUT',
        body: profileData,
      }),
      invalidatesTags: ['Profile', 'User'],
    }),

    getUserPreferences: builder.query<ApiResponse<any>, void>({
      query: () => '/users/preferences',
      providesTags: ['Profile'],
    }),

    updateUserPreferences: builder.mutation<ApiResponse<any>, any>({
      query: (preferences) => ({
        url: '/users/preferences',
        method: 'PUT',
        body: preferences,
      }),
      invalidatesTags: ['Profile'],
    }),

    // Streaming endpoints
    startStreamingSession: builder.mutation<
      ApiResponse<any>,
      { contentId?: string; episodeId?: string }
    >({
      query: (data) => ({
        url: '/streaming/start',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Streaming'],
    }),

    updateStreamingProgress: builder.mutation<
      ApiResponse,
      {
        contentId?: string;
        episodeId?: string;
        progress: number;
        totalDuration: number;
      }
    >({
      query: (data) => ({
        url: '/streaming/progress',
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Streaming'],
    }),

    endStreamingSession: builder.mutation<ApiResponse, string>({
      query: (sessionId) => ({
        url: '/streaming/end',
        method: 'POST',
        body: { sessionId },
      }),
      invalidatesTags: ['Streaming'],
    }),

    getStreamingHistory: builder.query<
      ApiResponse<PaginatedResponse<any>>,
      { page?: number; limit?: number }
    >({
      query: (params = {}) => ({
        url: '/streaming/history',
        params: params,
      }),
      providesTags: ['Streaming'],
    }),

    // Favorites and Watchlist
    addToFavorites: builder.mutation<ApiResponse, { contentId: string }>({
      query: (data) => ({
        url: '/user/favorites',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Favorites', 'Content'],
    }),

    removeFromFavorites: builder.mutation<ApiResponse, string>({
      query: (contentId) => ({
        url: `/user/favorites/${contentId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Favorites', 'Content'],
    }),

    getFavorites: builder.query<ApiResponse<{ favorites: Content[] }>, void>({
      query: () => '/user/favorites',
      providesTags: ['Favorites'],
    }),

    addToWatchlist: builder.mutation<ApiResponse, { contentId: string; priority?: number }>({
      query: (data) => ({
        url: '/user/watchlist',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Watchlist', 'Content'],
    }),

    removeFromWatchlist: builder.mutation<ApiResponse, string>({
      query: (contentId) => ({
        url: `/user/watchlist/${contentId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Watchlist', 'Content'],
    }),

    getWatchlist: builder.query<ApiResponse<{ watchlist: Content[] }>, void>({
      query: () => '/user/watchlist',
      providesTags: ['Watchlist'],
    }),

    // Continue watching and watch history
    getContinueWatching: builder.query<ApiResponse<any[]>, void>({
      query: () => '/user/continue-watching',
      providesTags: ['Streaming'],
    }),

    getWatchHistory: builder.query<
      ApiResponse<{ history: any[] }>,
      { page?: number; limit?: number }
    >({
      query: (params = {}) => ({
        url: '/user/watch-history',
        params: params,
      }),
      providesTags: ['Streaming'],
    }),

    updateWatchProgress: builder.mutation<
      ApiResponse,
      {
        contentId?: string;
        episodeId?: string;
        progress: number;
        totalDuration: number;
      }
    >({
      query: (data) => ({
        url: '/user/watch-progress',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Streaming'],
    }),

    // Genres
    getGenres: builder.query<ApiResponse<{ genres: any[] }>, void>({
      query: () => '/genres',
      providesTags: ['Content'],
    }),
  }),
});

export const {
  // Auth hooks
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useGetCurrentUserQuery,

  // Content hooks
  useSearchContentQuery,
  useBrowseContentQuery,
  useGetFeaturedContentQuery,
  useGetContentByIdQuery,
  useGetTrendingContentQuery,
  useGetContentByGenreQuery,
  useGetRecommendationsQuery,

  // Profile hooks
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
  useGetUserPreferencesQuery,
  useUpdateUserPreferencesMutation,

  // Streaming hooks
  useStartStreamingSessionMutation,
  useUpdateStreamingProgressMutation,
  useEndStreamingSessionMutation,
  useGetStreamingHistoryQuery,

  // User content hooks
  useAddToFavoritesMutation,
  useRemoveFromFavoritesMutation,
  useGetFavoritesQuery,
  useAddToWatchlistMutation,
  useRemoveFromWatchlistMutation,
  useGetWatchlistQuery,
  useGetContinueWatchingQuery,
  useGetWatchHistoryQuery,
  useUpdateWatchProgressMutation,
  useGetGenresQuery,
} = netflixApi;
