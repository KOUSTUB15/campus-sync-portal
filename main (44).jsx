import React from 'react';
import ReactDOM from 'react-dom/client';
import '@campus/shared-core/styles/theme.css';
import { initPwaSupport } from '@campus/shared-core';
import App from './App.jsx';

initPwaSupport(import.meta.env.BASE_URL || './');

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
