import {
  BarChart3,
  BookMarked,
  BookOpen,
  Briefcase,
  CalendarDays,
  CheckSquare,
  Code2,
  Cpu,
  FileText,
  FolderGit2,
  Home,
  Layers,
  ListChecks,
  Map,
  MessageSquareCode,
  RefreshCw,
  Settings,
  Timer,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  section: 'core' | 'trackers' | 'career' | 'system';
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: Home, section: 'core' },
  { to: '/today', label: 'Daily Planner', icon: CheckSquare, section: 'core' },
  { to: '/habits', label: 'Daily Habits', icon: ListChecks, section: 'core' },
  { to: '/roadmap', label: '16-Week Roadmap', icon: Map, section: 'core' },
  { to: '/topics', label: 'All Study Topics', icon: BookMarked, section: 'core' },
  { to: '/timer', label: 'Study Timer', icon: Timer, section: 'core' },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays, section: 'core' },

  { to: '/dsa', label: 'DSA Tracker', icon: Code2, section: 'trackers' },
  { to: '/development', label: 'Web Dev Syllabus', icon: Layers, section: 'trackers' },
  { to: '/cs', label: 'CS Fundamentals', icon: Cpu, section: 'trackers' },
  { to: '/revision', label: 'Revision Queue', icon: RefreshCw, section: 'trackers' },
  { to: '/projects', label: 'Projects', icon: FolderGit2, section: 'trackers' },

  { to: '/analytics', label: 'Analytics', icon: BarChart3, section: 'career' },
  { to: '/notes', label: 'Notes', icon: FileText, section: 'career' },
  { to: '/resources', label: 'Resources', icon: BookOpen, section: 'career' },
  { to: '/interviews', label: 'Interview Prep', icon: MessageSquareCode, section: 'career' },
  { to: '/jobs', label: 'Job Applications', icon: Briefcase, section: 'career' },

  { to: '/settings', label: 'Settings & Backup', icon: Settings, section: 'system' },
];

export const BOTTOM_NAV_PRIMARY = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/today', label: 'Today', icon: CheckSquare },
  { to: '/roadmap', label: 'Roadmap', icon: Map },
  { to: '/timer', label: 'Timer', icon: Timer },
];
