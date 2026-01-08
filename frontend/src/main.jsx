import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux';
import { HeroUIProvider } from "@heroui/react";
import { store } from './store.js';
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <HeroUIProvider>
      <App />
    </HeroUIProvider>
    </Provider>
  </StrictMode>,
)
