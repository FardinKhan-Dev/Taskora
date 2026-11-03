import { configureStore } from '@reduxjs/toolkit';
import { api } from '@/services/api';
import authReducer from '@/features/auth/authSlice';

export const store = configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
    auth: authReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(api.middleware),
  devTools: import.meta.env.MODE !== 'production',
});

// Typed RootState and AppDispatch — use these throughout the app
// instead of `useSelector` and `useDispatch` directly
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
