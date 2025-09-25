import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface StreamingSession {
  id: string;
  contentId?: string;
  episodeId?: string;
  startTime: number;
  lastUpdated: number;
}

interface WatchProgress {
  contentId?: string;
  episodeId?: string;
  progress: number;
  totalDuration: number;
  percentage: number;
  lastWatched: string;
}

interface StreamingState {
  // Current streaming session
  currentSession: StreamingSession | null;
  isStreaming: boolean;
  
  // Video player state
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  quality: string;
  
  // Video player controls
  showControls: boolean;
  isFullscreen: boolean;
  
  // Watch progress for all content
  watchProgress: Record<string, WatchProgress>;
  
  // Watch history
  watchHistory: any[];
  
  // Streaming preferences
  autoplay: boolean;
  autoplayNext: boolean;
  skipIntro: boolean;
  subtitlesEnabled: boolean;
  subtitleLanguage: string;
  
  // Loading states
  isLoadingVideo: boolean;
  isBuffering: boolean;
  
  // Error states
  hasError: boolean;
  errorMessage: string | null;
}

const initialState: StreamingState = {
  currentSession: null,
  isStreaming: false,
  
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 1,
  isMuted: false,
  playbackRate: 1,
  quality: 'auto',
  
  showControls: true,
  isFullscreen: false,
  
  watchProgress: {},
  watchHistory: [],
  
  autoplay: true,
  autoplayNext: true,
  skipIntro: true,
  subtitlesEnabled: false,
  subtitleLanguage: 'en',
  
  isLoadingVideo: false,
  isBuffering: false,
  
  hasError: false,
  errorMessage: null,
};

const streamingSlice = createSlice({
  name: 'streaming',
  initialState,
  reducers: {
    // Session management
    startSession: (state, action: PayloadAction<StreamingSession>) => {
      state.currentSession = action.payload;
      state.isStreaming = true;
      state.hasError = false;
      state.errorMessage = null;
    },
    
    endSession: (state) => {
      state.currentSession = null;
      state.isStreaming = false;
      state.isPlaying = false;
      state.currentTime = 0;
    },
    
    updateSession: (state, action: PayloadAction<Partial<StreamingSession>>) => {
      if (state.currentSession) {
        state.currentSession = { ...state.currentSession, ...action.payload };
      }
    },
    
    // Video player controls
    play: (state) => {
      state.isPlaying = true;
    },
    
    pause: (state) => {
      state.isPlaying = false;
    },
    
    setCurrentTime: (state, action: PayloadAction<number>) => {
      state.currentTime = action.payload;
    },
    
    setDuration: (state, action: PayloadAction<number>) => {
      state.duration = action.payload;
    },
    
    setVolume: (state, action: PayloadAction<number>) => {
      state.volume = Math.max(0, Math.min(1, action.payload));
    },
    
    toggleMute: (state) => {
      state.isMuted = !state.isMuted;
    },
    
    setMuted: (state, action: PayloadAction<boolean>) => {
      state.isMuted = action.payload;
    },
    
    setPlaybackRate: (state, action: PayloadAction<number>) => {
      const validRates = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
      state.playbackRate = validRates.includes(action.payload) ? action.payload : 1;
    },
    
    setQuality: (state, action: PayloadAction<string>) => {
      state.quality = action.payload;
    },
    
    toggleControls: (state) => {
      state.showControls = !state.showControls;
    },
    
    setShowControls: (state, action: PayloadAction<boolean>) => {
      state.showControls = action.payload;
    },
    
    toggleFullscreen: (state) => {
      state.isFullscreen = !state.isFullscreen;
    },
    
    setFullscreen: (state, action: PayloadAction<boolean>) => {
      state.isFullscreen = action.payload;
    },
    
    // Watch progress
    updateWatchProgress: (state, action: PayloadAction<{
      contentId?: string;
      episodeId?: string;
      progress: number;
      totalDuration: number;
    }>) => {
      const { contentId, episodeId, progress, totalDuration } = action.payload;
      const key = episodeId || contentId || '';
      
      if (key) {
        const percentage = totalDuration > 0 ? (progress / totalDuration) * 100 : 0;
        
        state.watchProgress[key] = {
          contentId,
          episodeId,
          progress,
          totalDuration,
          percentage,
          lastWatched: new Date().toISOString(),
        };
      }
    },
    
    setWatchProgress: (state, action: PayloadAction<Record<string, WatchProgress>>) => {
      state.watchProgress = action.payload;
    },
    
    clearWatchProgress: (state, action: PayloadAction<string>) => {
      delete state.watchProgress[action.payload];
    },
    
    // Watch history
    setWatchHistory: (state, action: PayloadAction<any[]>) => {
      state.watchHistory = action.payload;
    },
    
    addToWatchHistory: (state, action: PayloadAction<any>) => {
      // Remove existing entry if it exists
      state.watchHistory = state.watchHistory.filter(
        item => !(item.contentId === action.payload.contentId && 
                 item.episodeId === action.payload.episodeId)
      );
      
      // Add to beginning of history
      state.watchHistory.unshift(action.payload);
      
      // Limit history to 100 items
      state.watchHistory = state.watchHistory.slice(0, 100);
    },
    
    // Streaming preferences
    setAutoplay: (state, action: PayloadAction<boolean>) => {
      state.autoplay = action.payload;
    },
    
    setAutoplayNext: (state, action: PayloadAction<boolean>) => {
      state.autoplayNext = action.payload;
    },
    
    setSkipIntro: (state, action: PayloadAction<boolean>) => {
      state.skipIntro = action.payload;
    },
    
    setSubtitlesEnabled: (state, action: PayloadAction<boolean>) => {
      state.subtitlesEnabled = action.payload;
    },
    
    setSubtitleLanguage: (state, action: PayloadAction<string>) => {
      state.subtitleLanguage = action.payload;
    },
    
    // Loading states
    setVideoLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoadingVideo = action.payload;
    },
    
    setBuffering: (state, action: PayloadAction<boolean>) => {
      state.isBuffering = action.payload;
    },
    
    // Error handling
    setError: (state, action: PayloadAction<{ hasError: boolean; message?: string }>) => {
      state.hasError = action.payload.hasError;
      state.errorMessage = action.payload.message || null;
    },
    
    clearError: (state) => {
      state.hasError = false;
      state.errorMessage = null;
    },
    
    // Reset streaming state
    resetStreamingState: (state) => {
      return {
        ...initialState,
        watchProgress: state.watchProgress,
        watchHistory: state.watchHistory,
        autoplay: state.autoplay,
        autoplayNext: state.autoplayNext,
        skipIntro: state.skipIntro,
        subtitlesEnabled: state.subtitlesEnabled,
        subtitleLanguage: state.subtitleLanguage,
      };
    },
  },
});

export const {
  // Session
  startSession,
  endSession,
  updateSession,
  
  // Player controls
  play,
  pause,
  setCurrentTime,
  setDuration,
  setVolume,
  toggleMute,
  setMuted,
  setPlaybackRate,
  setQuality,
  toggleControls,
  setShowControls,
  toggleFullscreen,
  setFullscreen,
  
  // Watch progress
  updateWatchProgress,
  setWatchProgress,
  clearWatchProgress,
  
  // Watch history
  setWatchHistory,
  addToWatchHistory,
  
  // Preferences
  setAutoplay,
  setAutoplayNext,
  setSkipIntro,
  setSubtitlesEnabled,
  setSubtitleLanguage,
  
  // Loading
  setVideoLoading,
  setBuffering,
  
  // Error
  setError,
  clearError,
  
  // Reset
  resetStreamingState,
} = streamingSlice.actions;

export default streamingSlice.reducer;