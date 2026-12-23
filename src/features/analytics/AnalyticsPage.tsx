import React, { useState, useMemo } from 'react';
import {
  Moon,
  Brain,
  Dumbbell,
  Flame,
  Scale,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { AppData } from '../../types';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { StatCard } from '../../components/common/StatCard';
import { SectionHeader } from '../../components/common/SectionHeader';
import { SpotlightSurface } from '../../components/common/SpotlightSurface';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { getTodayDateString, getDateRangePresets, formatDisplayDate } from '../../lib/dates/dateUtils';
import { calculateAnalyticsSummary } from '../../lib/calculations/analytics';
import { formatMinutesToHours } from '../../lib/calculations/sleep';

interface AnalyticsPageProps {
  data: AppData;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({ data }) => {
  const todayStr = getTodayDateString();
  const [rangePreset, setRangePreset] = useState<'7d' | '30d' | '90d' | 'month' | 'year' | 'custom'>(
    data.settings.defaultAnalyticsRange || '30d'
  );

  const initialRange = getDateRangePresets('30d', todayStr);
  const [customStart, setCustomStart] = useState<string>(initialRange.start);
  const [customEnd, setCustomEnd] = useState<string>(initialRange.end);

  const activeRange = useMemo(() => {
    if (rangePreset === 'custom') {
      return { start: customStart, end: customEnd };
    }
    return getDateRangePresets(rangePreset, todayStr);
  }, [rangePreset, customStart, customEnd, todayStr]);

  const { summary, chartData, habitStats, weightTrend } = useMemo(() => {
    return calculateAnalyticsSummary(data, activeRange.start, activeRange.end);
  }, [data, activeRange]);

  const CustomChartTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-surface-elevated/95 border border-hairline-strong p-3 rounded-xl shadow-2xl backdrop-blur-md text-xs space-y-1.5">
          <div className="font-semibold text-ink-primary border-b border-hairline pb-1 mb-1">
            {label}
          </div>
          {payload.map((entry: any, index: number) => (
            <div key={`entry-${index}`} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-ink-muted">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span>{entry.name}</span>
              </span>
              <span className="font-mono font-medium text-ink-primary tabular-nums">
                {entry.dataKey === 'totalNegativeMinutes' && entry.value > 0
                  ? `-${entry.value} ${entry.unit || ''}`
                  : `${entry.value} ${entry.unit || ''}`}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8 animate-kinetic-in">
      <SectionHeader
        index="04"
        eyebrow="Performance Science"
        title="Systems Analytics"
        subtitle={`${formatDisplayDate(activeRange.start)} — ${formatDisplayDate(activeRange.end)} (${summary.totalDaysInRange} days)`}
        actions={
          <SegmentedControl
            ariaLabel="Analytics Date Range"
            size="sm"
            value={rangePreset}
            onChange={setRangePreset}
            options={[
              { id: '7d', label: '7D' },
              { id: '30d', label: '30D' },
              { id: '90d', label: '3M' },
              { id: 'month', label: 'Month' },
              { id: 'year', label: 'Year' },
              { id: 'custom', label: 'Custom' },
            ]}
          />
        }
      />

      {rangePreset === 'custom' && (
        <SpotlightSurface className="p-4 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-mono text-ink-muted uppercase text-[11px]">From</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-1.5 text-xs text-ink-primary font-mono focus:outline-none focus:border-accent"
            />
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-mono text-ink-muted uppercase text-[11px]">To</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-1.5 text-xs text-ink-primary font-mono focus:outline-none focus:border-accent"
            />
          </div>
        </SpotlightSurface>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          label="Avg Sleep Duration"
          value={summary.averageSleepDurationFormatted}
          sublabel={`${summary.loggedDaysCount} days`}
          icon={<Moon className="w-4 h-4 text-accent" />}
          iconBg="bg-accent-soft text-accent border-accent-border"
        />

        <StatCard
          label="Total Study & Focus"
          value={`${Math.round(summary.totalStudyMinutes / 60)}h`}
          sublabel={`${summary.totalStudyMinutes}m`}
          icon={<Brain className="w-4 h-4 text-accent" />}
          iconBg="bg-accent-soft text-accent border-accent-border"
        />

        <StatCard
          label="Workout Time"
          value={`${Math.round(summary.totalWorkoutMinutes / 60)}h`}
          sublabel={`${summary.totalWorkoutSessions} sessions`}
          icon={<Dumbbell className="w-4 h-4 text-status-positive" />}
          iconBg="bg-status-positive/10 text-status-positive border-status-positive/25"
        />

        <StatCard
          label="Habit Rate"
          value={`${summary.habitCompletionRate}%`}
          sublabel={`${summary.totalHabitsCompleted}/${summary.totalHabitsScheduled}`}
          icon={<Flame className="w-4 h-4 text-status-warning" />}
          iconBg="bg-status-warning/10 text-status-warning border-status-warning/25"
          progress={summary.habitCompletionRate}
        />

        <div className="col-span-2 md:col-span-2 lg:col-span-1">
          <StatCard
            hero
            label="7-Day Moving Avg"
            value={`${formatMinutesToHours(summary.current7DayMovingAverageMinutes)}/d`}
            sublabel={`${summary.current7DayMovingAverageMinutes}m pace`}
            icon={<TrendingUp className="w-4 h-4 text-accent" />}
          />
        </div>
      </div>

      {/* Hairline Secondary Metrics Strip */}
      <SpotlightSurface className="overflow-hidden">
        <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-hairline">
          <div className="p-4 text-center">
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-ink-muted">
              Logged Days
            </div>
            <div className="text-lg font-bold text-ink-primary font-mono tabular-nums mt-1">
              {summary.loggedDaysCount} / {summary.totalDaysInRange}
            </div>
          </div>

          <div className="p-4 text-center">
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-ink-muted">
              Pages Read
            </div>
            <div className="text-lg font-bold text-accent font-mono tabular-nums mt-1">
              {summary.totalPagesRead} p
            </div>
          </div>

          <div className="p-4 text-center">
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-ink-muted">
              Books Finished
            </div>
            <div className="text-lg font-bold text-status-positive font-mono tabular-nums mt-1">
              {summary.completedBooksCount}
            </div>
          </div>

          <div className="p-4 text-center">
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-status-negative">
              Leisure / Vices
            </div>
            <div className="text-lg font-bold text-status-negative font-mono tabular-nums mt-1">
              {formatMinutesToHours(summary.totalNegativeMinutes)}
            </div>
          </div>

          <div className="p-4 text-center col-span-2 sm:col-span-1">
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-ink-muted">
              Avg Day Rating
            </div>
            <div className="text-lg font-bold text-ink-primary font-mono tabular-nums mt-1">
              {summary.averageDayRating > 0 ? `${summary.averageDayRating} / 10` : '—'}
            </div>
          </div>
        </div>
      </SpotlightSurface>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 scroll-reveal">
        <SpotlightSurface className="p-5 space-y-4 min-w-0">
          <div className="flex items-center justify-between pb-3 border-b border-hairline">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
                Restorative Index
              </span>
              <h3 className="text-sm font-semibold text-ink-primary tracking-tight mt-0.5 flex items-center gap-2">
                <Moon className="w-4 h-4 text-accent" />
                <span>Sleep Duration Trend (Hours)</span>
              </h3>
            </div>
            <Badge variant="brand" size="sm">
              Avg {summary.averageSleepDurationFormatted}
            </Badge>
          </div>

          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="var(--text-faint)"
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  tickLine={false}
                />
                <YAxis
                  stroke="var(--text-faint)"
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  tickLine={false}
                  unit="h"
                  domain={[0, 12]}
                />
                <Tooltip content={<CustomChartTooltip />} />
                <Line
                  type="monotone"
                  dataKey="sleepHours"
                  name="Sleep"
                  unit="hrs"
                  stroke="#38BDF8"
                  strokeWidth={2.5}
                  dot={{ fill: '#38BDF8', r: 3 }}
                  activeDot={{ r: 5 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SpotlightSurface>

        <SpotlightSurface className="p-5 space-y-4 min-w-0">
          <div className="flex items-center justify-between pb-3 border-b border-hairline">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
                Allocation
              </span>
              <h3 className="text-sm font-semibold text-ink-primary tracking-tight mt-0.5 flex items-center gap-2">
                <Brain className="w-4 h-4 text-accent" />
                <span>Daily Effort Durations</span>
              </h3>
            </div>
            <Badge variant="brand" size="sm">
              7d MA: {formatMinutesToHours(summary.current7DayMovingAverageMinutes)}/d
            </Badge>
          </div>

          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="var(--text-faint)"
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  tickLine={false}
                />
                <YAxis
                  stroke="var(--text-faint)"
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  tickLine={false}
                  unit="m"
                />
                <Tooltip content={<CustomChartTooltip />} />
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ paddingBottom: 10, fontSize: 11, color: 'var(--text-muted)' }}
                />
                <Bar dataKey="studyMinutes" name="Study" unit="min" fill="#38BDF8" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="workoutMinutes" name="Workout" unit="min" fill="#34D399" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="readingMinutes" name="Reading" unit="min" fill="#94A3B8" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                <Bar
                  dataKey="totalNegativeMinutes"
                  name="Leisure"
                  unit="min"
                  fill="#FB7185"
                  radius={[3, 3, 0, 0]}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="movingAverage7d"
                  name="7-Day Moving Avg"
                  unit="min"
                  stroke="var(--text-primary)"
                  strokeWidth={2}
                  dot={{ fill: 'var(--text-primary)', r: 2 }}
                  activeDot={{ r: 5, fill: 'var(--text-primary)', stroke: '#38BDF8', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </SpotlightSurface>
      </div>

      {/* Habit Completion Ledger */}
      <SpotlightSurface className="p-5 space-y-4 scroll-reveal">
        <div className="flex items-center justify-between pb-3 border-b border-hairline">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
              Scheduled Adherence
            </span>
            <h3 className="text-sm font-semibold text-ink-primary tracking-tight mt-0.5 flex items-center gap-2">
              <Flame className="w-4 h-4 text-status-warning" />
              <span>Habit Completion Breakdown</span>
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-4">
          {habitStats.map((stat) => (
            <div
              key={stat.habitId}
              className="p-3.5 rounded-xl bg-surface-subtle/40 border border-hairline space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-primary">{stat.habitName}</span>
                <span className="text-xs font-mono font-bold text-accent tabular-nums">
                  {stat.rate}%
                </span>
              </div>
              <ProgressBar
                value={stat.rate}
                size="sm"
                color={stat.rate >= 80 ? 'bg-status-positive' : 'bg-accent'}
              />
              <div className="flex justify-between text-[11px] text-ink-muted font-mono">
                <span>{stat.category}</span>
                <span className="tabular-nums">
                  {stat.completedCount} / {stat.scheduledCount} scheduled days
                </span>
              </div>
            </div>
          ))}
        </div>
      </SpotlightSurface>

      {/* Bodyweight Trend */}
      {weightTrend.length > 0 && (
        <SpotlightSurface className="p-5 space-y-4 scroll-reveal">
          <div className="flex items-center justify-between pb-3 border-b border-hairline">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
                Anthropometrics
              </span>
              <h3 className="text-sm font-semibold text-ink-primary tracking-tight mt-0.5 flex items-center gap-2">
                <Scale className="w-4 h-4 text-status-positive" />
                <span>Body Composition Progression</span>
              </h3>
            </div>
          </div>

          <div className="w-full h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weightTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="var(--text-faint)"
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  tickLine={false}
                />
                <YAxis
                  stroke="var(--text-faint)"
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  tickLine={false}
                  unit="kg"
                  domain={['dataMin - 1', 'dataMax + 1']}
                />
                <Tooltip content={<CustomChartTooltip />} />
                <Line
                  type="monotone"
                  dataKey="weight"
                  name="Weight"
                  unit="kg"
                  stroke="#34D399"
                  strokeWidth={2.5}
                  dot={{ fill: '#34D399', r: 4 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SpotlightSurface>
      )}
    </div>
  );
};
