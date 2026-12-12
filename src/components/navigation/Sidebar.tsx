import { NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { cn } from '@/utils/cn';
import { NAV_ITEMS } from './navConfig';

const SECTIONS: { key: 'core' | 'trackers' | 'career' | 'system'; label: string }[] = [
  { key: 'core', label: 'Daily Workflow' },
  { key: 'trackers', label: 'Preparation Trackers' },
  { key: 'career', label: 'Insights & Career' },
  { key: 'system', label: 'System' },
];

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useAppStore();

  return (
    <aside
      className={cn(
        'hidden lg:flex flex-col border-r border-border bg-bg-surface shrink-0 transition-all duration-200 sticky top-0 h-screen',
        sidebarCollapsed ? 'w-[72px]' : 'w-64'
      )}
      aria-label="Primary sidebar navigation"
    >
      <div className="flex h-14 items-center justify-between border-b border-border px-3.5">
        <NavLink to="/" className="flex items-center gap-2.5 overflow-hidden">
          <img
            src="./icons/logo.svg"
            alt="DevSprint logo"
            className="h-8 w-8 shrink-0 rounded-lg"
          />
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <span className="block truncate text-sm font-bold tracking-tight text-text-primary">
                DevSprint
              </span>
              <span className="block truncate text-[11px] text-text-muted">
                My Developer Journey
              </span>
            </div>
          )}
        </NavLink>

        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {SECTIONS.map((sec) => {
          const items = NAV_ITEMS.filter((i) => i.section === sec.key);
          return (
            <div key={sec.key}>
              {!sidebarCollapsed && (
                <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  {sec.label}
                </p>
              )}
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors min-h-[40px]',
                          sidebarCollapsed && 'justify-center px-0',
                          isActive
                            ? 'bg-accent-soft text-accent'
                            : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
