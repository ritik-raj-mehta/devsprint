import { DEFAULT_SETTINGS } from '@/constants';
import { SEED_SYLLABUS_TOPICS } from '@/data/development/syllabusData';
import { SEED_DSA_TOPICS } from '@/data/dsa/dsaTopics';
import { SEED_HABITS } from '@/data/habits/habitsSeed';
import { SEED_PROJECT_TASKS, SEED_PROJECTS } from '@/data/projects/projectsData';
import {
  SEED_MACHINE_CODING,
  SEED_READINESS_CHECKLIST,
  SEED_RESOURCES,
} from '@/data/resources/resourcesData';
import { generateRoadmapSeed } from '@/data/roadmap/roadmapGenerator';
import { db, withMutationTrackingSuppressed } from './db';

let seedPromise: Promise<void> | null = null;

/**
 * Idempotently seeds initial application data without overwriting existing user progress.
 */
export async function ensureDatabaseSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;

  seedPromise = withMutationTrackingSuppressed(async () => {
    await db.transaction(
      'rw',
      [
        db.settings,
        db.roadmapDays,
        db.tasks,
        db.dsaTopics,
        db.syllabusTopics,
        db.projects,
        db.projectTasks,
        db.resources,
        db.machineCoding,
        db.readinessChecklist,
        db.activeTimer,
        db.habits,
      ],
      async () => {
        let settings = await db.settings.get('default');
        const isFreshInstall = !settings;
        if (!settings) {
          settings = { ...DEFAULT_SETTINGS };
          await db.settings.put(settings);
        }

        if (isFreshInstall && (await db.habits.count()) === 0) {
          await db.habits.bulkPut(SEED_HABITS);
        }

        // Roadmap days (add only missing IDs)
        const { roadmapDays, tasks } = generateRoadmapSeed(settings.startDate);
        const existingDayIds = new Set(await db.roadmapDays.toCollection().primaryKeys());
        const missingDays = roadmapDays.filter((d) => !existingDayIds.has(d.id));
        if (missingDays.length > 0) {
          await db.roadmapDays.bulkAdd(missingDays);
        }

        // Predefined roadmap tasks (add only missing IDs; never overwrite user task state)
        const existingTaskIds = new Set(await db.tasks.toCollection().primaryKeys());
        const missingTasks = tasks.filter((t) => !existingTaskIds.has(t.id));
        if (missingTasks.length > 0) {
          await db.tasks.bulkAdd(missingTasks);
        }

        // DSA topics
        const existingTopicIds = new Set(await db.dsaTopics.toCollection().primaryKeys());
        const missingTopics = SEED_DSA_TOPICS.filter((t) => !existingTopicIds.has(t.id));
        if (missingTopics.length > 0) {
          await db.dsaTopics.bulkAdd(missingTopics);
        }

        // Syllabus topics (Web Dev + CS)
        const existingSyllabusIds = new Set(await db.syllabusTopics.toCollection().primaryKeys());
        const missingSyllabus = SEED_SYLLABUS_TOPICS.filter((s) => !existingSyllabusIds.has(s.id));
        if (missingSyllabus.length > 0) {
          await db.syllabusTopics.bulkAdd(missingSyllabus);
        }

        // Projects
        const existingProjectIds = new Set(await db.projects.toCollection().primaryKeys());
        const missingProjects = SEED_PROJECTS.filter((p) => !existingProjectIds.has(p.id));
        if (missingProjects.length > 0) {
          await db.projects.bulkAdd(missingProjects);
        }

        // Project tasks
        const existingProjectTaskIds = new Set(await db.projectTasks.toCollection().primaryKeys());
        const missingProjectTasks = SEED_PROJECT_TASKS.filter(
          (pt) => !existingProjectTaskIds.has(pt.id)
        );
        if (missingProjectTasks.length > 0) {
          await db.projectTasks.bulkAdd(missingProjectTasks);
        }

        // Resources
        const existingResourceIds = new Set(await db.resources.toCollection().primaryKeys());
        const missingResources = SEED_RESOURCES.filter((r) => !existingResourceIds.has(r.id));
        if (missingResources.length > 0) {
          await db.resources.bulkAdd(missingResources);
        }

        // Machine coding challenges
        const existingMcIds = new Set(await db.machineCoding.toCollection().primaryKeys());
        const missingMc = SEED_MACHINE_CODING.filter((m) => !existingMcIds.has(m.id));
        if (missingMc.length > 0) {
          await db.machineCoding.bulkAdd(missingMc);
        }

        // Readiness checklist
        const existingReadyIds = new Set(await db.readinessChecklist.toCollection().primaryKeys());
        const missingReady = SEED_READINESS_CHECKLIST.filter((r) => !existingReadyIds.has(r.id));
        if (missingReady.length > 0) {
          await db.readinessChecklist.bulkAdd(missingReady);
        }

        // Active timer singleton
        const activeTimer = await db.activeTimer.get('active');
        if (!activeTimer) {
          await db.activeTimer.put({
            id: 'active',
            mode: 'pomodoro',
            status: 'idle',
            startedAtMs: null,
            accumulatedMs: 0,
            targetMs: settings.timerPreferences.pomodoroMinutes * 60_000,
            category: 'DSA',
            taskId: null,
            notes: '',
            sessionToken: null,
          });
        }
      }
    );
  });

  try {
    await seedPromise;
  } finally {
    seedPromise = null;
  }
}
