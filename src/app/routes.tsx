import { createBrowserRouter, type RouteObject } from 'react-router';

import { PROJECT_ROUTE } from '@/features/projects/paths';

import { AppErrorScreen } from './AppErrorScreen';
import { AppLayout } from './AppLayout';
import { HomePage } from './HomePage';
import { NotFoundPage } from './NotFoundPage';
import { PageLoading } from './PageLoading';

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
    // Last resort: the layout itself failed.
    errorElement: <AppErrorScreen standalone />,
    hydrateFallbackElement: <PageLoading />,
    children: [
      {
        // A failing screen is replaced by the error message, inside the layout.
        errorElement: <AppErrorScreen />,
        children: [
          { index: true, element: <HomePage /> },
          {
            path: PROJECT_ROUTE,
            // The workspace will grow into the heaviest part of the app
            // (designer, compositor); keep it out of the first load.
            lazy: async () => {
              const { ProjectPage } = await import('@/features/workspace/ProjectPage');
              return { Component: ProjectPage };
            },
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}
