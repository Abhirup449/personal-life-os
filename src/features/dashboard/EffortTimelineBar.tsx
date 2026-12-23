import React, { useState } from 'react';
import { Clock } from 'lucide-react';
import { SpotlightSurface } from '../../components/common/SpotlightSurface';

interface TimelineBlock {
  id: string;
  title: string;
  category: 'focus' | 'workout' | 'reading' | 'entertainment';
  startHour: number;
  durationHours: number;
  color: string;
  bgClass: string;
  textClass: string;
}

interface EffortTimelineBarProps {
  studyMinutes?: number;
  workoutMinutes?: number;
  readingMinutes?: number;
  negativeMinutes?: number;
}

export const EffortTimelineBar: React.FC<EffortTimelineBarProps> = ({
  studyMinutes = 180,
  workoutMinutes = 60,
  readingMinutes = 45,
  negativeMinutes = 30,
}) => {
  const [hoveredBlock, setHoveredBlock] = useState<TimelineBlock | null>(null);

  const windowStart = 6;
  const windowEnd = 22;
  const totalHours = windowEnd - windowStart;

  const studyH = Math.max(0.5, Math.min(6, (studyMinutes || 180) / 60));
  const workoutH = Math.max(0.5, Math.min(2.5, (workoutMinutes || 60) / 60));
  const readingH = Math.max(0.5, Math.min(2, (readingMinutes || 45) / 60));
  const negH = Math.max(0.5, Math.min(2, (negativeMinutes || 30) / 60));

  const blocks: TimelineBlock[] = [
    {
      id: 'workout-1',
      title: 'Morning Conditioning',
      category: 'workout',
      startHour: 7.25,
      durationHours: workoutH,
      color: '#34D399',
      bgClass: 'bg-status-positive',
      textClass: 'text-[#09090B]',
    },
    {
      id: 'focus-1',
      title: 'Deep Focus & Architecture',
      category: 'focus',
      startHour: 9.0,
      durationHours: Math.min(3.5, studyH * 0.65),
      color: '#38BDF8',
      bgClass: 'bg-accent',
      textClass: 'text-accent-contrast',
    },
    {
      id: 'focus-2',
      title: 'System Execution',
      category: 'focus',
      startHour: 13.5,
      durationHours: Math.min(2.5, studyH * 0.35 + 0.5),
      color: '#38BDF8',
      bgClass: 'bg-accent',
      textClass: 'text-accent-contrast',
    },
    {
      id: 'reading-1',
      title: 'Deep Reading & Synthesis',
      category: 'reading',
      startHour: 17.0,
      durationHours: readingH,
      color: '#94A3B8',
      bgClass: 'bg-slate-400',
      textClass: 'text-[#09090B]',
    },
    {
      id: 'entertainment-1',
      title: 'Evening Leisure',
      category: 'entertainment',
      startHour: 19.5,
      durationHours: negH,
      color: '#FB7185',
      bgClass: 'bg-status-negative',
      textClass: 'text-white',
    },
  ];

  const now = new Date();
  const currentHour = now.getHours() + now.getMinutes() / 60;
  const clampedNow = Math.max(windowStart, Math.min(windowEnd, currentHour));
  const nowPercent = ((clampedNow - windowStart) / totalHours) * 100;
  const hoursMarks = [6, 8, 10, 12, 14, 16, 18, 20, 22];

  const formatHourString = (hourNum: number) => {
    const h = Math.floor(hourNum);
    const m = Math.round((hourNum - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  return (
    <SpotlightSurface className="p-4 sm:p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-hairline">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-accent" />
          <h3 className="text-xs sm:text-sm font-semibold text-ink-primary tracking-tight">
            Today&apos;s Focus &amp; Effort Timeline
          </h3>
          <span className="text-[11px] text-ink-muted font-mono hidden md:inline">
            (06:00 – 22:00)
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px] flex-wrap font-medium text-ink-muted">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-accent" />
            <span>Deep Work</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-status-positive" />
            <span>Workout</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-slate-400" />
            <span>Reading</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-status-negative" />
            <span>Leisure</span>
          </span>
        </div>
      </div>

      <div className="relative pt-1 pb-5">
        <div className="relative h-10 w-full bg-surface-canvas rounded-xl border border-hairline overflow-hidden">
          {hoursMarks.map((hr) => {
            const leftPct = ((hr - windowStart) / totalHours) * 100;
            return (
              <div
                key={`grid-${hr}`}
                className="absolute top-0 bottom-0 border-l border-hairline pointer-events-none"
                style={{ left: `${leftPct}%` }}
              />
            );
          })}

          {blocks.map((block) => {
            const leftPct = ((block.startHour - windowStart) / totalHours) * 100;
            const widthPct = (block.durationHours / totalHours) * 100;

            return (
              <div
                key={block.id}
                onMouseEnter={() => setHoveredBlock(block)}
                onMouseLeave={() => setHoveredBlock(null)}
                className={`absolute top-1 bottom-1 rounded-lg ${block.bgClass} transition-transform duration-150 hover:scale-[1.02] hover:z-10 cursor-pointer flex items-center px-2 overflow-hidden select-none`}
                style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
              >
                <span className={`text-[10px] font-bold ${block.textClass} truncate tracking-tight`}>
                  {block.title.split(' ')[0]}
                </span>
              </div>
            );
          })}

          <div
            className="absolute top-0 bottom-0 w-0.5 bg-ink-primary z-20 pointer-events-none"
            style={{ left: `${nowPercent}%` }}
          >
            <div className="absolute -top-1 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-ink-primary ring-2 ring-accent" />
          </div>
        </div>

        <div className="relative w-full h-4 mt-2">
          {hoursMarks.map((hr) => {
            const leftPct = ((hr - windowStart) / totalHours) * 100;
            return (
              <div
                key={`label-${hr}`}
                className="absolute text-[10px] font-mono text-ink-faint -translate-x-1/2 select-none"
                style={{ left: `${leftPct}%` }}
              >
                {String(hr).padStart(2, '0')}:00
              </div>
            );
          })}
        </div>

        {hoveredBlock && (
          <div className="mt-2 p-2.5 rounded-xl bg-surface-subtle border border-hairline text-xs flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: hoveredBlock.color }}
              />
              <span className="font-semibold text-ink-primary">{hoveredBlock.title}</span>
            </div>
            <div className="font-mono text-ink-muted text-[11px] flex items-center gap-3 tabular-nums">
              <span>
                {formatHourString(hoveredBlock.startHour)} –{' '}
                {formatHourString(hoveredBlock.startHour + hoveredBlock.durationHours)}
              </span>
              <span className="text-ink-primary font-semibold">
                {Math.round(hoveredBlock.durationHours * 60)}m
              </span>
            </div>
          </div>
        )}
      </div>
    </SpotlightSurface>
  );
};
