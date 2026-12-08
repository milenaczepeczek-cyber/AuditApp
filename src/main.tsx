import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Rejestracja Service Workera PWA z wymuszeniem sprawdzania aktualizacji na GitHub Pages
if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((registration) => {
        registration.update().catch(() => {});
      })
      .catch(() => {
        // Ignoruj w trybie lokalnym
      });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
