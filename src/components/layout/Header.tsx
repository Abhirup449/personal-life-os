import React from 'react';
import { Menu, Plus, Search, Calendar, Tablet } from 'lucide-react';
import { Button } from '../common/Button';
import { formatDisplayDate, getTodayDateString } from '../../lib/dates/dateUtils';
import { NavTab } from './Sidebar';

interface HeaderProps {
  currentTab?: NavTab;
  onToggleMobile: () => void;
  onOpenQuickAdd: () => void;
  onOpenSearch: () => void;
  onOpenTabPreview?: () => void;
  userName: string;
}

const TAB_LABELS: Record<NavTab, string> = {
  overview: 'Overview',
  'daily-log': 'Daily Log',
  study: 'Study Tracker',
  fitness: 'Fitness',
  knowledge: 'Knowledge Journal',
  reading: 'Reading Library',
  'goals-habits': 'Goals & Habits',
  analytics: 'Analytics',
  history: 'History & Search',
  settings: 'Settings',
  notes: 'Notes Studio',
};

export const Header: React.FC<HeaderProps> = ({
  currentTab = 'overview',
  onToggleMobile,
  onOpenQuickAdd,
  onOpenSearch,
  onOpenTabPreview,
  userName,
}) => {
  const todayStr = getTodayDateString();

  return (
    <header className="sticky top-0 z-30 h-16 bg-surface-glass backdrop-blur-xl border-b border-hairline px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-3">
      {/* Left: Mobile Drawer Trigger + Active Route + Command Bar */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 sm:flex-initial">
        <button
          type="button"
          onClick={onToggleMobile}
          className="lg:hidden min-h-[38px] min-w-[38px] shrink-0 flex items-center justify-center rounded-xl text-ink-muted hover:text-ink-primary hover:bg-surface-subtle border border-hairline transition-colors"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden xl:flex items-center gap-2 pr-3 border-r border-hairline text-xs shrink-0">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
            OS
          </span>
          <span className="text-ink-faint">/</span>
          <span className="font-semibold text-ink-primary">{TAB_LABELS[currentTab]}</span>
        </div>

        <button
          type="button"
          onClick={onOpenSearch}
          className="flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-3.5 py-2 min-h-[38px] flex-1 sm:flex-none sm:w-72 min-w-0 rounded-xl bg-surface-elevated hover:bg-surface-subtle border border-hairline hover:border-accent/40 text-ink-muted hover:text-ink-primary text-xs transition-colors group shadow-[inset_0_1px_0_var(--border-specular)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 shrink-0 group-hover:text-accent transition-colors" />
            <span className="hidden sm:inline truncate">Search records, topics, logs...</span>
            <span className="sm:hidden">Search...</span>
          </span>
          <kbd className="hidden md:inline-flex items-center gap-0.5 text-[10px] bg-surface-subtle px-1.5 py-0.5 rounded border border-hairline font-mono text-ink-faint shrink-0">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right: Tab Simulator + Date Readout + Quick Add + User Initial */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {onOpenTabPreview && (
          <button
            type="button"
            onClick={onOpenTabPreview}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-surface-elevated hover:bg-surface-subtle border border-hairline hover:border-accent/40 text-ink-body hover:text-ink-primary text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            title="Preview in Samsung Galaxy Tab 10 Lite (with S-Pen simulation)"
          >
            <Tablet className="w-3.5 h-3.5 text-accent" />
            <span className="hidden md:inline">Tab Preview</span>
            <span className="text-[10px] font-mono text-ink-muted hidden xl:inline">
              S-Pen
            </span>
          </button>
        )}

        <div className="hidden md:flex items-center gap-2 text-xs text-ink-muted font-mono bg-surface-elevated px-3 py-1.5 min-h-[36px] rounded-xl border border-hairline tabular-nums">
          <Calendar className="w-3.5 h-3.5 text-accent" />
          <span>{formatDisplayDate(todayStr)}</span>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={onOpenQuickAdd}
        >
          <span className="hidden sm:inline">Quick Add</span>
          <span className="sm:hidden">Add</span>
        </Button>

        <div className="hidden sm:flex items-center pl-2 border-l border-hairline">
          <div
            className="w-8 h-8 rounded-full bg-surface-subtle border border-hairline-strong flex items-center justify-center text-xs font-mono font-bold text-accent"
            title={userName}
          >
            {userName.slice(0, 1).toUpperCase()}
          </div>
        </div>
      </div>
    </header>
  );
};
