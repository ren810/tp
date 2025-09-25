import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
  duration?: number;
}

interface Modal {
  id: string;
  type: 'login' | 'register' | 'content-details' | 'profile' | 'settings' | 'trailer';
  props?: any;
}

interface UIState {
  // Theme
  theme: 'light' | 'dark' | 'system';
  
  // Loading states
  isGlobalLoading: boolean;
  loadingMessage: string;
  
  // Navigation
  sidebarOpen: boolean;
  mobileMenuOpen: boolean;
  
  // Modals
  modals: Modal[];
  
  // Toast notifications
  toasts: Toast[];
  
  // Search
  searchOpen: boolean;
  
  // Video player UI
  playerControlsVisible: boolean;
  playerSettingsOpen: boolean;
  
  // Content grid layout
  gridLayout: 'grid' | 'list';
  itemsPerRow: number;
  
  // Filters
  filtersOpen: boolean;
  
  // Error states
  globalError: {
    hasError: boolean;
    message?: string;
    code?: string;
  };
  
  // Network status
  isOnline: boolean;
  
  // App initialization
  isInitialized: boolean;
}

const initialState: UIState = {
  theme: 'dark',
  isGlobalLoading: false,
  loadingMessage: '',
  sidebarOpen: false,
  mobileMenuOpen: false,
  modals: [],
  toasts: [],
  searchOpen: false,
  playerControlsVisible: true,
  playerSettingsOpen: false,
  gridLayout: 'grid',
  itemsPerRow: 4,
  filtersOpen: false,
  globalError: {
    hasError: false,
  },
  isOnline: navigator.onLine,
  isInitialized: false,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    // Theme
    setTheme: (state, action: PayloadAction<'light' | 'dark' | 'system'>) => {
      state.theme = action.payload;
    },
    
    // Global loading
    setGlobalLoading: (state, action: PayloadAction<{ loading: boolean; message?: string }>) => {
      state.isGlobalLoading = action.payload.loading;
      state.loadingMessage = action.payload.message || '';
    },
    
    // Navigation
    setSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.sidebarOpen = action.payload;
    },
    
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    
    setMobileMenuOpen: (state, action: PayloadAction<boolean>) => {
      state.mobileMenuOpen = action.payload;
    },
    
    toggleMobileMenu: (state) => {
      state.mobileMenuOpen = !state.mobileMenuOpen;
    },
    
    // Modals
    openModal: (state, action: PayloadAction<Modal>) => {
      // Remove existing modal of the same type
      state.modals = state.modals.filter(modal => modal.type !== action.payload.type);
      // Add new modal
      state.modals.push(action.payload);
    },
    
    closeModal: (state, action: PayloadAction<string>) => {
      state.modals = state.modals.filter(modal => modal.id !== action.payload);
    },
    
    closeModalByType: (state, action: PayloadAction<string>) => {
      state.modals = state.modals.filter(modal => modal.type !== action.payload);
    },
    
    closeAllModals: (state) => {
      state.modals = [];
    },
    
    // Toast notifications
    addToast: (state, action: PayloadAction<Omit<Toast, 'id'>>) => {
      const id = Date.now().toString();
      state.toasts.push({
        id,
        ...action.payload,
        duration: action.payload.duration || 5000,
      });
    },
    
    removeToast: (state, action: PayloadAction<string>) => {
      state.toasts = state.toasts.filter(toast => toast.id !== action.payload);
    },
    
    clearToasts: (state) => {
      state.toasts = [];
    },
    
    // Search
    setSearchOpen: (state, action: PayloadAction<boolean>) => {
      state.searchOpen = action.payload;
    },
    
    toggleSearch: (state) => {
      state.searchOpen = !state.searchOpen;
    },
    
    // Video player UI
    setPlayerControlsVisible: (state, action: PayloadAction<boolean>) => {
      state.playerControlsVisible = action.payload;
    },
    
    togglePlayerControls: (state) => {
      state.playerControlsVisible = !state.playerControlsVisible;
    },
    
    setPlayerSettingsOpen: (state, action: PayloadAction<boolean>) => {
      state.playerSettingsOpen = action.payload;
    },
    
    togglePlayerSettings: (state) => {
      state.playerSettingsOpen = !state.playerSettingsOpen;
    },
    
    // Content grid layout
    setGridLayout: (state, action: PayloadAction<'grid' | 'list'>) => {
      state.gridLayout = action.payload;
    },
    
    setItemsPerRow: (state, action: PayloadAction<number>) => {
      state.itemsPerRow = Math.max(1, Math.min(6, action.payload));
    },
    
    // Filters
    setFiltersOpen: (state, action: PayloadAction<boolean>) => {
      state.filtersOpen = action.payload;
    },
    
    toggleFilters: (state) => {
      state.filtersOpen = !state.filtersOpen;
    },
    
    // Error handling
    setGlobalError: (state, action: PayloadAction<{
      hasError: boolean;
      message?: string;
      code?: string;
    }>) => {
      state.globalError = action.payload;
    },
    
    clearGlobalError: (state) => {
      state.globalError = { hasError: false };
    },
    
    // Network status
    setOnlineStatus: (state, action: PayloadAction<boolean>) => {
      state.isOnline = action.payload;
    },
    
    // App initialization
    setInitialized: (state, action: PayloadAction<boolean>) => {
      state.isInitialized = action.payload;
    },
    
    // Reset UI state (for logout)
    resetUIState: (state) => {
      return {
        ...initialState,
        theme: state.theme,
        isOnline: state.isOnline,
      };
    },
  },
});

export const {
  // Theme
  setTheme,
  
  // Loading
  setGlobalLoading,
  
  // Navigation
  setSidebarOpen,
  toggleSidebar,
  setMobileMenuOpen,
  toggleMobileMenu,
  
  // Modals
  openModal,
  closeModal,
  closeModalByType,
  closeAllModals,
  
  // Toast
  addToast,
  removeToast,
  clearToasts,
  
  // Search
  setSearchOpen,
  toggleSearch,
  
  // Player UI
  setPlayerControlsVisible,
  togglePlayerControls,
  setPlayerSettingsOpen,
  togglePlayerSettings,
  
  // Layout
  setGridLayout,
  setItemsPerRow,
  
  // Filters
  setFiltersOpen,
  toggleFilters,
  
  // Error
  setGlobalError,
  clearGlobalError,
  
  // Network
  setOnlineStatus,
  
  // Init
  setInitialized,
  
  // Reset
  resetUIState,
} = uiSlice.actions;

export default uiSlice.reducer;