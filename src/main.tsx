import './styles/index.css';
import './i18n';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app/App';
import { applyInitialTheme } from './app/theme';

// Set the theme before the first render so the page never flashes the wrong colours.
applyInitialTheme();

const container = document.getElementById('root');
if (!container) throw new Error('SignSight: #root element is missing from index.html');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
