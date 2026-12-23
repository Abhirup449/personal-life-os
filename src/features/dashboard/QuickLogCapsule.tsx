import React from 'react';
import {
  Zap,
  Brain,
  Dumbbell,
  Moon,
  Command,
  CheckCircle2,
  CalendarCheck,
  Smartphone,
} from 'lucide-react';

interface QuickLogCapsuleProps {
  onOpenQuickAdd: () => void;
  onNavigateDailyLog: () => void;
  onNavigateFitness: () => void;
  onNavigateHabits: () => void;
  onOpenScreenTime?: () => void;
  hasLoggedToday: boolean;
}

export const QuickLogCapsule: React.FC<QuickLogCapsuleProps> = ({
  onOpenQuickAdd,
  onNavigateDailyLog,
  onNavigateFitness,
  onOpenScreenTime,
  hasLoggedToday,
}) => {
  return (
    <div
      role="toolbar"
      aria-label="Quick Log Actions Toolbar"
      className="tactile-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-3"
    >
      {/* Left: Quick Add Trigger with Command Hint */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenQuickAdd}
          aria-label="Open Quick Add Modal (⌘K)"
          className="min-h-[40px] px-3.5 rounded-xl bg-surface-subtle border border-hairline-strong hover:border-accent/50 hover:text-accent text-ink-primary font-medium text-xs flex items-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Zap className="w-3.5 h-3.5 text-accent" />
          <span className="font-semibold">Quick Entry</span>
          <span className="hidden sm:inline-flex items-center gap-0.5 text-[10px] font-mono bg-surface-elevated border border-hairline px-1.5 py-0.5 rounded text-ink-muted">
            <Command className="w-2.5 h-2.5" /> K
          </span>
        </button>

        <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-ink-faint hidden lg:inline">
          Instant Telemetry Capture
        </span>
      </div>

      {/* Right: 1-Tap Action Capsules */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={onNavigateDailyLog}
          className="min-h-[40px] px-3 rounded-xl bg-surface-elevated border border-hairline hover:border-accent/40 hover:bg-surface-subtle text-ink-body hover:text-ink-primary text-xs font-medium flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Brain className="w-3.5 h-3.5 text-accent" />
          <span>+ Focus</span>
        </button>

        <button
          type="button"
          onClick={onNavigateFitness}
          className="min-h-[40px] px-3 rounded-xl bg-surface-elevated border border-hairline hover:border-accent/40 hover:bg-surface-subtle text-ink-body hover:text-ink-primary text-xs font-medium flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Dumbbell className="w-3.5 h-3.5 text-status-positive" />
          <span>+ Workout</span>
        </button>

        <button
          type="button"
          onClick={onNavigateDailyLog}
          className="min-h-[40px] px-3 rounded-xl bg-surface-elevated border border-hairline hover:border-accent/40 hover:bg-surface-subtle text-ink-body hover:text-ink-primary text-xs font-medium flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Moon className="w-3.5 h-3.5 text-ink-muted" />
          <span>Log Sleep</span>
        </button>

        {onOpenScreenTime && (
          <button
            type="button"
            onClick={onOpenScreenTime}
            aria-label="Inspect Auto-Synced Screen Time Telemetry"
            className="min-h-[40px] px-3 rounded-xl bg-surface-elevated border border-hairline hover:border-accent/45 hover:bg-surface-subtle text-ink-body hover:text-ink-primary text-xs font-medium flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Smartphone className="w-3.5 h-3.5 text-accent" />
            <span className="w-1.5 h-1.5 rounded-full bg-status-positive animate-telemetry-pulse" />
            <span className="hidden sm:inline">Screen Time</span>
          </button>
        )}

        <button
          type="button"
          onClick={onNavigateDailyLog}
          className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            hasLoggedToday
              ? 'bg-status-positive/10 border border-status-positive/30 text-status-positive hover:bg-status-positive/15'
              : 'bg-accent text-accent-contrast hover:brightness-110 font-bold shadow-glow-sm'
          }`}
        >
          {hasLoggedToday ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Day Logged</span>
            </>
          ) : (
            <>
              <CalendarCheck className="w-3.5 h-3.5" />
              <span>Complete Log</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
