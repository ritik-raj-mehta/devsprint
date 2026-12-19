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
export const DB_NAME = 'devsprint-showcase-db';
export const DB_VERSION = 4;
export const BACKUP_SCHEMA_VERSION = 1;

export const DEFAULT_WEEKDAY_SCHEDULE: ScheduleSlotTemplate[] = [
  { id: 'wd-wake', startTime: '07:30', endTime: '07:45', title: 'Wake up & freshen up', type: 'routine', durationMinutes: 15 },
  { id: 'wd-gym', startTime: '07:45', endTime: '08:45', title: 'Gym', type: 'routine', durationMinutes: 60 },
  { id: 'wd-ready', startTime: '08:45', endTime: '09:15', title: 'Get ready', type: 'routine', durationMinutes: 30 },
  {
    id: 'wd-breakfast',
    startTime: '09:15',
    endTime: '10:00',
    title: 'Breakfast and office preparation',
    type: 'routine',
    durationMinutes: 45,
  },
  {
    id: 'wd-office',
    startTime: '10:00',
    endTime: '20:30',
    title: 'Office and travelling',
    type: 'routine',
    durationMinutes: 630,
  },
  { id: 'wd-dinner', startTime: '20:30', endTime: '21:00', title: 'Dinner', type: 'routine', durationMinutes: 30 },
  {
    id: 'wd-dsa',
    startTime: '21:00',
    endTime: '22:30',
    title: 'DSA Preparation (C++ / Striver A2Z)',
    type: 'study',
    category: 'DSA',
    durationMinutes: 90,
  },
  {
    id: 'wd-dev',
    startTime: '22:30',
    endTime: '00:00',
    title: 'Development, Projects or CS Fundamentals',
    type: 'study',
    category: 'Development',
    durationMinutes: 90,
  },
  { id: 'wd-relax', startTime: '00:00', endTime: '00:30', title: 'Relaxation & wind-down', type: 'routine', durationMinutes: 30 },
  { id: 'wd-sleep', startTime: '00:30', endTime: '07:30', title: 'Sleep', type: 'routine', durationMinutes: 420 },
];

export const DEFAULT_WEEKEND_SCHEDULE: ScheduleSlotTemplate[] = [
  { id: 'we-wake', startTime: '10:00', endTime: '10:15', title: 'Wake up & freshen up', type: 'routine', durationMinutes: 15 },
  { id: 'we-breakfast', startTime: '10:15', endTime: '11:00', title: 'Breakfast & get ready', type: 'routine', durationMinutes: 45 },
  {
    id: 'we-dsa',
    startTime: '11:00',
    endTime: '12:30',
    title: 'DSA Practice',
    type: 'study',
    category: 'DSA',
    durationMinutes: 90,
  },
  {
    id: 'we-rest',
    startTime: '12:30',
    endTime: '14:30',
    title: 'Lunch, rest and personal time',
    type: 'routine',
    durationMinutes: 120,
  },
  {
    id: 'we-dev',
    startTime: '14:30',
    endTime: '16:30',
    title: 'Development and Projects',
    type: 'study',
    category: 'Development',
    durationMinutes: 120,
  },
  { id: 'we-break', startTime: '16:30', endTime: '17:00', title: 'Short break / tea', type: 'routine', durationMinutes: 30 },
  {
    id: 'we-proj',
    startTime: '17:00',
    endTime: '18:30',
    title: 'Projects, CS Fundamentals or Mock Interviews',
    type: 'study',
    category: 'Project',
    durationMinutes: 90,
  },
  {
    id: 'we-gym',
    startTime: '18:30',
    endTime: '19:30',
    title: 'Gym (Saturday evening)',
    type: 'routine',
    durationMinutes: 60,
    optional: true,
  },
  {
    id: 'we-personal',
    startTime: '19:30',
    endTime: '00:30',
    title: 'Dinner, personal time & wind-down',
    type: 'routine',
    durationMinutes: 300,
  },
  {
    id: 'we-sleep',
    startTime: '00:30',
    endTime: '10:00',
    title: 'Sleep',
    type: 'routine',
    durationMinutes: 570,
  },
];

export const DEFAULT_SETTINGS: UserSettings = {
  id: 'default',
  userName: 'Developer',
  startDate: '2026-12-14',
  totalDays: 112,
  endDate: '2027-04-04',
  weekdayStudyMinutes: 180,
  weekendStudyMinutes: 300,
  dsaTargetMin: 220,
  dsaTargetMax: 250,
  dsaGoal: 235,
  dsaLanguage: 'C++',
  dsaResourceName: 'Striver A2Z DSA Sheet',
  dsaResourceUrl: 'https://takeuforward.org/',
  mockInterviewTarget: 5,
  jobApplicationTarget: 150,
  activeProjectIds: ['proj-cooktrack', 'proj-taskforge'],
  timezone: 'Asia/Kolkata',
  timeFormat: '12h',
  dateFormat: 'DD-MM-YYYY',
  theme: 'dark',
  accentColor: 'indigo',
  revisionIntervals: [1, 3, 7, 15],
  weekdaySchedule: DEFAULT_WEEKDAY_SCHEDULE,
  weekendSchedule: DEFAULT_WEEKEND_SCHEDULE,
  gymSchedule: {
    enabledDays: [1, 2, 3, 4, 5, 6],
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

export const MONTH_DEFINITIONS = [
  {
    monthNumber: 1,
    title: 'Month 1 — JavaScript, React and DSA Fundamentals',
    dsaTargetRange: '50–65 cumulative DSA problems',
    dsaCumulativeTarget: 60,
    milestone: 'Core JS, React, Redux Toolkit, TanStack Query & Sorting/Arrays/Binary Search/Strings',
    allocationHours: { DSA: 40, Development: 48, Project: 4, CS: 8, Interview: 0 },
  },
  {
    monthNumber: 2,
    title: 'Month 2 — Backend, MERN, TypeScript and SQL',
    dsaTargetRange: '110–130 cumulative DSA problems',
    dsaCumulativeTarget: 120,
    milestone: 'MERN revision completed and Cook Track deployed',
    allocationHours: { DSA: 40, Development: 36, Project: 16, CS: 8, Interview: 0 },
  },
  {
    monthNumber: 3,
    title: 'Month 3 — Advanced Development and Flagship Project',
    dsaTargetRange: '170–195 cumulative DSA problems',
    dsaCumulativeTarget: 185,
    milestone: 'TaskForge working MVP and active job applications',
    allocationHours: { DSA: 40, Development: 20, Project: 30, CS: 8, Interview: 2 },
  },
  {
    monthNumber: 4,
    title: 'Month 4 — Advanced DSA, System Design and Interviews',
    dsaTargetRange: '220–250 cumulative selected DSA problems',
    dsaCumulativeTarget: 247,
    milestone: 'Interview readiness assessment',
    allocationHours: { DSA: 40, Development: 8, Project: 30, CS: 8, Interview: 14 },
  },
];

export const TOTAL_ALLOCATION_HOURS = {
  DSA: 160,
  Development: 112,
  Project: 80,
  CS: 32,
  Interview: 16,
  Total: 400,
};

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

export const JOB_STRATEGY = [
  { month: 'Month 1', target: 'Research target companies, refine resume & portfolio base' },
  { month: 'Month 2', target: '5–10 tailored applications per week (Cook Track deployed)' },
  { month: 'Month 3', target: '15–20 applications per week (TaskForge MVP live)' },
  { month: 'Month 4', target: '25–35 applications per week + referrals & interviews' },
];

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
