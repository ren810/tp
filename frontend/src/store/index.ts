import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import contentReducer from './slices/contentSlice';
import streamingReducer from './slices/streamingSlice';
import uiReducer from './slices/uiSlice';

export const store = configureStore({
  reducer: {
    // Regular slices only - no RTK Query in demo mode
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
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;