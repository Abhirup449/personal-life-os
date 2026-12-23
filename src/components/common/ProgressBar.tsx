import React from 'react';

interface ProgressBarProps {
  value: number; // 0 to 100
  color?: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  color = 'bg-accent',
  size = 'md',
  showLabel = false,
  className = '',
}) => {
  const clamped = Math.max(0, Math.min(100, isNaN(value) ? 0 : Math.round(value)));

  const heightClass = {
    sm: 'h-1.5',
    md: 'h-2',
    lg: 'h-2.5',
  }[size];

  return (
    <div className={`w-full ${className}`}>
      {showLabel && (
        <div className="flex justify-between items-center text-xs text-ink-muted mb-1.5 font-mono">
          <span>Progress</span>
          <span className="text-ink-primary font-semibold tabular-nums">{clamped}%</span>
        </div>
      )}
      <div className={`w-full bg-surface-subtle rounded-full overflow-hidden border border-hairline ${heightClass}`}>
        <div
          className={`${heightClass} rounded-full transition-[width] duration-500 ease-expo ${color}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
};
