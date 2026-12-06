import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from '@/store';
import AppRouter from '@/router/AppRouter';
import { Toaster } from 'react-hot-toast';
import SocketToastsListener from '@/components/SocketToastsListener';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';

const App: React.FC = () => {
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
      />
      <ThemeProvider>
        <LanguageProvider>
      <BrowserRouter>
        <SocketToastsListener />
        <React.Suspense
          fallback={
            <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
              <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
            </div>
          }
        >
          <AppRouter />
        </React.Suspense>
      </BrowserRouter>
      </LanguageProvider>
      </ThemeProvider>
    </Provider>
  );
};

export default App;
