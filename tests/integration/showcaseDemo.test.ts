import { beforeEach, expect, it } from 'vitest';
import { db } from '@/database/db';
import { ensureDatabaseSeeded } from '@/database/seed';
import { ensureShowcaseDemo } from '@/database/showcaseDemo';

beforeEach(async () => {
  await db.delete();
  await db.open();
  await ensureDatabaseSeeded();
});

it('adds exactly five days of fictional progress once and preserves later edits', async () => {
  await ensureShowcaseDemo();
  expect(await db.roadmapDays.count()).toBe(112);
  const sessions = await db.studySessions.toArray();
  expect(new Set(sessions.map(session => session.date)).size).toBe(5);
  expect(sessions.reduce((total, session) => total + session.durationMinutes, 0)).toBe(900);
  expect(await db.dsaProblems.count()).toBe(5);
  expect(await db.habitLogs.count()).toBe(5);
  expect(await db.notes.count()).toBe(1);
  expect((await db.tasks.toArray()).filter(task => task.status === 'completed')).toHaveLength(10);
  await db.tasks.update('rm-day-001-dsa', { status: 'pending', notes: 'Visitor edit' });
  await ensureShowcaseDemo();
  expect((await db.tasks.get('rm-day-001-dsa'))?.notes).toBe('Visitor edit');
  expect(await db.studySessions.count()).toBe(sessions.length);
});

it('leaves an existing visitor workspace untouched', async () => {
  await db.tasks.update('rm-day-001-dsa', { notes: 'My own study notes' });
  await ensureShowcaseDemo();
  expect(await db.studySessions.count()).toBe(0);
  expect(await db.dsaProblems.count()).toBe(0);
  expect((await db.tasks.get('rm-day-001-dsa'))?.notes).toBe('My own study notes');
});
