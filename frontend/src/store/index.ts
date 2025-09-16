import { configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { netflixApi } from './api/netflixApi';
import authReducer from './slices/authSlice';
import contentReducer from './slices/contentSlice';
import streamingReducer from './slices/streamingSlice';
import uiReducer from './slices/uiSlice';

export const store = configureStore({
  reducer: {
    // RTK Query API
    [netflixApi.reducerPath]: netflixApi.reducer,
    
    // Regular slices
    auth: authReducer,
    content: contentReducer,
    streaming: streamingReducer,
    ui: uiReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
    }).concat(netflixApi.middleware),
});

// Enable listener behavior for the store
setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;