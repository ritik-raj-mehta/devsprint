import type { DsaProblem, JobApplication, NoteRecord, StudySession, StudyTask, UserSettings } from '@/types';
import { addDaysToDateStr, isWeekendDate } from './date';

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value == null ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(headers: string[], rows: (string | number | boolean | null | undefined)[][]): string {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  return lines.join('\r\n');
}

export function exportStudySessionsCsv(sessions: StudySession[]): void {
  const headers = [
    'Date',
    'Category',
    'Duration (Minutes)',
    'Mode',
    'Task',
    'Manual Entry',
    'Notes',
  ];
  const rows = sessions.map((s) => [
    s.date,
    s.category,
    s.durationMinutes,
    s.mode,
    s.taskTitle ?? '',
    s.isManual ? 'Yes' : 'No',
    s.notes,
  ]);
  downloadFile(toCsv(headers, rows), `devsprint-study-sessions.csv`, 'text/csv;charset=utf-8;');
}

export function exportDsaProblemsCsv(problems: DsaProblem[]): void {
  const headers = [
    'Title',
    'Topic ID',
    'Difficulty',
    'Status',
    'Attempts',
    'Time Taken (Min)',
    'Time Complexity',
    'Space Complexity',
    'Confidence',
    'Date Solved',
    'URL',
  ];
  const rows = problems.map((p) => [
    p.title,
    p.topicId,
    p.difficulty,
    p.status,
    p.attempts,
    p.timeTakenMinutes,
    p.timeComplexity,
    p.spaceComplexity,
    p.confidence,
    p.dateSolved ?? '',
    p.url,
  ]);
  downloadFile(toCsv(headers, rows), `devsprint-dsa-problems.csv`, 'text/csv;charset=utf-8;');
}

export function exportJobApplicationsCsv(jobs: JobApplication[]): void {
  const headers = [
    'Company',
    'Job Title',
    'Status',
    'Work Mode',
    'Location',
    'Expected Salary',
    'Application Date',
    'Interview Date',
    'Follow-up Date',
    'Recruiter Name',
    'Recruiter Contact',
    'URL',
    'Notes',
  ];
  const rows = jobs.map((j) => [
    j.companyName,
    j.jobTitle,
    j.status,
    j.workMode,
    j.location,
    j.expectedSalary,
    j.applicationDate,
    j.interviewDate,
    j.followUpDate,
    j.recruiterName,
    j.recruiterContact,
    j.jobUrl,
    j.notes,
  ]);
  downloadFile(toCsv(headers, rows), `devsprint-job-applications.csv`, 'text/csv;charset=utf-8;');
}

export function exportNoteMarkdown(note: NoteRecord): void {
  const safeName = note.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'note';
  const md = `# ${note.title}\n\n- Category: ${note.category}\n- Tags: ${note.tags.join(', ')}\n- Updated: ${note.updatedAt}\n\n---\n\n${note.content}\n`;
  downloadFile(md, `${safeName}.md`, 'text/markdown;charset=utf-8;');
}

export interface IcsEventInput {
  uid: string;
  date: string; // YYYY-MM-DD
  endDate?: string; // optional YYYY-MM-DD if event crosses midnight
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  summary: string;
  description?: string;
}

function formatIcsDateTime(dateStr: string, hhmm?: string): string {
  const compactDate = dateStr.replace(/-/g, '');
  if (!hhmm) return compactDate;
  const [h, m] = hhmm.split(':');
  return `${compactDate}T${h.padStart(2, '0')}${m.padStart(2, '0')}00`;
}

function escapeIcsText(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

export function buildIcsContent(events: IcsEventInput[]): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DevSprint//My Developer Journey//EN',
    'CALSCALE:GREGORIAN',
  ];

  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  for (const ev of events) {
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${ev.uid}@devsprint.local`);
    lines.push(`DTSTAMP:${stamp}`);
    if (ev.startTime && ev.endTime) {
      lines.push(`DTSTART:${formatIcsDateTime(ev.date, ev.startTime)}`);
      lines.push(`DTEND:${formatIcsDateTime(ev.endDate ?? ev.date, ev.endTime)}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${formatIcsDateTime(ev.date)}`);
    }
    lines.push(`SUMMARY:${escapeIcsText(ev.summary)}`);
    if (ev.description) {
      lines.push(`DESCRIPTION:${escapeIcsText(ev.description)}`);
    }
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function tasksToIcsEvents(tasks: StudyTask[], settings?: UserSettings): IcsEventInput[] {
  return tasks.map((t) => {
    const weekend = isWeekendDate(t.scheduledDate);
    const schedule = settings
      ? weekend
        ? settings.weekendSchedule
        : settings.weekdaySchedule
      : null;
    const studySlots = schedule?.filter((s) => s.type === 'study') ?? [];

    const matchedSlot =
      t.category === 'DSA'
        ? studySlots.find((s) => s.category === 'DSA')
        : studySlots.find((s) => s.category !== 'DSA');

    const startTime = matchedSlot?.startTime ?? (t.category === 'DSA' ? (weekend ? '11:00' : '21:00') : (weekend ? '14:30' : '22:30'));
    const endTime = matchedSlot?.endTime ?? (t.category === 'DSA' ? (weekend ? '12:30' : '22:30') : (weekend ? '16:30' : '00:00'));
    const crossesMidnight = endTime <= startTime;

    return {
      uid: t.id,
      date: t.scheduledDate,
      endDate: crossesMidnight ? addDaysToDateStr(t.scheduledDate, 1) : t.scheduledDate,
      startTime,
      endTime,
      summary: `[${t.category}] ${t.title}`,
      description: t.description || t.subtopics.join(', '),
    };
  });
}
