import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@kairo/react/tokens.css';
import '@kairo/react/styles.css';
import './styles/landing.css';
import { App } from './App.js';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
