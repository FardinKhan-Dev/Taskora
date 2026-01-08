import { createSlice } from '@reduxjs/toolkit';


const loadUser = () => {
    try {
        const localUser = localStorage.getItem('user');
        const sessionUser = sessionStorage.getItem('user');

        if (localUser && localUser !== 'undefined') {
            return JSON.parse(localUser);
        }

        if (sessionUser && sessionUser !== 'undefined') {
            return JSON.parse(sessionUser);
        }

        return null;
    } catch (error) {
        console.error("Failed to parse stored user:", error);
        localStorage.removeItem('user');
        sessionStorage.removeItem('user');
        return null;
    }
};


const authSlice = createSlice({
    name: 'auth',
    initialState: {
        user: loadUser(),
        remember: false,
    },
    reducers: {
        setCredentials: (state, action) => {
            const { user, remember } = action.payload;
            

            if (!user) {
                console.warn("setCredentials received invalid user payload");
                return;
            }


            state.user = user;
            state.remember = remember;

            if (remember === true) {
                localStorage.setItem('user', JSON.stringify(user));
                sessionStorage.removeItem('user');
            } else if (remember === false) {
                sessionStorage.setItem('user', JSON.stringify(user));
                localStorage.removeItem('user');
            } else {
                return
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
export const selectCurrentUser = (state) => state.auth.user;
export default authSlice.reducer;