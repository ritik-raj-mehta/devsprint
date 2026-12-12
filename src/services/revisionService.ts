import { db } from '@/database/db';
import type { RevisionEntityType, RevisionEntry } from '@/types';
import { createId } from '@/utils/cn';
import { addDaysToDateStr, getTodayInTimezone } from '@/utils/date';

export const revisionService = {
  /**
   * Creates a spaced-repetition entry if a pending/active entry doesn't already exist
   * for the same (entityType, entityId). Prevents duplicates cleanly.
   */
  async scheduleForEntity(params: {
    entityType: RevisionEntityType;
    entityId: string;
    title: string;
    category: string;
    notes?: string;
    confidence?: number;
  }): Promise<{ created: boolean; entry: RevisionEntry }> {
    const existing = await db.revisions
      .where('entityId')
      .equals(params.entityId)
      .filter((r) => r.entityType === params.entityType && r.status === 'pending')
      .first();

    if (existing) {
      return { created: false, entry: existing };
    }

    const settings = await db.settings.get('default');
    const intervals = settings?.revisionIntervals?.length ? settings.revisionIntervals : [1, 3, 7, 15];
    const today = getTodayInTimezone(settings?.timezone ?? 'Asia/Kolkata');
    const firstInterval = intervals[0];
    const now = new Date().toISOString();

    const entry: RevisionEntry = {
      id: createId('rev'),
      entityType: params.entityType,
      entityId: params.entityId,
      title: params.title,
      category: params.category,
      stepIndex: 0,
      intervalDays: firstInterval,
      dueDate: addDaysToDateStr(today, firstInterval),
      status: 'pending',
      confidence: params.confidence ?? 3,
      notes: params.notes ?? '',
      history: [],
      createdAt: now,
      updatedAt: now,
    };

    await db.revisions.put(entry);
    return { created: true, entry };
  },

  /**
   * Marks a revision as revised and schedules the next interval (or marks completed after final step).
   * Never increments unique DSA problems solved.
   */
  async markAsRevised(
    id: string,
    confidence: number,
    notes: string
  ): Promise<RevisionEntry | undefined> {
    const entry = await db.revisions.get(id);
    if (!entry) return undefined;

    const settings = await db.settings.get('default');
    const intervals = settings?.revisionIntervals?.length ? settings.revisionIntervals : [1, 3, 7, 15];
    const today = getTodayInTimezone(settings?.timezone ?? 'Asia/Kolkata');
    const now = new Date().toISOString();

    const nextStep = entry.stepIndex + 1;
    const isFinished = nextStep >= intervals.length;
    const nextInterval = isFinished ? entry.intervalDays : intervals[nextStep];

    const updated: RevisionEntry = {
      ...entry,
      stepIndex: nextStep,
      intervalDays: nextInterval,
      dueDate: isFinished ? today : addDaysToDateStr(today, nextInterval),
      status: isFinished ? 'completed' : 'pending',
      confidence,
      notes,
      history: [
        ...entry.history,
        {
          revisedAt: today,
          intervalDays: entry.intervalDays,
          confidence,
          notes,
        },
      ],
      updatedAt: now,
    };

    await db.revisions.put(updated);
    return updated;
  },

  async reschedule(id: string, newDate: string): Promise<void> {
    await db.revisions.update(id, {
      dueDate: newDate,
      status: 'pending',
      updatedAt: new Date().toISOString(),
    });
  },

  async resetCycle(id: string): Promise<void> {
    const settings = await db.settings.get('default');
    const intervals = settings?.revisionIntervals?.length ? settings.revisionIntervals : [1, 3, 7, 15];
    const today = getTodayInTimezone(settings?.timezone ?? 'Asia/Kolkata');
    await db.revisions.update(id, {
      stepIndex: 0,
      intervalDays: intervals[0],
      dueDate: addDaysToDateStr(today, intervals[0]),
      status: 'pending',
      updatedAt: new Date().toISOString(),
    });
  },
};
