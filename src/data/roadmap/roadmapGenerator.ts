import type { RoadmapDay, StudyTask } from '@/types';
import { addDaysToDateStr, getDayOfWeekName } from '@/utils/date';
import { WEEKS_1_TO_8, type SeedDayBlueprint } from './weeks1to8';
import { WEEKS_9_TO_16 } from './weeks9to16';

export const ALL_DAY_BLUEPRINTS: SeedDayBlueprint[] = [...WEEKS_1_TO_8, ...WEEKS_9_TO_16];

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
      title: `Day ${dayNumber} — Week ${weekNumber}`,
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
