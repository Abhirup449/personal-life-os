import React from 'react';
import { Moon, ArrowUpRight, BedDouble } from 'lucide-react';
import { SpotlightSurface } from '../../components/common/SpotlightSurface';

interface CircadianSleepDialProps {
  sleepDurationMinutes: number;
  sleepQuality?: number;
  targetMinutes?: number;
  bedTime?: string;
  wakeTime?: string;
  onNavigate: () => void;
}

export const CircadianSleepDial: React.FC<CircadianSleepDialProps> = ({
  sleepDurationMinutes,
  sleepQuality = 8,
  targetMinutes = 480,
  bedTime = '23:15',
  wakeTime = '07:00',
  onNavigate,
}) => {
  const actualHours = (sleepDurationMinutes / 60).toFixed(1);
  const targetHours = (targetMinutes / 60).toFixed(0);
  const diffMinutes = sleepDurationMinutes - targetMinutes;
  const isSurplus = diffMinutes >= 0;
  const pct = Math.min(100, Math.round((sleepDurationMinutes / targetMinutes) * 100));

  const size = 152;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  let recoveryBadge = 'Optimal Recovery';
  let recoveryColor = 'text-status-positive';
  let recoveryBorder = 'border-status-positive/25 bg-status-positive/10';

  if (sleepDurationMinutes < 360) {
    recoveryBadge = 'Fatigue Debt';
    recoveryColor = 'text-status-negative';
    recoveryBorder = 'border-status-negative/25 bg-status-negative/10';
  } else if (sleepDurationMinutes < 420) {
    recoveryBadge = 'Moderate Readiness';
    recoveryColor = 'text-status-warning';
    recoveryBorder = 'border-status-warning/25 bg-status-warning/10';
  }

  return (
    <SpotlightSurface
      asRegionLabel="Circadian Sleep and Recovery Dial"
      className="p-5 flex flex-col justify-between h-full"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-3.5 border-b border-hairline">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
            24h Deficit Dial
          </span>
          <h3 className="text-sm font-semibold text-ink-primary tracking-tight mt-0.5 flex items-center gap-2">
            <Moon className="w-3.5 h-3.5 text-accent" />
            <span>Circadian Recovery</span>
          </h3>
        </div>

        <button
          type="button"
          onClick={onNavigate}
          aria-label="View sleep details in daily log"
          className="min-h-[38px] min-w-[38px] flex items-center justify-center text-ink-muted hover:text-accent hover:bg-surface-subtle rounded-xl border border-transparent hover:border-hairline transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      {/* Dial Gauge & Telemetry */}
      <div className="py-4 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-5 justify-between">
        <div className="relative shrink-0 flex items-center justify-center">
          <svg width={size} height={size} className="-rotate-90">
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="transparent"
              stroke="var(--border-strong)"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="transparent"
              stroke="var(--accent-primary)"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-[stroke-dashoffset] duration-700 ease-expo"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-display text-2xl font-extrabold text-ink-primary tracking-tight tabular-nums">
              {actualHours}h
            </span>
            <span className="text-[10px] font-mono uppercase tracking-wider text-ink-muted mt-0.5">
              Quality {sleepQuality}/10
            </span>
          </div>
        </div>

        {/* Hairline Metric Rows */}
        <div className="flex-1 w-full divide-y divide-hairline">
          <div className="flex items-center justify-between text-xs py-2">
            <span className="text-ink-muted">Target</span>
            <span className="font-mono font-medium text-ink-primary tabular-nums">
              {targetHours}h 00m
            </span>
          </div>

          <div className="flex items-center justify-between text-xs py-2">
            <span className="text-ink-muted">Balance</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                isSurplus ? 'text-status-positive' : 'text-status-negative'
              }`}
            >
              {isSurplus ? `+${diffMinutes}m` : `${diffMinutes}m`}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs py-2">
            <span className="text-ink-muted">Window</span>
            <span className="font-mono text-ink-primary text-[11px] tabular-nums">
              {bedTime} → {wakeTime}
            </span>
          </div>

          <div className="pt-2.5">
            <div
              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium flex items-center justify-between ${recoveryBorder}`}
            >
              <span className={recoveryColor}>{recoveryBadge}</span>
              <span className="text-[10px] font-mono text-ink-muted tabular-nums">{pct}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="pt-3 border-t border-hairline flex items-center justify-between text-[11px] text-ink-muted">
        <span className="flex items-center gap-1.5 truncate">
          <BedDouble className="w-3.5 h-3.5 text-accent shrink-0" />
          <span>Restorative sleep logged</span>
        </span>
        <button
          type="button"
          onClick={onNavigate}
          className="text-accent hover:underline font-medium shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
        >
          Edit Log
        </button>
      </div>
    </SpotlightSurface>
  );
};
