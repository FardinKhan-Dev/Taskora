import React from 'react';
import { Provider } from 'react-redux';
import { store } from './store';
import AppRouter from './router/AppRouter';
import { Toaster } from 'react-hot-toast';
import SocketToastsListener from './components/SocketToastsListener';

// const HEADER_HEIGHT_PX = '6px'

const App = () => {
    return (
        <Provider store={store}>
            <Toaster 
                position="top-right"
                reverseOrder={false}
                toastOptions={{
                    style: {
                        background: 'rgb(243, 244, 246)', 
                        color: 'rgb(17, 24, 39)', 
                        fontSize: '15px',
                        padding: '12px',
                        borderRadius: '10px', 
                    },
                }}
                // containerStyle={{
                //     top: HEADER_HEIGHT_PX + 10,
                //     left: 0,
                //     right: 0,
                //     zIndex: 9999,
                // }}
            />
            <SocketToastsListener />
            <React.Suspense>
            <AppRouter />
            </React.Suspense>
        </Provider>
    );
};

export default App;