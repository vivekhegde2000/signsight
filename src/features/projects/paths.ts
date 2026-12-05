/** Route paths for projects, in one place so links and the router cannot drift apart. */
export const PROJECT_ROUTE = 'projects/:projectId';

export function projectPath(projectId: string): string {
  return `/projects/${encodeURIComponent(projectId)}`;
}
