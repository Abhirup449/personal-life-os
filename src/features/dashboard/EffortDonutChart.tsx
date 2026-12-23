import React from 'react';
import { formatMinutesToHours } from '../../lib/calculations/sleep';

interface EffortDonutChartProps {
  studyMinutes: number;
  workoutMinutes: number;
  readingMinutes: number;
  negativeMinutes: number;
}

export const EffortDonutChart: React.FC<EffortDonutChartProps> = ({
  studyMinutes,
  workoutMinutes,
  readingMinutes,
  negativeMinutes,
}) => {
  const total = studyMinutes + workoutMinutes + readingMinutes + negativeMinutes;
  const safeTotal = total > 0 ? total : 1;

  const studyPct = Math.round((studyMinutes / safeTotal) * 100);
  const workoutPct = Math.round((workoutMinutes / safeTotal) * 100);
  const readingPct = Math.round((readingMinutes / safeTotal) * 100);
  const negativePct = Math.max(0, 100 - studyPct - workoutPct - readingPct);

  const size = 152;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const studyDash = (studyMinutes / safeTotal) * circumference;
  const workoutDash = (workoutMinutes / safeTotal) * circumference;
  const readingDash = (readingMinutes / safeTotal) * circumference;
  const negativeDash = (negativeMinutes / safeTotal) * circumference;

  let currentOffset = 0;
  const studyOffset = currentOffset;
  currentOffset -= studyDash;
  const workoutOffset = currentOffset;
  currentOffset -= workoutDash;
  const readingOffset = currentOffset;
  currentOffset -= readingDash;
  const negativeOffset = currentOffset;

  const rows = [
    {
      label: 'Deep Work & Study',
      minutes: studyMinutes,
      pct: studyPct,
      color: '#38BDF8',
      negative: false,
    },
    {
      label: 'Fitness & Workouts',
      minutes: workoutMinutes,
      pct: workoutPct,
      color: '#34D399',
      negative: false,
    },
    {
      label: 'Reading & Books',
      minutes: readingMinutes,
      pct: readingPct,
      color: '#94A3B8',
      negative: false,
    },
    {
      label: 'Entertainment / Vices',
      minutes: negativeMinutes,
      pct: negativePct,
      color: '#FB7185',
      negative: true,
    },
  ];

  return (
    <div className="space-y-4 w-full">
      {/* Donut Circle */}
      <div className="relative flex items-center justify-center py-1">
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="var(--border-strong)"
            strokeWidth={strokeWidth}
          />
          {studyMinutes > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#38BDF8"
              strokeWidth={strokeWidth}
              strokeDasharray={`${studyDash} ${circumference}`}
              strokeDashoffset={studyOffset}
              strokeLinecap="round"
              className="transition-all duration-700 ease-expo"
            />
          )}
          {workoutMinutes > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#34D399"
              strokeWidth={strokeWidth}
              strokeDasharray={`${workoutDash} ${circumference}`}
              strokeDashoffset={workoutOffset}
              strokeLinecap="round"
              className="transition-all duration-700 ease-expo"
            />
          )}
          {readingMinutes > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#94A3B8"
              strokeWidth={strokeWidth}
              strokeDasharray={`${readingDash} ${circumference}`}
              strokeDashoffset={readingOffset}
              strokeLinecap="round"
              className="transition-all duration-700 ease-expo"
            />
          )}
          {negativeMinutes > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#FB7185"
              strokeWidth={strokeWidth}
              strokeDasharray={`${negativeDash} ${circumference}`}
              strokeDashoffset={negativeOffset}
              strokeLinecap="round"
              className="transition-all duration-700 ease-expo"
            />
          )}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-xl font-extrabold text-ink-primary font-mono tabular-nums tracking-tight">
            {formatMinutesToHours(total)}
          </span>
          <span className="text-[10px] uppercase font-mono text-ink-muted tracking-[0.14em] mt-0.5">
            Allocated
          </span>
        </div>
      </div>

      {/* Hairline Legend Table */}
      <div className="divide-y divide-hairline">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between text-xs py-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: row.color }}
              />
              <span className="text-ink-body font-medium truncate">{row.label}</span>
            </div>
            <div className="font-mono text-xs flex items-center gap-2.5 tabular-nums shrink-0">
              <span className="text-ink-muted">
                {row.negative && row.minutes > 0
                  ? `-${formatMinutesToHours(row.minutes)}`
                  : row.minutes > 0
                  ? formatMinutesToHours(row.minutes)
                  : '0m'}
              </span>
              <span className="font-semibold text-ink-primary w-8 text-right">{row.pct}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
