import type { RoadmapDay, StudyTask } from '@/types';
import { addDaysToDateStr, getDayOfWeekName } from '@/utils/date';
const EXAMPLE_LESSONS = ['Explore a new topic', 'Read a short tutorial', 'Try a small exercise', 'Review yesterday’s notes', 'Practice a new technique', 'Build a reading list screen', 'Review the example week'];
export const ALL_DAY_BLUEPRINTS = EXAMPLE_LESSONS.map((title, index) => ({
  dayNumber: index + 1, focusSummary: title, practicalProject: 'Reading List (fictional example)',
  milestoneNote: index === 6 ? 'Example week review' : undefined,
  tasks: [
    { slot: 'dsa', title: `Example practice ${index + 1}: ${['count items', 'compare values', 'find a match', 'sort a short list', 'group similar items', 'search a list', 'review exercises'][index]}`,
      category: 'DSA' as const, linkedDsaTopicId: 'dsa-topic-basics' },
    { slot: 'dev', title: `Example lesson ${index + 1}: ${title}`, category: 'Development' as const, linkedDsaTopicId: undefined },
  ].map(task => ({ ...task, description: 'Fictional task for exploring the app. Replace it with your own learning goal.',
    subtopics: ['Try the example', 'Write a short reflection'], priority: 'medium' as const,
    estimatedMinutes: 30, linkedSyllabusIds: [] as string[], resourceUrls: [], linkedProjectId: 'demo-reading-list' })),
}));

export function generateRoadmapSeed(startDate: string): {
  roadmapDays: RoadmapDay[];
  tasks: StudyTask[];
} {
  const now = new Date().toISOString();
  const roadmapDays: RoadmapDay[] = [];
  const tasks: StudyTask[] = [];

  for (const bp of ALL_DAY_BLUEPRINTS) {
    const dayNumber = bp.dayNumber;
    const weekNumber = Math.ceil(dayNumber / 7);
    const monthNumber = Math.min(4, Math.ceil(weekNumber / 4));
    const date = addDaysToDateStr(startDate, dayNumber - 1);
    const dayOfWeek = getDayOfWeekName(date);
    const dayId = `day-${String(dayNumber).padStart(3, '0')}`;

    roadmapDays.push({
      id: dayId,
      dayNumber,
      weekNumber,
      monthNumber,
      date,
      dayOfWeek,
      title: `Day ${dayNumber} â€” Week ${weekNumber}`,
      focusSummary: bp.focusSummary,
      practicalProject: bp.practicalProject,
      milestoneNote: bp.milestoneNote,
    });

    for (const t of bp.tasks) {
      tasks.push({
        id: `rm-${dayId}-${t.slot}`,
        dayNumber,
        scheduledDate: date,
        originalDate: date,
        title: t.title,
        description: t.description,
        subtopics: t.subtopics,
        category: t.category,
        priority: t.priority,
        status: 'pending',
        estimatedMinutes: t.estimatedMinutes,
        actualMinutes: 0,
        notes: '',
        resourceUrls: t.resourceUrls,
        subtasks: t.subtopics.map((sub, idx) => ({
          id: `sub-${dayId}-${t.slot}-${idx + 1}`,
          title: sub,
          completed: false,
        })),
        linkedSyllabusIds: t.linkedSyllabusIds,
        linkedDsaTopicId: t.linkedDsaTopicId,
        linkedProjectId: t.linkedProjectId,
        isCustom: false,
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  return { roadmapDays, tasks };
}
