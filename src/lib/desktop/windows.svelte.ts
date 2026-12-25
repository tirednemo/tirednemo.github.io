import type { Project } from '#lib/apps/projects/projects-data.ts';

export const windows = $state({
	maximized: 0,
	project: null as Project | null
});
