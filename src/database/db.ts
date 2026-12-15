import Dexie, { type Table } from 'dexie';
import {
  DB_NAME,
  DEFAULT_WEEKDAY_SCHEDULE,
  DEFAULT_WEEKEND_SCHEDULE,
} from '@/constants';
import { SEED_HABITS } from '@/data/habits/habitsSeed';
import type {
  ActiveTimerState,
  DsaProblem,
  DsaTopic,
  HabitLog,
  HabitRecord,
  InterviewQuestion,
  JobApplication,
  LearningResource,
  MachineCodingChallenge,
  MockInterview,
  NoteRecord,
  ProjectRecord,
  ProjectTask,
  ReadinessItem,
  RevisionEntry,
  RoadmapDay,
  RoutineCompletion,
  StudySession,
  StudyTask,
  SyllabusTopic,
  UserSettings,
} from '@/types';

export class DevSprintDB extends Dexie {
  settings!: Table<UserSettings, string>;
  roadmapDays!: Table<RoadmapDay, string>;
  tasks!: Table<StudyTask, string>;
  routineCompletions!: Table<RoutineCompletion, string>;
  dsaTopics!: Table<DsaTopic, string>;
  dsaProblems!: Table<DsaProblem, string>;
  syllabusTopics!: Table<SyllabusTopic, string>;
  revisions!: Table<RevisionEntry, string>;
  projects!: Table<ProjectRecord, string>;
  projectTasks!: Table<ProjectTask, string>;
  studySessions!: Table<StudySession, string>;
  activeTimer!: Table<ActiveTimerState, string>;
  notes!: Table<NoteRecord, string>;
  resources!: Table<LearningResource, string>;
  interviewQuestions!: Table<InterviewQuestion, string>;
  machineCoding!: Table<MachineCodingChallenge, string>;
  mockInterviews!: Table<MockInterview, string>;
  readinessChecklist!: Table<ReadinessItem, string>;
  jobApplications!: Table<JobApplication, string>;
  habits!: Table<HabitRecord, string>;
  habitLogs!: Table<HabitLog, string>;

  constructor(name = DB_NAME) {
    super(name);
    const schema = {
      settings: 'id',
      roadmapDays: 'id, dayNumber, weekNumber, monthNumber, date',
      tasks: 'id, dayNumber, scheduledDate, category, status, priority, isCustom',
      routineCompletions: 'id, date, slotId',
      dsaTopics: 'id, order',
      dsaProblems: 'id, topicId, difficulty, status, bookmarked, needsRevision, dateSolved',
      syllabusTopics: 'id, domain, subject, completed, needsRevision',
      revisions: 'id, entityType, entityId, dueDate, status',
      projects: 'id, status, enabled',
      projectTasks: 'id, projectId, stage, kind, completed, weekNumber',
      studySessions: 'id, date, category, taskId, mode',
      activeTimer: 'id',
      notes: 'id, category, pinned, updatedAt, *tags',
      resources: 'id, category, bookmarked',
      interviewQuestions: 'id, category, practiced',
      machineCoding: 'id, completed',
      mockInterviews: 'id, date, status',
      readinessChecklist: 'id, completed',
      jobApplications: 'id, status, applicationDate, interviewDate, followUpDate',
    };

    this.version(1).stores(schema);

    this.version(2)
      .stores(schema)
      .upgrade(async (tx) => {
        const settingsTable = tx.table<UserSettings, string>('settings');
        const current = await settingsTable.get('default');
        if (!current) return;

        // Migrate legacy 6:00 AM default schedule to the 7:30 AM wake-up schedule
        const isLegacyWake =
          current.weekdaySchedule?.[0]?.startTime === '06:00' ||
          current.weekendSchedule?.[0]?.startTime === '06:00';

        if (isLegacyWake) {
          await settingsTable.update('default', {
            weekdaySchedule: DEFAULT_WEEKDAY_SCHEDULE,
            weekendSchedule: DEFAULT_WEEKEND_SCHEDULE,
            gymSchedule: {
              ...current.gymSchedule,
              startTime: '07:45',
              endTime: '08:45',
            },
            updatedAt: new Date().toISOString(),
          });
        }
      });

    this.version(3)
      .stores(schema)
      .upgrade(async (tx) => {
        const settingsTable = tx.table<UserSettings, string>('settings');
        const current = await settingsTable.get('default');
        if (!current) return;

        // Upgrade legacy weekend schedules (6:00 AM or 7:30 AM) to 10:00 AM wake-up + Sat 6:30 PM gym
        const weekendWake = current.weekendSchedule?.[0]?.startTime;
        if (weekendWake === '06:00' || weekendWake === '07:30') {
          await settingsTable.update('default', {
            weekendSchedule: DEFAULT_WEEKEND_SCHEDULE,
            updatedAt: new Date().toISOString(),
          });
        }
      });

    this.version(4)
      .stores({
        ...schema,
        habits: 'id, category, archived, frequency, startDate',
        habitLogs: 'id, habitId, date, completed',
      })
      .upgrade(async (tx) => {
        const habitsTable = tx.table<HabitRecord, string>('habits');
        const count = await habitsTable.count();
        if (count === 0) {
          await habitsTable.bulkPut(SEED_HABITS);
        }
      });
  }
}

export const db = new DevSprintDB();

type MutationListener = () => void;
const mutationListeners = new Set<MutationListener>();
let mutationSuppressionDepth = 0;

export function onUserDataMutated(listener: MutationListener): () => void {
  mutationListeners.add(listener);
  return () => {
    mutationListeners.delete(listener);
  };
}

export async function withMutationTrackingSuppressed<T>(fn: () => Promise<T>): Promise<T> {
  mutationSuppressionDepth += 1;
  try {
    return await fn();
  } finally {
    mutationSuppressionDepth = Math.max(0, mutationSuppressionDepth - 1);
  }
}

function attachSyncMutationHooks(database: DevSprintDB): void {
  const trackedTables = [
    database.settings,
    database.roadmapDays,
    database.tasks,
    database.routineCompletions,
    database.dsaTopics,
    database.dsaProblems,
    database.syllabusTopics,
    database.revisions,
    database.projects,
    database.projectTasks,
    database.studySessions,
    database.activeTimer,
    database.notes,
    database.resources,
    database.interviewQuestions,
    database.machineCoding,
    database.mockInterviews,
    database.readinessChecklist,
    database.jobApplications,
    database.habits,
    database.habitLogs,
  ];

  const notifyAfterTx = (trans: { on: (event: string, fn: () => void) => void }) => {
    if (mutationSuppressionDepth > 0) return;
    trans.on('complete', () => {
      if (mutationSuppressionDepth > 0) return;
      for (const listener of mutationListeners) {
        listener();
      }
    });
  };

  for (const table of trackedTables) {
    table.hook('creating', function () {
      const tx = Dexie.currentTransaction;
      if (tx) notifyAfterTx(tx);
    });
    table.hook('updating', function () {
      const tx = Dexie.currentTransaction;
      if (tx) notifyAfterTx(tx);
    });
    table.hook('deleting', function () {
      const tx = Dexie.currentTransaction;
      if (tx) notifyAfterTx(tx);
    });
  }
}

attachSyncMutationHooks(db);

export async function requestPersistentStorage(): Promise<{
  supported: boolean;
  persisted: boolean;
}> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) {
    return { supported: false, persisted: false };
  }
  try {
    const already = await navigator.storage.persisted();
    if (already) return { supported: true, persisted: true };
    const granted = await navigator.storage.persist();
    return { supported: true, persisted: granted };
  } catch {
    return { supported: true, persisted: false };
  }
}

export async function getStorageEstimate(): Promise<{
  supported: boolean;
  usageBytes: number;
  quotaBytes: number;
}> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
    return { supported: false, usageBytes: 0, quotaBytes: 0 };
  }
  try {
    const est = await navigator.storage.estimate();
    return {
      supported: true,
      usageBytes: est.usage ?? 0,
      quotaBytes: est.quota ?? 0,
    };
  } catch {
    return { supported: false, usageBytes: 0, quotaBytes: 0 };
  }
}
