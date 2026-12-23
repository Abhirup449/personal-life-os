import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { usePointerSpotlight } from '../../lib/motion/transitions';

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
  iconBg?: string;
  trend?: {
    value: string;
    isPositive?: boolean;
    label?: string;
  };
  progress?: number;
  glow?: boolean;
  hero?: boolean;
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  sublabel,
  icon,
  iconBg = 'bg-accent/10 text-accent border-accent/20',
  trend,
  progress,
  glow = false,
  hero = false,
  onClick,
}) => {
  const spotlight = usePointerSpotlight<HTMLDivElement>();

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (onClick && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onClick();
    }
  };

  const accessibleLabel = onClick
    ? `${label}: ${value}${sublabel ? ', ' + sublabel : ''}${trend ? ', Trend: ' + trend.value : ''}`
    : undefined;

  if (hero) {
    return (
      <div
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onClick={onClick}
        onKeyDown={handleKeyDown}
        onPointerMove={spotlight.onPointerMove}
        aria-label={accessibleLabel}
        className={`tactile-card border-accent/40 bg-gradient-to-br from-accent/15 via-surface-elevated to-surface-elevated rounded-2xl p-4 sm:p-5 select-none relative overflow-hidden ${
          onClick
            ? 'cursor-pointer hover:border-accent/70 hover:-translate-y-0.5 active:scale-[0.985] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-canvas'
            : ''
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="p-2 sm:p-2.5 rounded-xl bg-accent/15 text-accent border border-accent/30 shrink-0">
            {icon}
          </div>
          {trend && (
            <span
              className="text-[11px] px-2.5 py-1 rounded-full font-semibold bg-surface-subtle text-ink-primary border border-hairline-strong font-mono inline-flex items-center gap-1 shrink-0"
              aria-label={`Trend: ${trend.value}`}
            >
              {trend.isPositive !== false ? (
                <TrendingUp className="w-3 h-3 text-status-positive" aria-hidden="true" />
              ) : (
                <TrendingDown className="w-3 h-3 text-status-negative" aria-hidden="true" />
              )}
              <span>{trend.value}</span>
            </span>
          )}
        </div>

        <div className="mt-4">
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink-primary font-display tabular-nums flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span>{value}</span>
            {sublabel && (
              <span className="text-[11px] sm:text-xs font-mono font-medium text-ink-muted">
                {sublabel}
              </span>
            )}
          </div>
          <div className="text-[10px] sm:text-[11px] font-mono font-semibold text-accent mt-1.5 uppercase tracking-[0.12em]">
            {label}
          </div>
        </div>

        {progress !== undefined && (
          <div className="mt-3">
            <div
              role="progressbar"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${label} progress: ${Math.round(progress)}%`}
              className="w-full bg-surface-subtle rounded-full h-1.5 overflow-hidden border border-hairline"
            >
              <div
                className="bg-accent h-1.5 rounded-full transition-all duration-500 ease-expo"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      onPointerMove={spotlight.onPointerMove}
      aria-label={accessibleLabel}
      className={`tactile-card p-4 sm:p-5 ${
        onClick
          ? 'cursor-pointer hover:border-accent/45 hover:-translate-y-0.5 active:scale-[0.985] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-canvas select-none'
          : ''
      } ${glow ? 'card-glow border-accent/40' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className={`p-2 sm:p-2.5 rounded-xl border shrink-0 ${iconBg}`}>
          {icon}
        </div>
        {trend && (
          <span
            className={`text-[11px] px-2.5 py-1 rounded-full font-mono font-medium inline-flex items-center gap-1 shrink-0 border ${
              trend.isPositive !== false
                ? 'bg-status-positive/10 text-status-positive border-status-positive/25'
                : 'bg-status-negative/10 text-status-negative border-status-negative/25'
            }`}
            aria-label={`Trend: ${trend.value}`}
          >
            {trend.isPositive !== false ? (
              <TrendingUp className="w-3 h-3" aria-hidden="true" />
            ) : (
              <TrendingDown className="w-3 h-3" aria-hidden="true" />
            )}
            <span>{trend.value}</span>
          </span>
        )}
      </div>

      <div className="mt-4">
        <div className="text-xl sm:text-2xl xl:text-3xl font-extrabold tracking-tight text-ink-primary font-display tabular-nums flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
          <span className="whitespace-nowrap">{value}</span>
          {sublabel && (
            <span className="text-[11px] sm:text-xs font-normal text-ink-muted font-mono shrink-0">
              {sublabel}
            </span>
          )}
        </div>
        <div className="text-[10px] sm:text-[11px] font-mono font-medium text-ink-muted mt-1.5 uppercase tracking-[0.1em] truncate">
          {label}
        </div>
      </div>

      {progress !== undefined && (
        <div className="mt-3">
          <div
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${label} progress: ${Math.round(progress)}%`}
            className="w-full bg-surface-subtle rounded-full h-1.5 overflow-hidden border border-hairline"
          >
            <div
              className="bg-accent h-1.5 rounded-full transition-all duration-500 ease-expo"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
