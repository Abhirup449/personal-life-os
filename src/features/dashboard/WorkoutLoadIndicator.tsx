import React from 'react';
import { Dumbbell, Flame, Activity, ArrowUpRight } from 'lucide-react';
import { SpotlightSurface } from '../../components/common/SpotlightSurface';
import { AnimatedNumber } from '../../components/common/AnimatedNumber';

interface WorkoutLoadIndicatorProps {
  todayWorkoutMinutes: number;
  weekWorkoutMinutes: number;
  targetWeeklyMinutes?: number;
  workoutCount7d?: number;
  onNavigate: () => void;
}

export const WorkoutLoadIndicator: React.FC<WorkoutLoadIndicatorProps> = ({
  todayWorkoutMinutes,
  weekWorkoutMinutes,
  targetWeeklyMinutes = 240,
  workoutCount7d = 3,
  onNavigate,
}) => {
  const pct = Math.min(100, Math.round((weekWorkoutMinutes / targetWeeklyMinutes) * 100));
  const loadRatio = Number((weekWorkoutMinutes / targetWeeklyMinutes).toFixed(2));

  let zoneText = 'Optimal Stimulus';
  let zoneColor = 'text-status-positive';
  let zoneBorder = 'border-status-positive/25 bg-status-positive/10';

  if (loadRatio < 0.6) {
    zoneText = 'Low Volume';
    zoneColor = 'text-status-warning';
    zoneBorder = 'border-status-warning/25 bg-status-warning/10';
  } else if (loadRatio > 1.4) {
    zoneText = 'High Strain';
    zoneColor = 'text-status-negative';
    zoneBorder = 'border-status-negative/25 bg-status-negative/10';
  }

  return (
    <SpotlightSurface
      asRegionLabel="Workout Stimulus and Training Load"
      className="p-5 flex flex-col justify-between h-full"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-3.5 border-b border-hairline">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
            Conditioning
          </span>
          <h3 className="text-sm font-semibold text-ink-primary tracking-tight mt-0.5 flex items-center gap-2">
            <Dumbbell className="w-3.5 h-3.5 text-accent" />
            <span>Training Stimulus</span>
          </h3>
        </div>

        <button
          type="button"
          onClick={onNavigate}
          aria-label="View workout telemetry"
          className="min-h-[38px] min-w-[38px] flex items-center justify-center text-ink-muted hover:text-accent hover:bg-surface-subtle rounded-xl border border-transparent hover:border-hairline transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      {/* Main Stats Display */}
      <div className="py-5 space-y-5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <AnimatedNumber
              value={todayWorkoutMinutes}
              formatter={(n) => `${Math.round(n)}m`}
              className="font-display text-4xl font-extrabold text-ink-primary tracking-tight"
            />
            <span className="text-xs text-ink-muted ml-2">today</span>
          </div>
          <span className="text-xs font-mono font-medium text-accent tabular-nums">
            {weekWorkoutMinutes} / {targetWeeklyMinutes}m
          </span>
        </div>

        {/* Target Bar */}
        <div>
          <div className="flex items-center justify-between text-[11px] text-ink-muted mb-2">
            <span>Weekly Volume Target</span>
            <span className="font-mono font-semibold text-ink-primary tabular-nums">{pct}%</span>
          </div>
          <div className="w-full h-2 bg-surface-subtle border border-hairline rounded-full overflow-hidden">
            <div
              className="h-full bg-accent transition-[width] duration-500 ease-expo rounded-full"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Load Zone Pill */}
        <div
          className={`px-3 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between ${zoneBorder}`}
        >
          <div className="flex items-center gap-2">
            <Activity className={`w-3.5 h-3.5 ${zoneColor}`} />
            <span className={zoneColor}>{zoneText}</span>
          </div>
          <span className="font-mono text-[11px] text-ink-muted tabular-nums">
            {loadRatio}x ratio
          </span>
        </div>
      </div>

      {/* Footer Metrics */}
      <div className="pt-3 border-t border-hairline flex items-center justify-between text-[11px] text-ink-muted">
        <span className="flex items-center gap-1.5 font-mono">
          <Flame className="w-3.5 h-3.5 text-status-warning" />
          <span>{workoutCount7d} sessions / 7d</span>
        </span>
        <button
          type="button"
          onClick={onNavigate}
          className="text-accent hover:underline font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
        >
          Fitness Logs
        </button>
      </div>
    </SpotlightSurface>
  );
};
