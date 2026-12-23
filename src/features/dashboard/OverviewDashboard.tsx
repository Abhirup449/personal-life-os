import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  ArrowRight,
  Target,
  History,
  ShieldCheck,
  Smartphone,
  GraduationCap,
} from 'lucide-react';
import { AppData } from '../../types';
import { NavTab } from '../../components/layout/Sidebar';
import { ProgressBar } from '../../components/common/ProgressBar';
import { SectionHeader } from '../../components/common/SectionHeader';
import { SpotlightSurface } from '../../components/common/SpotlightSurface';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { WeeklyActivityChart } from './WeeklyActivityChart';
import { FocusControlBar } from './FocusControlBar';
import { EffortDonutChart } from './EffortDonutChart';
import { CircadianSleepDial } from './CircadianSleepDial';
import { HabitStreakMatrix } from './HabitStreakMatrix';
import { QuickLogCapsule } from './QuickLogCapsule';
import { WorkoutLoadIndicator } from './WorkoutLoadIndicator';
import { ReadingKnowledgeLedger } from './ReadingKnowledgeLedger';
import { getTodayDateString, getDateRangePresets, formatDisplayDate } from '../../lib/dates/dateUtils';
import { calculateAnalyticsSummary } from '../../lib/calculations/analytics';
import { isHabitScheduledForDate, isHabitCompletedOnDate } from '../../lib/calculations/habits';

interface OverviewDashboardProps {
  data: AppData;
  onNavigate: (tab: NavTab, targetId?: string) => void;
  onToggleHabit: (habitId: string) => void;
  onOpenQuickAdd: () => void;
  onOpenScreenTime?: () => void;
  onPopulatePastDays?: () => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  data,
  onNavigate,
  onToggleHabit,
  onOpenQuickAdd,
  onOpenScreenTime,
  onPopulatePastDays,
}) => {
  const todayStr = getTodayDateString();

  const [trendRange, setTrendRange] = useState<'7d' | '30d' | '90d'>('7d');
  const [activeHeaderView, setActiveHeaderView] = useState<'day' | 'week' | 'month' | 'year'>('day');
  const [populatedSuccess, setPopulatedSuccess] = useState(false);

  const handlePopulateData = () => {
    if (onPopulatePastDays) {
      onPopulatePastDays();
      setPopulatedSuccess(true);
      setTimeout(() => setPopulatedSuccess(false), 2500);
    }
  };

  const handleSelectHeaderView = (view: 'day' | 'week' | 'month' | 'year') => {
    setActiveHeaderView(view);
    if (view === 'day' || view === 'week') {
      setTrendRange('7d');
    } else if (view === 'month') {
      setTrendRange('30d');
    } else if (view === 'year') {
      setTrendRange('90d');
    }
  };

  const todayLog = data.dailyLogs.find((l) => l.date === todayStr);
  const latestLog = todayLog || data.dailyLogs[0];

  const trendRangeDates = useMemo(() => {
    return getDateRangePresets(trendRange, todayStr);
  }, [trendRange, todayStr]);

  const { summary: trendSummary, chartData: trendChartData } = useMemo(() => {
    return calculateAnalyticsSummary(data, trendRangeDates.start, trendRangeDates.end);
  }, [data, trendRangeDates]);

  const weekRange = useMemo(() => getDateRangePresets('7d', todayStr), [todayStr]);
  const { summary: weekSummary } = useMemo(() => {
    return calculateAnalyticsSummary(data, weekRange.start, weekRange.end);
  }, [data, weekRange]);

  const scheduledToday = data.habits.filter(
    (h) => h.active && isHabitScheduledForDate(h, todayStr)
  );
  const completedToday = scheduledToday.filter((h) =>
    isHabitCompletedOnDate(h.id, todayStr, data.habitCompletions)
  );

  const currentBook = data.books.find((b) => b.status === 'Reading') || data.books[0];

  const activeGoals = data.goals
    .filter((g) => g.status === 'In Progress')
    .slice(0, 3);

  const studyTopics = data.studyTopics || [];
  const studyOverallPct = useMemo(() => {
    if (studyTopics.length === 0) return 0;
    return Math.round(
      studyTopics.reduce((acc, t) => acc + (t.completionPercentage || 0), 0) / studyTopics.length
    );
  }, [studyTopics]);

  const coreStarred = useMemo(() => studyTopics.filter((t) => t.isStarred), [studyTopics]);
  const coreStarredPct = useMemo(() => {
    if (coreStarred.length === 0) return 0;
    return Math.round(
      coreStarred.reduce((acc, t) => acc + (t.completionPercentage || 0), 0) / coreStarred.length
    );
  }, [coreStarred]);

  // Resolve live percentages for key NDT topics with exact match priority
  const getTopicPct = (codes: string[], fallback: number) => {
    const normalized = codes.map((c) => c.toLowerCase());
    const found = studyTopics.find(
      (t) =>
        normalized.includes(t.code.toLowerCase()) ||
        normalized.includes(t.shortName.toLowerCase())
    );
    return found ? Math.round(found.completionPercentage || 0) : fallback;
  };

  const sntPct = getTopicPct(['SNT-TC-1A', 'SMT-TC 1A'], 90);
  const cp189Pct = getTopicPct(['CP-189', 'CP 189'], 45);
  const mtPct = getTopicPct(['MT'], 100);

  const recentKnowledge = [...data.knowledgeEntries]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4);

  const totalActivityMin =
    weekSummary.totalStudyMinutes +
    weekSummary.totalWorkoutMinutes +
    weekSummary.totalReadingMinutes;

  const workoutCount7d = trendChartData.filter((d) => (d.workoutMinutes || 0) > 0).length;

  const screenTimeMin = todayLog?.totalScreenTimeMinutes || 255;

  return (
    <div className="space-y-8 min-w-0">
      {/* 1. Kinetic Editorial Command Hero */}
      <section className="space-y-5 animate-kinetic-in">
        <SectionHeader
          size="hero"
          index="01"
          eyebrow={formatDisplayDate(todayStr)}
          title="Executive Telemetry"
          subtitle="Unified daily focus, circadian sleep, physical conditioning, and knowledge retention calibrated against your 7-day moving baseline."
          badge={
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-status-positive/10 border border-status-positive/25 text-status-positive">
              <span className="w-1.5 h-1.5 rounded-full bg-status-positive animate-telemetry-pulse" />
              <ShieldCheck className="w-3 h-3" />
              <span>SYSTEM NOMINAL</span>
            </span>
          }
          actions={
            <div className="flex items-center gap-2 flex-wrap">
              <FocusControlBar
                activeView={activeHeaderView}
                onSelectView={handleSelectHeaderView}
              />
            </div>
          }
        />

        {/* Telemetry Status & Quick Controls Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            {onOpenScreenTime && (
              <button
                type="button"
                onClick={onOpenScreenTime}
                aria-label="Inspect Auto-Synced Screen Time Telemetry"
                className="min-h-[36px] px-3 rounded-full text-[11px] font-mono font-medium bg-accent-soft border border-accent-border text-accent hover:brightness-110 transition-all inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>
                  SCREEN TIME: {Math.floor(screenTimeMin / 60)}h {screenTimeMin % 60}m (AUTO-SYNCED)
                </span>
              </button>
            )}
            <span className="min-h-[36px] px-3 rounded-full text-[11px] font-mono font-medium bg-surface-elevated border border-hairline text-ink-muted inline-flex items-center tabular-nums">
              {completedToday.length}/{scheduledToday.length} PROTOCOLS LOGGED
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap self-end md:self-auto">
            {onPopulatePastDays && (
              <button
                type="button"
                onClick={handlePopulateData}
                aria-label="Populate realistic sample telemetry for past days"
                className={`min-h-[38px] px-3.5 rounded-xl border font-medium text-xs flex items-center gap-1.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  populatedSuccess
                    ? 'bg-status-positive/15 border-status-positive/40 text-status-positive font-semibold'
                    : 'bg-surface-elevated border-hairline hover:border-accent/45 text-ink-body hover:text-ink-primary'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-accent" />
                <span>{populatedSuccess ? 'Telemetry Populated' : 'Add Past Days'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('history')}
              aria-label="Review historical timeline"
              className="min-h-[38px] px-3.5 rounded-xl bg-surface-elevated border border-hairline hover:border-hairline-strong text-ink-muted hover:text-ink-primary font-medium text-xs flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <History className="w-3.5 h-3.5" />
              <span>Audit History</span>
            </button>
          </div>
        </div>

        {/* Quick-Log Strip */}
        <QuickLogCapsule
          onOpenQuickAdd={onOpenQuickAdd}
          onNavigateDailyLog={() => onNavigate('daily-log')}
          onNavigateFitness={() => onNavigate('fitness')}
          onNavigateHabits={() => onNavigate('goals-habits')}
          onOpenScreenTime={onOpenScreenTime}
          hasLoggedToday={!!todayLog}
        />
      </section>

      {/* 2. Asymmetric Bento Row 1: Activity Trends (8 Cols) + Training Stimulus (4 Cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <SpotlightSurface className="lg:col-span-8 min-w-0 p-5 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-hairline gap-3">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
                Baseline Telemetry
              </span>
              <div className="flex items-center gap-2 mt-0.5">
                <h3 className="text-sm font-semibold text-ink-primary tracking-tight">
                  Productivity &amp; Activity Trends
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-accent-soft border border-accent-border text-accent">
                  {trendRange === '7d' ? '7 Days' : trendRange === '30d' ? '30 Days' : '3 Months'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap self-end sm:self-auto">
              <SegmentedControl
                ariaLabel="Trend Time Horizon Selector"
                roleType="radiogroup"
                size="sm"
                value={trendRange}
                onChange={setTrendRange}
                options={[
                  { id: '7d', label: '7D' },
                  { id: '30d', label: '30D' },
                  { id: '90d', label: '90D' },
                ]}
              />

              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                aria-label="View detailed analytics breakdown"
                className="min-h-[38px] px-3 rounded-xl text-xs font-medium text-ink-muted hover:text-ink-primary hover:bg-surface-subtle transition-colors flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span>Analytics</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="py-3">
            <WeeklyActivityChart data={trendChartData} />
          </div>

          <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-accent" />
              <span>7-day moving average smooths daily variance</span>
            </span>
            <span className="font-mono text-ink-primary tabular-nums">
              {Math.round(trendSummary.totalStudyMinutes / 60)}h study •{' '}
              {trendSummary.totalWorkoutMinutes}m workout
            </span>
          </div>
        </SpotlightSurface>

        <div className="lg:col-span-4 min-w-0">
          <WorkoutLoadIndicator
            todayWorkoutMinutes={todayLog?.workoutDurationMinutes || 0}
            weekWorkoutMinutes={weekSummary.totalWorkoutMinutes}
            workoutCount7d={workoutCount7d}
            onNavigate={() => onNavigate('fitness')}
          />
        </div>
      </section>

      {/* 3. Asymmetric Bento Row 2: Circadian Dial (4 Cols) + Habit Matrix (8 Cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch scroll-reveal">
        <div className="lg:col-span-4 min-w-0">
          <CircadianSleepDial
            sleepDurationMinutes={
              todayLog?.sleepDurationMinutes || latestLog?.sleepDurationMinutes || 465
            }
            sleepQuality={todayLog?.sleepQuality || latestLog?.sleepQuality || 8}
            bedTime={todayLog?.bedtime || '23:15'}
            wakeTime={todayLog?.wakeTime || '07:00'}
            onNavigate={() => onNavigate('daily-log')}
          />
        </div>

        <div className="lg:col-span-8 min-w-0">
          <HabitStreakMatrix
            todayStr={todayStr}
            habits={data.habits}
            completions={data.habitCompletions}
            onToggleHabit={onToggleHabit}
            onOpenHabitsModule={() => onNavigate('goals-habits')}
            onAddNewHabit={onOpenQuickAdd}
          />
        </div>
      </section>

      {/* 4. Asymmetric Bento Row 3: Reading & Knowledge Ledger (8 Cols) + Effort Distribution (4 Cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch scroll-reveal">
        <div className="lg:col-span-8 min-w-0">
          <ReadingKnowledgeLedger
            currentBook={currentBook}
            recentKnowledge={recentKnowledge}
            onNavigateReading={(bookId) => onNavigate('reading', bookId)}
            onNavigateKnowledge={(entryId) => onNavigate('knowledge', entryId)}
          />
        </div>

        <SpotlightSurface className="lg:col-span-4 min-w-0 p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3.5 border-b border-hairline">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
                7-Day Balance
              </span>
              <h3 className="text-sm font-semibold text-ink-primary tracking-tight mt-0.5">
                Effort Distribution
              </h3>
            </div>
            <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-surface-subtle border border-hairline text-accent font-semibold tabular-nums">
              {Math.round(totalActivityMin / 60)} hrs
            </span>
          </div>

          <div className="py-3 flex items-center justify-center flex-1">
            <EffortDonutChart
              studyMinutes={weekSummary.totalStudyMinutes}
              workoutMinutes={weekSummary.totalWorkoutMinutes}
              readingMinutes={weekSummary.totalReadingMinutes}
              negativeMinutes={weekSummary.totalNegativeMinutes}
            />
          </div>

          <div className="pt-3 border-t border-hairline flex items-center justify-between text-[11px] text-ink-muted">
            <span>Balanced output index</span>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-accent hover:underline font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
            >
              Full Breakdown
            </button>
          </div>
        </SpotlightSurface>
      </section>

      {/* 5. Editorial Index: Strategic Objectives (Hairline 3-Column Split) */}
      <section className="space-y-4 scroll-reveal">
        <div className="flex items-end justify-between gap-4">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
              02 / Strategic Objectives
            </span>
            <h3 className="text-lg font-bold text-ink-primary tracking-tight mt-0.5 flex items-center gap-2">
              <Target className="w-4 h-4 text-accent" />
              <span>Active Milestones</span>
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('goals-habits')}
            aria-label="View all strategic objectives"
            className="min-h-[38px] px-3 rounded-xl text-xs font-medium text-ink-muted hover:text-ink-primary hover:bg-surface-subtle transition-colors flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span>All Goals</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <SpotlightSurface className="overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-hairline">
            {activeGoals.length === 0 ? (
              <div className="col-span-3 p-8 text-center text-xs text-ink-muted">
                No active goals in progress.
              </div>
            ) : (
              activeGoals.map((goal, idx) => (
                <div
                  key={goal.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onNavigate('goals-habits', goal.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onNavigate('goals-habits', goal.id);
                    }
                  }}
                  aria-label={`Goal: ${goal.title}, ${goal.priority} priority, ${goal.progressPercentage}% complete`}
                  className="p-5 hover:bg-surface-subtle/40 transition-colors cursor-pointer group/goal flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-[10px] text-ink-faint">
                        0{idx + 1} / {goal.category.toUpperCase()}
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                          goal.priority === 'Critical'
                            ? 'border-status-negative/30 bg-status-negative/10 text-status-negative'
                            : 'border-accent-border bg-accent-soft text-accent'
                        }`}
                      >
                        {goal.priority}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-ink-primary group-hover/goal:text-accent transition-colors line-clamp-2">
                      {goal.title}
                    </h4>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-ink-muted">
                      <span>Completion</span>
                      <span className="font-mono font-semibold text-ink-primary tabular-nums">
                        {goal.progressPercentage}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-subtle border border-hairline rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent transition-[width] duration-500 ease-expo rounded-full"
                        style={{ width: `${goal.progressPercentage}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-ink-faint pt-1">
                      <span>Target {goal.targetDate}</span>
                      <span>
                        {goal.milestones.filter((m) => m.completed).length}/{goal.milestones.length}{' '}
                        steps
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </SpotlightSurface>
      </section>

      {/* 6. Editorial Index: NDT Certification Study Curriculum */}
      <section className="space-y-4 scroll-reveal">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
              03 / Certification Curriculum
            </span>
            <div className="flex items-center gap-2.5 mt-0.5">
              <h3 className="text-lg font-bold text-ink-primary tracking-tight flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-accent" />
                <span>NDT Study Progress</span>
              </h3>
              <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-accent-soft border border-accent-border text-accent tabular-nums">
                {studyOverallPct}% Avg
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('study')}
            aria-label="Open NDT Study Tracker"
            className="min-h-[38px] px-3.5 rounded-xl bg-surface-elevated border border-hairline-strong hover:border-accent/50 text-ink-primary hover:text-accent transition-all text-xs font-semibold flex items-center gap-1.5 self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span>Open Study Tracker</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <SpotlightSurface className="overflow-hidden">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-hairline">
            <div className="p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-ink-muted">SNT-TC-1A</span>
                <span className="text-accent font-bold tabular-nums">{sntPct}%</span>
              </div>
              <ProgressBar value={sntPct} color="bg-accent" size="sm" />
              <span className="text-[11px] text-ink-faint block">Section A • Qualification</span>
            </div>

            <div className="p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-ink-muted">CP-189</span>
                <span className="text-status-warning font-bold tabular-nums">{cp189Pct}%</span>
              </div>
              <ProgressBar value={cp189Pct} color="bg-status-warning" size="sm" />
              <span className="text-[11px] text-ink-faint block">Section A • Standard</span>
            </div>

            <div className="p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-ink-muted">MT (Magnetic)</span>
                <span className="text-status-positive font-bold tabular-nums">{mtPct}%</span>
              </div>
              <ProgressBar value={mtPct} color="bg-status-positive" size="sm" />
              <span className="text-[11px] text-status-positive block">
                {mtPct >= 100 ? 'Mastered' : 'Section B • Method'}
              </span>
            </div>

            <div className="p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-ink-muted">Core Priority (*)</span>
                <span className="text-ink-primary font-bold tabular-nums">{coreStarredPct}%</span>
              </div>
              <ProgressBar value={coreStarredPct} color="bg-accent" size="sm" />
              <span className="text-[11px] text-ink-faint block">
                {coreStarred.length} Priority Topics
              </span>
            </div>
          </div>
        </SpotlightSurface>
      </section>
    </div>
  );
};
