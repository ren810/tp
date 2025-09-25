import { useDispatch, useSelector, TypedUseSelectorHook } from 'react-redux';
import type { RootState, AppDispatch } from './index';

// Type-safe hooks
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

// Convenience selectors
export const useAuth = () => useAppSelector(state => state.auth);
export const useContent = () => useAppSelector(state => state.content);
export const useStreaming = () => useAppSelector(state => state.streaming);
export const useUI = () => useAppSelector(state => state.ui);

// Specific auth selectors
export const useCurrentUser = () => useAppSelector(state => state.auth.user);
export const useIsAuthenticated = () => useAppSelector(state => state.auth.isAuthenticated);
export const useAuthLoading = () => useAppSelector(state => state.auth.isLoading);

// Specific content selectors
export const useFeaturedContent = () => useAppSelector(state => state.content.featuredContent);
export const useSearchResults = () => useAppSelector(state => state.content.searchResults);
export const useTrendingContent = () => useAppSelector(state => state.content.trendingContent);
export const useRecommendations = () => useAppSelector(state => state.content.recommendations);
export const useFavorites = () => useAppSelector(state => state.content.favorites);
export const useWatchlist = () => useAppSelector(state => state.content.watchlist);
export const useCurrentContent = () => useAppSelector(state => state.content.currentContent);

// Specific streaming selectors
export const useStreamingSession = () => useAppSelector(state => state.streaming.currentSession);
export const useIsStreaming = () => useAppSelector(state => state.streaming.isStreaming);
export const useVideoPlayer = () => useAppSelector(state => ({
  isPlaying: state.streaming.isPlaying,
  currentTime: state.streaming.currentTime,
  duration: state.streaming.duration,
  volume: state.streaming.volume,
  isMuted: state.streaming.isMuted,
  playbackRate: state.streaming.playbackRate,
  quality: state.streaming.quality,
  showControls: state.streaming.showControls,
  isFullscreen: state.streaming.isFullscreen,
}));
export const useWatchProgress = () => useAppSelector(state => state.streaming.watchProgress);

// Specific UI selectors
export const useTheme = () => useAppSelector(state => state.ui.theme);
export const useModals = () => useAppSelector(state => state.ui.modals);
export const useToasts = () => useAppSelector(state => state.ui.toasts);
export const useGlobalLoading = () => useAppSelector(state => state.ui.isGlobalLoading);
export const useGlobalError = () => useAppSelector(state => state.ui.globalError);
export const useIsOnline = () => useAppSelector(state => state.ui.isOnline);
export const useIsInitialized = () => useAppSelector(state => state.ui.isInitialized);