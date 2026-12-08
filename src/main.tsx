import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Rejestracja Service Workera PWA w środowisku HTTP / HTTPS
if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Ignoruj w trybie lokalnym
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
