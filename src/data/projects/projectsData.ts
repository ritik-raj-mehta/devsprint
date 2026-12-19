import type { ProjectRecord, ProjectTask } from '@/types';
const now = '2026-12-14T00:00:00.000Z';
export const SEED_PROJECTS: ProjectRecord[] = [
  { id: 'demo-reading-list', name: 'Reading List', tagline: 'Fictional starter project', description: 'A small sample app for saving book titles and marking them as read.', status: 'active', isOptional: false, enabled: true, startWeek: 1, endWeek: 1, techStack: ['HTML', 'CSS', 'JavaScript'], githubUrl: '', liveUrl: '', notes: '', deadline: '2026-12-20', createdAt: now, updatedAt: now },
  { id: 'demo-weather-cards', name: 'Weather Cards', tagline: 'Fictional UI practice project', description: 'Display mock weather cards for imaginary locations. No external API is needed.', status: 'planned', isOptional: false, enabled: true, startWeek: 1, endWeek: 1, techStack: ['React', 'CSS'], githubUrl: '', liveUrl: '', notes: '', deadline: '2026-12-20', createdAt: now, updatedAt: now },
];
export const SEED_PROJECT_TASKS: ProjectTask[] = SEED_PROJECTS.flatMap(project =>
  ['Sketch a simple layout', 'Build an example screen', 'Review keyboard and mobile access'].map((title, index) => ({
    id: `${project.id}-task-${index}`, projectId: project.id, title, description: 'Fictional project checklist item.',
    kind: 'task', stage: 'todo', priority: 'medium', weekNumber: 1, estimatedHours: 0.5, actualHours: 0,
    dependencies: [], completed: false, createdAt: now, updatedAt: now,
  })));
