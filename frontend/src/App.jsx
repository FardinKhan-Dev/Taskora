import React from 'react';
import { BrowserRouter } from 'react-router-dom';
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
            <BrowserRouter>
                <SocketToastsListener />
                <React.Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div></div>}>
                    <AppRouter />
                </React.Suspense>
            </BrowserRouter>
        </Provider>
    );
};

export default App;