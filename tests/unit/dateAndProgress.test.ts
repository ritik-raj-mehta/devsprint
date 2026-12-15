import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  DEFAULT_WEEKDAY_SCHEDULE,
  DEFAULT_WEEKEND_SCHEDULE,
} from '@/constants';
import { SEED_DSA_TOPICS } from '@/data/dsa/dsaTopics';
import { SEED_SYLLABUS_TOPICS } from '@/data/development/syllabusData';
import { generateRoadmapSeed } from '@/data/roadmap/roadmapGenerator';
import {
  addDaysToDateStr,
  diffCalendarDays,
  formatDateDisplay,
  formatTimeDisplay,
  getBacklogCutoffDate,
  isWeekendDate,
  resolveAttributionDateForTask,
} from '@/utils/date';
import {
  calculateStudyStreaks,
  calculateTotalPlannedHours,
  getPreparationTimelineState,
  isTaskBacklogOverdue,
} from '@/utils/progress';

describe('Date utilities & Preparation timeline', () => {
  it('computes exact calendar deltas across months and years', () => {
    expect(addDaysToDateStr('2026-12-14', 111)).toBe('2027-04-04');
    expect(diffCalendarDays('2026-12-14', '2027-04-04')).toBe(111);
    expect(isWeekendDate('2026-12-14')).toBe(false); // Monday
    expect(isWeekendDate('2026-12-19')).toBe(true); // Saturday
    expect(isWeekendDate('2026-12-20')).toBe(true); // Sunday
  });

  it('formats dates and 12h/24h times properly', () => {
    expect(formatDateDisplay('2026-12-14', 'DD-MM-YYYY')).toBe('14-12-2026');
    expect(formatDateDisplay('2026-12-14', 'MM-DD-YYYY')).toBe('12-14-2026');
    expect(formatTimeDisplay('06:15', '12h')).toBe('6:15 AM');
    expect(formatTimeDisplay('21:00', '12h')).toBe('9:00 PM');
    expect(formatTimeDisplay('21:00', '24h')).toBe('21:00');
  });

  it('handles pre-start, active, and post-end sprint states without negative day numbers', () => {
    const pre = getPreparationTimelineState('2026-12-12', DEFAULT_SETTINGS);
    expect(pre.phase).toBe('upcoming');
    expect(pre.currentDay).toBe(0);
    expect(pre.daysUntilStart).toBe(2);

    const day1 = getPreparationTimelineState('2026-12-14', DEFAULT_SETTINGS);
    expect(day1.phase).toBe('active');
    expect(day1.currentDay).toBe(1);
    expect(day1.currentWeek).toBe(1);
    expect(day1.currentMonth).toBe(1);

    const day112 = getPreparationTimelineState('2027-04-04', DEFAULT_SETTINGS);
    expect(day112.phase).toBe('active');
    expect(day112.currentDay).toBe(112);
    expect(day112.currentWeek).toBe(16);
    expect(day112.currentMonth).toBe(4);

    const post = getPreparationTimelineState('2027-04-10', DEFAULT_SETTINGS);
    expect(post.phase).toBe('completed');
    expect(post.daysPastEnd).toBe(6);
  });

  it('calculates exactly 400 planned study hours over 16 weeks (112 days)', () => {
    expect(calculateTotalPlannedHours(DEFAULT_SETTINGS)).toBe(400);
  });

  it('configures 7:30 AM weekday and 10:00 AM weekend schedules with Sat evening gym while keeping 180m/300m study', () => {
    expect(DEFAULT_WEEKDAY_SCHEDULE[0].startTime).toBe('07:30');
    expect(DEFAULT_WEEKEND_SCHEDULE[0].startTime).toBe('10:00');
    const satGym = DEFAULT_WEEKEND_SCHEDULE.find((s) => s.id === 'we-gym');
    expect(satGym?.startTime).toBe('18:30');
    expect(satGym?.endTime).toBe('19:30');

    const weekdayStudyMins = DEFAULT_WEEKDAY_SCHEDULE.filter((s) => s.type === 'study').reduce(
      (sum, s) => sum + s.durationMinutes,
      0
    );
    const weekendStudyMins = DEFAULT_WEEKEND_SCHEDULE.filter((s) => s.type === 'study').reduce(
      (sum, s) => sum + s.durationMinutes,
      0
    );

    expect(weekdayStudyMins).toBe(180);
    expect(weekendStudyMins).toBe(300);
  });

  it('calculates study streaks accurately', () => {
    const streaks = calculateStudyStreaks(
      [
        {
          id: 's1',
          date: '2026-12-14',
          category: 'DSA',
          durationMinutes: 60,
          startedAt: '',
          endedAt: '',
          mode: 'pomodoro',
          taskId: null,
          taskTitle: null,
          notes: '',
          isManual: false,
          createdAt: '',
        },
        {
          id: 's2',
          date: '2026-12-15',
          category: 'Development',
          durationMinutes: 60,
          startedAt: '',
          endedAt: '',
          mode: 'pomodoro',
          taskId: null,
          taskTitle: null,
          notes: '',
          isManual: false,
          createdAt: '',
        },
        {
          id: 's3',
          date: '2026-12-16',
          category: 'DSA',
          durationMinutes: 60,
          startedAt: '',
          endedAt: '',
          mode: 'pomodoro',
          taskId: null,
          taskTitle: null,
          notes: '',
          isManual: false,
          createdAt: '',
        },
      ],
      [],
      '2026-12-16'
    );
    expect(streaks.currentStreak).toBe(3);
    expect(streaks.longestStreak).toBe(3);
  });

  it('uses a 6:00 AM backlog cutoff and attributes 12:00 AM–5:59 AM work by task scheduledDate', () => {
    // At 05:59 AM Tuesday (IST), Monday (2026-12-14) is NOT in backlog yet; Sunday (2026-12-13) IS
    const before6am = '2026-12-15T05:59:00+05:30';
    const cutoffBefore6 = getBacklogCutoffDate('Asia/Kolkata', before6am);
    expect(cutoffBefore6).toBe('2026-12-14');

    const mondayTask = {
      id: 't-mon',
      dayNumber: 1,
      scheduledDate: '2026-12-14',
      originalDate: '2026-12-14',
      title: 'Monday Task',
      description: '',
      subtopics: [],
      category: 'DSA' as const,
      priority: 'high' as const,
      status: 'pending' as const,
      estimatedMinutes: 60,
      actualMinutes: 0,
      notes: '',
      resourceUrls: [],
      subtasks: [],
      linkedSyllabusIds: [],
      isCustom: false,
      createdAt: '2026-12-14T00:00:00.000Z',
      updatedAt: '2026-12-14T00:00:00.000Z',
      completedAt: null,
    };
    const sundayTask = { ...mondayTask, id: 't-sun', scheduledDate: '2026-12-13' };
    expect(isTaskBacklogOverdue(mondayTask, cutoffBefore6)).toBe(false);
    expect(isTaskBacklogOverdue(sundayTask, cutoffBefore6)).toBe(true);

    // At 06:00 AM Tuesday (IST), Monday moves into backlog
    const at6am = '2026-12-15T06:00:00+05:30';
    const cutoffAt6 = getBacklogCutoffDate('Asia/Kolkata', at6am);
    expect(cutoffAt6).toBe('2026-12-15');
    expect(isTaskBacklogOverdue(mondayTask, cutoffAt6)).toBe(true);

    // Study/completion at 01:30 AM Tuesday (IST):
    // - Monday's task credits Monday (2026-12-14)
    // - Tuesday's task credits Tuesday (2026-12-15)
    const lateMondayIso = '2026-12-14T20:00:00.000Z'; // 01:30 AM IST on Tue 2026-12-15
    expect(resolveAttributionDateForTask('2026-12-14', 'Asia/Kolkata', lateMondayIso)).toBe('2026-12-14');
    expect(resolveAttributionDateForTask('2026-12-15', 'Asia/Kolkata', lateMondayIso)).toBe('2026-12-15');

    // Study/completion at 10:00 AM Tuesday (after 6:00 AM): Monday's backlogged task credits Tuesday
    const tuesdayMorningIso = '2026-12-15T04:30:00.000Z'; // 10:00 AM IST on Tue 2026-12-15
    expect(resolveAttributionDateForTask('2026-12-14', 'Asia/Kolkata', tuesdayMorningIso)).toBe('2026-12-15');

    // Streak verification:
    // 1) Monday task finished at 01:30 AM Tuesday counts for Monday (2026-12-14)
    const pre6Streaks = calculateStudyStreaks(
      [],
      [{ ...mondayTask, status: 'completed', completedAt: lateMondayIso }],
      '2026-12-14',
      'Asia/Kolkata'
    );
    expect(pre6Streaks.currentStreak).toBe(1);

    // 2) Monday task finished at 10:00 AM Tuesday counts for Tuesday (2026-12-15), not Monday
    const post6OnMonday = calculateStudyStreaks(
      [],
      [{ ...mondayTask, status: 'completed', completedAt: tuesdayMorningIso }],
      '2026-12-14',
      'Asia/Kolkata'
    );
    expect(post6OnMonday.currentStreak).toBe(0);
    expect(post6OnMonday.longestStreak).toBe(1);

    const post6OnTuesday = calculateStudyStreaks(
      [],
      [{ ...mondayTask, status: 'completed', completedAt: tuesdayMorningIso }],
      '2026-12-15',
      'Asia/Kolkata'
    );
    expect(post6OnTuesday.currentStreak).toBe(1);
  });
});

describe('112-Day Roadmap & Seed Integrity', () => {
  it('generates all 112 unique days, 16 weeks, 4 months, and valid task IDs', () => {
    const { roadmapDays, tasks } = generateRoadmapSeed('2026-12-14');
    expect(roadmapDays).toHaveLength(112);
    expect(roadmapDays[0].date).toBe('2026-12-14');
    expect(roadmapDays[111].date).toBe('2027-04-04');

    const dayNumbers = new Set(roadmapDays.map((d) => d.dayNumber));
    expect(dayNumbers.size).toBe(112);

    const weeks = new Set(roadmapDays.map((d) => d.weekNumber));
    expect(weeks.size).toBe(16);

    const months = new Set(roadmapDays.map((d) => d.monthNumber));
    expect(months.size).toBe(4);

    const taskIds = new Set(tasks.map((t) => t.id));
    expect(taskIds.size).toBe(tasks.length);
    expect(tasks.length).toBeGreaterThanOrEqual(240);
  });

  it('seeds all 17 DSA topics and Web Dev + CS syllabus topics with valid IDs', () => {
    expect(SEED_DSA_TOPICS).toHaveLength(17);
    const totalTopicSlots = SEED_DSA_TOPICS.reduce((acc, t) => acc + t.targetCount, 0);
    expect(totalTopicSlots).toBe(248);

    const csHours = new Map<string, number>();
    for (const s of SEED_SYLLABUS_TOPICS) {
      if (s.domain === 'cs' && s.targetHours) {
        csHours.set(s.subject, s.targetHours);
      }
    }
    const totalCsHours = Array.from(csHours.values()).reduce((a, b) => a + b, 0);
    expect(totalCsHours).toBe(32);
  });
});
