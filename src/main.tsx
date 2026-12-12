import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/index.css';

// Handle GitHub Pages 404.html SPA redirect query param (?p=/route)
(function handleSpaRedirect() {
  const params = new URLSearchParams(window.location.search);
  const redirected = params.get('p');
  if (redirected) {
    const base = import.meta.env.BASE_URL.replace(/\/$/, '');
    const normalized = redirected.startsWith('/') ? redirected : `/${redirected}`;
    window.history.replaceState(null, '', `${base}${normalized}`);
  }
})();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
