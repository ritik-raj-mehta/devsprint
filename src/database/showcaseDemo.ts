import { SEED_PROJECTS } from '@/data/projects/projectsData';
import { db, withMutationTrackingSuppressed } from './db';
import { addDaysToDateStr } from '@/utils/date';

/** Add fictional examples once, only to an untouched showcase workspace. */
export async function ensureShowcaseDemo(): Promise<void> {
  await withMutationTrackingSuppressed(() => db.transaction('rw', db.tables, async () => {
    const settings = await db.settings.get('default');
    if (!settings || settings.showcaseDemoVersion) return;
    await db.settings.update('default', { showcaseDemoVersion: 1 });
    const tasks = await db.tasks.toArray();
    const userTables = [db.studySessions, db.dsaProblems, db.notes, db.jobApplications,
      db.revisions, db.mockInterviews, db.habitLogs, db.routineCompletions, db.interviewQuestions];
    const counts = await Promise.all(userTables.map(table => table.count()));
    if (counts.some(Boolean) || tasks.some(task => task.isCustom || task.status !== 'pending' || task.actualMinutes || task.notes)
      || (await db.syllabusTopics.toArray()).some(topic => topic.completed || topic.notes)
      || (await db.projects.toArray()).some(project => !SEED_PROJECTS.some(seed => seed.id === project.id && seed.notes === project.notes))
      || (await db.activeTimer.get('active'))?.status !== 'idle') return;

    const titles = ['Count digits', 'Reverse an integer', 'Check a palindrome number', 'Greatest common divisor', 'Check a prime number'];
    for (let day = 1; day <= 5; day++) {
      const date = addDaysToDateStr(settings.startDate, day - 1);
      const timestamp = `${date}T18:00:00.000Z`;
      const dayTasks = tasks.filter(task => task.dayNumber === day);
      let elapsed = 0;
      for (const task of dayTasks) {
        const minutes = task.estimatedMinutes;
        const startedAt = new Date(Date.parse(`${date}T12:00:00Z`) + elapsed * 60000).toISOString();
        elapsed += minutes;
        const endedAt = new Date(Date.parse(`${date}T12:00:00Z`) + elapsed * 60000).toISOString();
        await db.tasks.update(task.id, { status: 'completed', actualMinutes: minutes,
          completedAt: endedAt, updatedAt: timestamp, notes: 'Fictional showcase progress.',
          subtasks: task.subtasks.map(subtask => ({ ...subtask, completed: true })) });
        await db.studySessions.add({ id: `showcase-session-${task.id}`, date,
          category: task.category, durationMinutes: minutes, startedAt, endedAt,
          mode: 'manual', taskId: task.id, taskTitle: task.title,
          notes: 'Fictional showcase study session.', isManual: true, createdAt: timestamp });
        for (const id of task.linkedSyllabusIds) {
          await db.syllabusTopics.update(id, { completed: true, confidence: 4,
            completedAt: endedAt, updatedAt: timestamp });
        }
      }
      await db.dsaProblems.add({ id: `showcase-problem-${day}`, topicId: 'dsa-topic-basics',
        title: titles[day - 1], url: '', difficulty: 'Easy', status: 'Solved',
        dateAttempted: date, dateSolved: date, timeTakenMinutes: 20, attempts: 1,
        bruteForceNotes: '', optimalNotes: 'Fictional example entry for the showcase.',
        timeComplexity: '', spaceComplexity: '', cppNotes: '', confidence: 4,
        bookmarked: false, needsRevision: false, isSeeded: true, createdAt: timestamp, updatedAt: timestamp });
      const habit = await db.habits.get('habit-morning-routine');
      if (habit) await db.habitLogs.add({ id: `${habit.id}::${date}`, habitId: habit.id,
        date, count: 1, target: 1, completed: true,
        completedStepIds: habit.subSteps.map(step => step.id),
        notes: 'Fictional showcase habit completion.', updatedAt: timestamp });
    }
    await db.notes.add({ id: 'showcase-note-week-one', title: 'Example: first five days review',
      content: '# Fictional five-day review\n\nCompleted the first five roadmap days, practiced C++ basics, and reviewed JavaScript fundamentals.\n\nNext: continue Day 6 and revisit difficult topics.\n\nThis is dummy data for demonstrating the app.',
      category: 'General', tags: ['showcase', 'example'], pinned: true,
      createdAt: `${settings.startDate}T18:00:00.000Z`, updatedAt: `${settings.startDate}T18:00:00.000Z` });
  }));
}
