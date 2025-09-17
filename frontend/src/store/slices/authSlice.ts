import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import Cookies from 'js-cookie';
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
  isAuthenticated: !!Cookies.get('accessToken'),
  isLoading: false,
  accessToken: Cookies.get('accessToken') || null,
  refreshToken: Cookies.get('refreshToken') || null,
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
      
      // Store tokens in cookies
      Cookies.set('accessToken', accessToken, { expires: 1/24 }); // 1 hour
      Cookies.set('refreshToken', refreshToken, { expires: 7 }); // 7 days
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
      
      // Remove tokens from cookies
      Cookies.remove('accessToken');
      Cookies.remove('refreshToken');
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
      
      // Update cookies
      Cookies.set('accessToken', accessToken, { expires: 1/24 });
      if (refreshToken) {
        Cookies.set('refreshToken', refreshToken, { expires: 7 });
      }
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