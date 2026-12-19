import type { HabitRecord } from '@/types';
export const SEED_HABITS: HabitRecord[] = [{
  id: 'habit-morning-routine', title: 'Example: daily learning check-in', description: 'A fictional habit for trying the habit tracker.',
  category: 'Learning', color: '#6366F1', icon: 'sun', frequency: 'daily', daysOfWeek: [0,1,2,3,4,5,6],
  targetPerDay: 1, reminderTime: '09:00', startDate: '2026-12-14', subSteps: [], archived: false, isSeeded: true,
  createdAt: '2026-12-14T00:00:00.000Z', updatedAt: '2026-12-14T00:00:00.000Z',
}];
