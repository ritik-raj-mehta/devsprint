import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { BOTTOM_NAV_PRIMARY, NAV_ITEMS } from './navConfig';

const MORE_ITEMS = NAV_ITEMS.filter(
  (item) => !BOTTOM_NAV_PRIMARY.some((p) => p.to === item.to)
);

export function BottomNav() {
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isMoreActive = MORE_ITEMS.some((i) => location.pathname.startsWith(i.to));

  return (
    <>
      {moreOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-end bg-black/60 lg:hidden backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="More navigation menu"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMoreOpen(false);
          }}
        >
          <div className="rounded-t-2xl border-t border-border bg-bg-surface p-4 pb-safe shadow-2xl max-h-[82vh] overflow-y-auto animate-fade-in">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-text-primary">All Modules</span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="flex h-11 w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-bg-elevated"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {MORE_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      navigate(item.to);
                    }}
                    className={cn(
                      'flex min-h-[52px] items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors',
                      active
                        ? 'border-accent/40 bg-accent-soft text-accent'
                        : 'border-border bg-bg text-text-primary hover:bg-bg-elevated'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav
        className="fixed bottom-0 left-0 right-0 z-40 flex items-stretch justify-around border-t border-border bg-bg-surface/95 backdrop-blur-sm pb-safe lg:hidden"
        aria-label="Mobile bottom navigation"
      >
        {BOTTOM_NAV_PRIMARY.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex flex-1 min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors',
                  isActive ? 'text-accent' : 'text-text-secondary hover:text-text-primary'
                )
              }
            >
              <Icon className="h-5 w-5" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-expanded={moreOpen}
          className={cn(
            'flex flex-1 min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors',
            isMoreActive || moreOpen ? 'text-accent' : 'text-text-secondary hover:text-text-primary'
          )}
        >
          <Menu className="h-5 w-5" />
          <span>More</span>
        </button>
      </nav>
    </>
  );
}
