import type {
  AccentColor,
  InterviewCategory,
  JobStatus,
  NoteCategory,
  ScheduleSlotTemplate,
  StudyCategory,
  UserSettings,
} from '@/types';

export const APP_NAME = 'DevSprint';
export const APP_SUBTITLE = 'My Developer Journey';
export const DB_NAME = 'devsprint-generic-showcase-v2';
export const DB_VERSION = 4;
export const BACKUP_SCHEMA_VERSION = 1;

export const DEFAULT_WEEKDAY_SCHEDULE: ScheduleSlotTemplate[] = [
  { id: 'demo-read', startTime: '09:00', endTime: '09:30', title: 'Example: learning session', type: 'study', category: 'Development', durationMinutes: 30 },
  { id: 'demo-break', startTime: '09:30', endTime: '09:45', title: 'Example: short break', type: 'routine', durationMinutes: 15 },
  { id: 'demo-practice', startTime: '09:45', endTime: '10:15', title: 'Example: practice exercise', type: 'study', category: 'DSA', durationMinutes: 30 },
];
export const DEFAULT_WEEKEND_SCHEDULE: ScheduleSlotTemplate[] = DEFAULT_WEEKDAY_SCHEDULE.map(slot => ({ ...slot }));

export const DEFAULT_SETTINGS: UserSettings = {
  id: 'default',
  userName: 'Developer',
  startDate: '2026-12-14',
  totalDays: 7,
  endDate: '2026-12-20',
  weekdayStudyMinutes: 60,
  weekendStudyMinutes: 60,
  dsaTargetMin: 220,
  dsaTargetMax: 250,
  dsaGoal: 235,
  dsaLanguage: 'C++',
  dsaResourceName: 'Striver A2Z DSA Sheet',
  dsaResourceUrl: 'https://takeuforward.org/',
  mockInterviewTarget: 5,
  jobApplicationTarget: 150,
  activeProjectIds: ['demo-reading-list', 'demo-weather-cards'],
  timezone: 'Asia/Kolkata',
  timeFormat: '12h',
  dateFormat: 'DD-MM-YYYY',
  theme: 'dark',
  accentColor: 'indigo',
  revisionIntervals: [1, 3, 7, 15],
  weekdaySchedule: DEFAULT_WEEKDAY_SCHEDULE,
  weekendSchedule: DEFAULT_WEEKEND_SCHEDULE,
  gymSchedule: {
    enabledDays: [],
    startTime: '07:45',
    endTime: '08:45',
  },
  timerPreferences: {
    pomodoroMinutes: 25,
    focusMinutes: 50,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    soundEnabled: true,
    notificationsEnabled: false,
  },
  backupReminderDays: 7,
  lastBackupAt: null,
  updatedAt: '2026-12-12T00:00:00.000Z',
};

export const STUDY_CATEGORIES: StudyCategory[] = [
  'DSA',
  'Development',
  'Project',
  'CS',
  'Interview',
  'Career',
];

export const CATEGORY_COLORS: Record<StudyCategory, string> = {
  DSA: '#6366F1',
  Development: '#3B82F6',
  Project: '#10B981',
  CS: '#F59E0B',
  Interview: '#EC4899',
  Career: '#8B5CF6',
};

export const ACCENT_OPTIONS: { value: AccentColor; label: string; hex: string }[] = [
  { value: 'indigo', label: 'Indigo', hex: '#6366F1' },
  { value: 'blue', label: 'Blue', hex: '#3B82F6' },
  { value: 'emerald', label: 'Emerald', hex: '#10B981' },
  { value: 'violet', label: 'Violet', hex: '#8B5CF6' },
  { value: 'amber', label: 'Amber', hex: '#F59E0B' },
];

export const MONTH_DEFINITIONS = [{
  monthNumber: 1, title: 'Sample learning week', dsaTargetRange: 'Try a few practice exercises',
  dsaCumulativeTarget: 5, milestone: 'Build a small reading list and review what you learned',
  allocationHours: { DSA: 3.5, Development: 3.5, Project: 0, CS: 0, Interview: 0 },
}];
export const TOTAL_ALLOCATION_HOURS = { DSA: 3.5, Development: 3.5, Project: 0, CS: 0, Interview: 0, Total: 7 };

export const NOTE_CATEGORIES: NoteCategory[] = [
  'JavaScript',
  'React',
  'Node.js',
  'SQL',
  'DSA',
  'CS',
  'System Design',
  'Interview Questions',
  'General',
];

export const INTERVIEW_CATEGORIES: InterviewCategory[] = [
  'DSA',
  'JavaScript',
  'React',
  'TypeScript',
  'Node.js',
  'Express.js',
  'MongoDB',
  'SQL',
  'DBMS',
  'Operating Systems',
  'Computer Networks',
  'OOP',
  'System Design',
  'HR',
];

export const JOB_STATUSES: JobStatus[] = [
  'Saved',
  'Applied',
  'Recruiter Screening',
  'Online Assessment',
  'Technical Interview',
  'HR Interview',
  'Offer',
  'Rejected',
  'Withdrawn',
];

export const TARGET_ROLES = [
  'SDE-1',
  'Associate Software Engineer',
  'Full Stack Developer',
  'MERN Stack Developer',
  'React Developer',
  'Frontend Developer',
  'Node.js Developer',
  'Backend Developer',
  'JavaScript/TypeScript Developer',
];

export const JOB_STRATEGY = [{ month: 'Example', target: 'Save an interesting role and practice an interview question' }];

export const HABIT_CATEGORIES = [
  'Morning Routine',
  'Health & Fitness',
  'Coding & DSA',
  'Learning',
  'Mindfulness',
  'Personal',
];

export const HABIT_COLOR_PRESETS = [
  { label: 'Indigo', hex: '#6366F1' },
  { label: 'Emerald', hex: '#10B981' },
  { label: 'Amber', hex: '#F59E0B' },
  { label: 'Sky', hex: '#0EA5E9' },
  { label: 'Rose', hex: '#F43F5E' },
  { label: 'Violet', hex: '#8B5CF6' },
];
