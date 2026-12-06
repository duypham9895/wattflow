import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

window.addEventListener('vite:preloadError', () => {
  try {
    if (sessionStorage.getItem('wf_chunk_reloaded') === '1') return;
    sessionStorage.setItem('wf_chunk_reloaded', '1');
  } catch {
    // Ignore sessionStorage errors
  }
  window.location.reload();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
