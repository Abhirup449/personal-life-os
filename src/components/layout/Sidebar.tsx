import React from 'react';
import {
  LayoutDashboard,
  CalendarCheck,
  Dumbbell,
  BookOpen,
  Library,
  Target,
  BarChart3,
  History,
  Settings,
  ShieldCheck,
  X,
  PenLine,
  GraduationCap,
} from 'lucide-react';

export type NavTab =
  | 'overview'
  | 'daily-log'
  | 'study'
  | 'fitness'
  | 'knowledge'
  | 'reading'
  | 'goals-habits'
  | 'analytics'
  | 'history'
  | 'settings'
  | 'notes';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  mobileOpen: boolean;
  onToggleMobile: () => void;
}

interface NavGroup {
  label: string;
  items: { id: NavTab; label: string; icon: React.ReactNode; badge?: string }[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  mobileOpen,
  onToggleMobile,
}) => {
  const navGroups: NavGroup[] = [
    {
      label: '01 / Telemetry',
      items: [
        { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'daily-log', label: 'Daily Log', icon: <CalendarCheck className="w-4 h-4" /> },
        { id: 'goals-habits', label: 'Goals & Habits', icon: <Target className="w-4 h-4" /> },
        { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
      ],
    },
    {
      label: '02 / Practice',
      items: [
        { id: 'study', label: 'Study Tracker', icon: <GraduationCap className="w-4 h-4" />, badge: 'NDT' },
        { id: 'fitness', label: 'Fitness', icon: <Dumbbell className="w-4 h-4" /> },
        { id: 'knowledge', label: 'Knowledge Journal', icon: <BookOpen className="w-4 h-4" /> },
        { id: 'reading', label: 'Reading Library', icon: <Library className="w-4 h-4" /> },
        { id: 'notes', label: 'Notes Studio', icon: <PenLine className="w-4 h-4" /> },
      ],
    },
    {
      label: '03 / System',
      items: [
        { id: 'history', label: 'History & Search', icon: <History className="w-4 h-4" /> },
        { id: 'settings', label: 'Settings & Backup', icon: <Settings className="w-4 h-4" /> },
      ],
    },
  ];

  const handleTabClick = (tab: NavTab) => {
    onSelectTab(tab);
    if (mobileOpen) onToggleMobile();
  };

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-40 lg:hidden animate-spring-fade"
          onClick={onToggleMobile}
          aria-hidden="true"
        />
      )}

      {/* Ruled Architectural Rail */}
      <aside
        aria-label="Primary module navigation"
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-surface-elevated/95 backdrop-blur-xl border-r border-hairline flex flex-col transition-transform duration-300 ease-expo lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Wordmark (64px matching Header height) */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-hairline shrink-0">
          <button
            type="button"
            onClick={() => handleTabClick('overview')}
            className="flex items-center gap-3 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-lg"
          >
            <div className="w-8 h-8 rounded-lg bg-surface-subtle border border-hairline-strong shadow-[inset_0_1px_0_var(--border-specular)] flex items-center justify-center font-mono font-bold text-xs tracking-wider text-accent group-hover:border-accent/50 transition-colors">
              AS
            </div>
            <div>
              <h1 className="font-display font-bold text-sm text-ink-primary tracking-tight leading-tight">
                Personal Life OS
              </h1>
              <p className="text-[10px] text-ink-muted font-mono uppercase tracking-[0.14em]">
                Telemetry Suite
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onToggleMobile}
            aria-label="Close navigation menu"
            className="lg:hidden min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-subtle"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Grouped Navigation Items */}
        <nav className="flex-1 py-5 px-3 space-y-6 overflow-y-auto">
          {navGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className="px-3 pb-1.5 text-[10px] font-mono font-medium text-ink-faint uppercase tracking-[0.16em]">
                {group.label}
              </div>
              {group.items.map((item) => {
                const isActive = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleTabClick(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative w-full flex items-center justify-between px-3 py-2 min-h-[38px] rounded-xl text-xs font-medium transition-all duration-150 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      isActive
                        ? 'bg-accent-soft text-ink-primary font-semibold border border-accent-border shadow-[inset_0_1px_0_var(--border-specular)]'
                        : 'text-ink-muted hover:text-ink-primary hover:bg-surface-subtle/70 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`shrink-0 transition-colors ${
                          isActive ? 'text-accent' : 'text-ink-muted'
                        }`}
                      >
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </div>

                    {item.badge && (
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-semibold tracking-wider shrink-0 ${
                          isActive
                            ? 'bg-accent text-accent-contrast'
                            : 'bg-surface-subtle text-ink-muted border border-hairline'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Minimalist On-Device Vault Status Row */}
        <div className="px-4 py-3.5 border-t border-hairline bg-surface-canvas/40">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldCheck className="w-4 h-4 text-status-positive shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-ink-primary truncate">
                  Local Private Vault
                </div>
                <div className="text-[10px] text-ink-muted font-mono">100% On-Device</div>
              </div>
            </div>
            <span
              className="w-2 h-2 rounded-full bg-status-positive animate-telemetry-pulse shrink-0"
              title="Local storage active"
            />
          </div>
        </div>
      </aside>
    </>
  );
};
