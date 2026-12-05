import './styles/index.css';
import './i18n';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';

import { createAppRouter } from './app/routes';
import { applyInitialTheme } from './app/theme';

// Set the theme before the first render so the page never flashes the wrong colours.
applyInitialTheme();

const container = document.getElementById('root');
if (!container) throw new Error('SignSight: #root element is missing from index.html');

const router = createAppRouter();

createRoot(container).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
