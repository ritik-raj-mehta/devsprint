import { db } from '@/database/db';
import type {
  ActiveTimerState,
  DsaProblem,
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
  RoutineCompletion,
  StudySession,
  StudyTask,
  SyllabusTopic,
  TaskStatus,
} from '@/types';
import { createId } from '@/utils/cn';

type TaskCompletedListener = (taskId: string, completedAtIso: string) => void | Promise<void>;
const taskCompletedListeners = new Set<TaskCompletedListener>();

export function onTaskCompleted(listener: TaskCompletedListener): () => void {
  taskCompletedListeners.add(listener);
  return () => {
    taskCompletedListeners.delete(listener);
  };
}

export const taskRepository = {
  getAll: () => db.tasks.toArray(),
  getByDate: (date: string) => db.tasks.where('scheduledDate').equals(date).toArray(),
  getByDayNumber: (dayNumber: number) => db.tasks.where('dayNumber').equals(dayNumber).toArray(),

  async createCustomTask(
    input: Omit<StudyTask, 'id' | 'isCustom' | 'createdAt' | 'updatedAt' | 'completedAt'>
  ): Promise<StudyTask> {
    const now = new Date().toISOString();
    const task: StudyTask = {
      ...input,
      id: createId('task'),
      isCustom: true,
      completedAt: input.status === 'completed' ? now : null,
      createdAt: now,
      updatedAt: now,
    };
    await db.transaction('rw', [db.tasks], async () => {
      if (task.status === 'in_progress') {
        await db.tasks
          .where('status')
          .equals('in_progress')
          .modify((other) => {
            other.status = 'pending';
            other.updatedAt = now;
          });
      }
      await db.tasks.put(task);
    });
    return task;
  },

  async updateTask(id: string, patch: Partial<StudyTask>): Promise<void> {
    const now = new Date().toISOString();
    const existing = await db.tasks.get(id);
    if (!existing) return;
    const nextStatus = patch.status ?? existing.status;
    const completedAt =
      nextStatus === 'completed'
        ? existing.completedAt ?? now
        : patch.status
          ? null
          : existing.completedAt;

    await db.transaction('rw', [db.tasks, db.syllabusTopics], async () => {
      // Only one study task can be in_progress at a time; demote any other in_progress task to pending
      if (nextStatus === 'in_progress') {
        await db.tasks
          .where('status')
          .equals('in_progress')
          .modify((other) => {
            if (other.id !== id) {
              other.status = 'pending';
              other.updatedAt = now;
            }
          });
      }

      await db.tasks.update(id, {
        ...patch,
        completedAt,
        updatedAt: now,
      });

      // Sync linked syllabus topics when a roadmap task is completed/reopened
      if (patch.status && existing.linkedSyllabusIds.length > 0) {
        if (patch.status === 'completed') {
          await db.syllabusTopics
            .where('id')
            .anyOf(existing.linkedSyllabusIds)
            .modify((topic) => {
              if (!topic.completed) {
                topic.completed = true;
                topic.completedAt = now;
                topic.updatedAt = now;
              }
            });
        }
      }
    });

    if (nextStatus === 'completed' && existing.status !== 'completed' && completedAt) {
      await Promise.all(Array.from(taskCompletedListeners, (listener) => listener(id, completedAt)));
    }
  },

  async setTaskStatus(id: string, status: TaskStatus): Promise<void> {
    await this.updateTask(id, { status });
  },

  async deleteTask(id: string): Promise<void> {
    const existing = await db.tasks.get(id);
    if (!existing || !existing.isCustom) return;
    await db.tasks.delete(id);
  },

  async resetDayProgress(date: string): Promise<void> {
    const now = new Date().toISOString();
    await db.transaction('rw', [db.tasks, db.routineCompletions], async () => {
      await db.tasks
        .where('scheduledDate')
        .equals(date)
        .modify((task) => {
          task.status = 'pending';
          task.actualMinutes = 0;
          task.completedAt = null;
          task.subtasks = task.subtasks.map((s) => ({ ...s, completed: false }));
          task.updatedAt = now;
        });
      await db.routineCompletions.where('date').equals(date).delete();
    });
  },
};

export const routineRepository = {
  getByDate: (date: string) => db.routineCompletions.where('date').equals(date).toArray(),
  async toggleSlot(date: string, slotId: string, completed: boolean): Promise<void> {
    const id = `${date}::${slotId}`;
    const record: RoutineCompletion = {
      id,
      date,
      slotId,
      completed,
      updatedAt: new Date().toISOString(),
    };
    await db.routineCompletions.put(record);
  },
};

export const dsaRepository = {
  getTopics: () => db.dsaTopics.orderBy('order').toArray(),
  getProblems: () => db.dsaProblems.toArray(),
  async saveProblem(problem: DsaProblem): Promise<void> {
    await db.dsaProblems.put({ ...problem, updatedAt: new Date().toISOString() });
  },
  async deleteProblem(id: string): Promise<void> {
    await db.dsaProblems.delete(id);
  },
};

export const syllabusRepository = {
  getAll: () => db.syllabusTopics.toArray(),
  async updateTopic(id: string, patch: Partial<SyllabusTopic>): Promise<void> {
    const existing = await db.syllabusTopics.get(id);
    if (!existing) return;
    const now = new Date().toISOString();
    const nextCompleted = patch.completed ?? existing.completed;
    await db.syllabusTopics.update(id, {
      ...patch,
      completedAt: nextCompleted ? existing.completedAt ?? now : null,
      updatedAt: now,
    });
  },
};

export const revisionRepository = {
  getAll: () => db.revisions.toArray(),
  async save(entry: RevisionEntry): Promise<void> {
    await db.revisions.put({ ...entry, updatedAt: new Date().toISOString() });
  },
  async remove(id: string): Promise<void> {
    await db.revisions.delete(id);
  },
};

export const projectRepository = {
  getProjects: () => db.projects.toArray(),
  getTasks: () => db.projectTasks.toArray(),
  async saveProject(project: ProjectRecord): Promise<void> {
    await db.projects.put({ ...project, updatedAt: new Date().toISOString() });
  },
  async saveTask(task: ProjectTask): Promise<void> {
    await db.projectTasks.put({ ...task, updatedAt: new Date().toISOString() });
  },
  async deleteTask(id: string): Promise<void> {
    await db.projectTasks.delete(id);
  },
};

export const timerRepository = {
  getSessions: () => db.studySessions.toArray(),
  getActiveTimer: () => db.activeTimer.get('active'),
  async saveActiveTimer(state: ActiveTimerState): Promise<void> {
    await db.activeTimer.put(state);
  },
  async recordSession(session: StudySession): Promise<void> {
    await db.studySessions.put(session);
  },
  async deleteSession(id: string): Promise<void> {
    await db.transaction('rw', [db.studySessions, db.tasks], async () => {
      const existing = await db.studySessions.get(id);
      if (!existing) return;
      await db.studySessions.delete(id);
      if (existing.taskId && !existing.isManual && existing.durationMinutes > 0) {
        const task = await db.tasks.get(existing.taskId);
        if (task) {
          await db.tasks.update(task.id, {
            actualMinutes: Math.max(0, (task.actualMinutes || 0) - existing.durationMinutes),
            updatedAt: new Date().toISOString(),
          });
        }
      }
    });
  },
};

export const notesRepository = {
  getAll: () => db.notes.toArray(),
  async save(note: NoteRecord): Promise<void> {
    await db.notes.put({ ...note, updatedAt: new Date().toISOString() });
  },
  async delete(id: string): Promise<void> {
    await db.notes.delete(id);
  },
};

export const resourceRepository = {
  getAll: () => db.resources.toArray(),
  async save(resource: LearningResource): Promise<void> {
    await db.resources.put({ ...resource, updatedAt: new Date().toISOString() });
  },
  async delete(id: string): Promise<void> {
    await db.resources.delete(id);
  },
};

export const interviewRepository = {
  getQuestions: () => db.interviewQuestions.toArray(),
  saveQuestion: (q: InterviewQuestion) =>
    db.interviewQuestions.put({ ...q, updatedAt: new Date().toISOString() }),
  deleteQuestion: (id: string) => db.interviewQuestions.delete(id),

  getMachineCoding: () => db.machineCoding.toArray(),
  saveMachineCoding: (m: MachineCodingChallenge) =>
    db.machineCoding.put({ ...m, updatedAt: new Date().toISOString() }),

  getMockInterviews: () => db.mockInterviews.toArray(),
  saveMockInterview: (m: MockInterview) =>
    db.mockInterviews.put({ ...m, updatedAt: new Date().toISOString() }),
  deleteMockInterview: (id: string) => db.mockInterviews.delete(id),

  getReadiness: () => db.readinessChecklist.toArray(),
  saveReadiness: (r: ReadinessItem) =>
    db.readinessChecklist.put({ ...r, updatedAt: new Date().toISOString() }),
};

export const jobRepository = {
  getAll: () => db.jobApplications.toArray(),
  save: (job: JobApplication) =>
    db.jobApplications.put({ ...job, updatedAt: new Date().toISOString() }),
  delete: (id: string) => db.jobApplications.delete(id),
};

export const habitRepository = {
  getHabits: () => db.habits.toArray(),
  getLogs: () => db.habitLogs.toArray(),
  saveHabit: (habit: HabitRecord) =>
    db.habits.put({ ...habit, updatedAt: new Date().toISOString() }),
  async deleteHabit(id: string): Promise<void> {
    await db.transaction('rw', [db.habits, db.habitLogs], async () => {
      await db.habits.delete(id);
      await db.habitLogs.where('habitId').equals(id).delete();
    });
  },
  async upsertLog(params: {
    habit: HabitRecord;
    date: string;
    count: number;
    completedStepIds?: string[];
    notes?: string;
  }): Promise<HabitLog> {
    const id = `${params.habit.id}::${params.date}`;
    const existing = await db.habitLogs.get(id);
    const clampedCount = Math.max(0, params.count);
    const log: HabitLog = {
      id,
      habitId: params.habit.id,
      date: params.date,
      count: clampedCount,
      target: params.habit.targetPerDay,
      completed: clampedCount >= params.habit.targetPerDay,
      completedStepIds: params.completedStepIds ?? existing?.completedStepIds ?? [],
      notes: params.notes ?? existing?.notes ?? '',
      updatedAt: new Date().toISOString(),
    };
    await db.habitLogs.put(log);
    return log;
  },
};
