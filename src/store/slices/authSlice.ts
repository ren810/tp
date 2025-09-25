import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { User } from '@/lib/netflixApiService';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  accessToken: string | null;
  refreshToken: string | null;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  accessToken: null,
  refreshToken: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{
        user: User;
        accessToken: string;
        refreshToken: string;
      }>
    ) => {
      const { user, accessToken, refreshToken } = action.payload;
      
      state.user = user;
      state.isAuthenticated = true;
      state.accessToken = accessToken;
      state.refreshToken = refreshToken;
      
      // In demo mode, just store in localStorage for persistence
      localStorage.setItem('demo_user', JSON.stringify(user));
      localStorage.setItem('demo_authenticated', 'true');
    },
    
    updateUser: (state, action: PayloadAction<Partial<User>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },
    
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    
    clearCredentials: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.accessToken = null;
      state.refreshToken = null;
      
      // Remove demo data from localStorage
      localStorage.removeItem('demo_user');
      localStorage.removeItem('demo_authenticated');
    },
    
    updateTokens: (
      state,
      action: PayloadAction<{
        accessToken: string;
        refreshToken?: string;
      }>
    ) => {
      const { accessToken, refreshToken } = action.payload;
      
      state.accessToken = accessToken;
      if (refreshToken) {
        state.refreshToken = refreshToken;
      }
      
      // In demo mode, no need to persist tokens
    },
  },
});

export const {
  setCredentials,
  updateUser,
  setLoading,
  clearCredentials,
  updateTokens,
} = authSlice.actions;

export default authSlice.reducer;