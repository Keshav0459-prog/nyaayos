import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';

const nativeFetch = window.fetch.bind(window);
window.fetch = (input, init = {}) => {
  const url = typeof input === 'string' ? input : input.url;
  const method = (init.method || (typeof input === 'string' ? 'GET' : input.method) || 'GET').toUpperCase();
  if (url.startsWith('/api/') && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const headers = new Headers(init.headers || (typeof input === 'string' ? undefined : input.headers));
    headers.set('X-Requested-With', 'XMLHttpRequest');
    init = { ...init, headers, credentials: 'same-origin' };
  }
  return nativeFetch(input, init);
};

const entry = import.meta.env.DEV ? import('./dev-entry.jsx') : import('./production-entry.jsx');
entry.then(({ default: Root }) => {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode><Root /></React.StrictMode>
  );
});
