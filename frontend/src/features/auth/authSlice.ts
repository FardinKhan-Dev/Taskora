import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { AuthState, SetCredentialsPayload, User } from '@/types';

const loadUser = (): User | null => {
  try {
    const localUser = localStorage.getItem('user');
    const sessionUser = sessionStorage.getItem('user');

    if (localUser && localUser !== 'undefined') {
      return JSON.parse(localUser) as User;
    }

    if (sessionUser && sessionUser !== 'undefined') {
      return JSON.parse(sessionUser) as User;
    }

    return null;
  } catch (error) {
    console.error('Failed to parse stored user:', error);
    localStorage.removeItem('user');
    sessionStorage.removeItem('user');
    return null;
  }
};

const initialState: AuthState = {
  user: loadUser(),
  remember: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action: PayloadAction<SetCredentialsPayload>) => {
      const { user, remember } = action.payload;

      if (!user) {
        console.warn('setCredentials received invalid user payload');
        return;
      }

      const mergedUser =
        state.user && (!user._id || state.user._id === user._id)
          ? { ...state.user, ...user }
          : user;

      state.user = mergedUser;
      if (remember !== undefined) {
        state.remember = remember;
      }

      if (remember === true) {
        localStorage.setItem('user', JSON.stringify(mergedUser));
        sessionStorage.removeItem('user');
      } else if (remember === false) {
        sessionStorage.setItem('user', JSON.stringify(mergedUser));
        localStorage.removeItem('user');
      }
    },
    logout: (state) => {
      state.user = null;
      state.remember = false;
      localStorage.removeItem('user');
      sessionStorage.removeItem('user');
    },
  },
});

export const { setCredentials, logout } = authSlice.actions;
export const selectCurrentUser = (state: { auth: AuthState }) => state.auth.user;
export default authSlice.reducer;
