import Dexie, { type Table } from 'dexie';
import { DB_NAME, DB_VERSION } from '@/constants';
import type {
  ActiveTimerState,
  DsaProblem,
  DsaTopic,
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

  constructor(name = DB_NAME) {
    super(name);
    this.version(DB_VERSION).stores({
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
    });
  }
}

export const db = new DevSprintDB();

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
