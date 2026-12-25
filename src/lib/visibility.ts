import { getCollection } from 'astro:content';

/**
 * Single gate for what the site is allowed to show.
 *
 * Placeholders exist so the layout can be judged with a realistic number of
 * entries. They are development-only by construction: `import.meta.env.DEV` is
 * false in every `astro build`, so a production build cannot emit them even if
 * someone forgets they are there.
 */
export const SHOW_PLACEHOLDERS = import.meta.env.DEV;

export async function visibleProjects() {
  return getCollection(
    'projects',
    (p) => !p.data.draft && (SHOW_PLACEHOLDERS || !p.data.placeholder)
  );
}

/**
 * One project, for pages that link to it by name (About, the résumé).
 *
 * Throws unless the project has a public page. Those links are written by
 * hand, so a renamed or withdrawn project has to fail the build here instead
 * of leaving a dead link on a page people check. Placeholders are refused in
 * development too, where visibleProjects() lets them through.
 */
export async function publicProject(slug: string) {
  const project = (await visibleProjects()).find((p) => p.id === slug);
  if (!project || project.data.placeholder || project.data.status === 'planned') {
    throw new Error(
      `Project "${slug}" has no public page: it is missing from content/projects, or it is a draft, ` +
        `a placeholder or planned. Fix the project file, or remove the page's link to it.`
    );
  }
  return project;
}

export async function visibleLog() {
  return getCollection('log', (e) => !e.data.draft);
}
