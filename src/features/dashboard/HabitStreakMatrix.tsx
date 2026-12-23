import React, { useMemo } from 'react';
import { Habit, HabitCompletion } from '../../types';
import {
  isHabitScheduledForDate,
  isHabitCompletedOnDate,
  calculateHabitStreak,
} from '../../lib/calculations/habits';
import { Flame, Plus, Check, ExternalLink } from 'lucide-react';
import { format, subDays, parseISO } from 'date-fns';
import { SpotlightSurface } from '../../components/common/SpotlightSurface';

interface HabitStreakMatrixProps {
  todayStr: string;
  habits: Habit[];
  completions: HabitCompletion[];
  onToggleHabit: (habitId: string) => void;
  onOpenHabitsModule: () => void;
  onAddNewHabit: () => void;
}

export const HabitStreakMatrix: React.FC<HabitStreakMatrixProps> = ({
  todayStr,
  habits,
  completions,
  onToggleHabit,
  onOpenHabitsModule,
  onAddNewHabit,
}) => {
  const past7Days = useMemo(() => {
    const today = parseISO(todayStr);
    const days: { dateStr: string; dayLetter: string; dayNumber: string; isToday: boolean }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = subDays(today, i);
      const dateStr = format(d, 'yyyy-MM-dd');
      days.push({
        dateStr,
        dayLetter: format(d, 'EEEEE'),
        dayNumber: format(d, 'd'),
        isToday: i === 0,
      });
    }
    return days;
  }, [todayStr]);

  const activeHabits = useMemo(() => habits.filter((h) => h.active), [habits]);

  const scheduledToday = activeHabits.filter((h) => isHabitScheduledForDate(h, todayStr));
  const completedToday = scheduledToday.filter((h) =>
    isHabitCompletedOnDate(h.id, todayStr, completions)
  );
  const completionPercentage =
    scheduledToday.length > 0
      ? Math.round((completedToday.length / scheduledToday.length) * 100)
      : 0;

  return (
    <SpotlightSurface
      asRegionLabel="High Density Habit Streak Matrix"
      className="p-5 flex flex-col justify-between h-full"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-hairline gap-2">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
            7-Day Cadence
          </span>
          <div className="flex items-center gap-2.5 mt-0.5">
            <h3 className="text-sm font-semibold text-ink-primary tracking-tight">
              Habit Execution Matrix
            </h3>
            <span className="text-[10px] font-mono font-semibold text-accent px-2 py-0.5 rounded-full bg-accent-soft border border-accent-border tabular-nums">
              {completedToday.length}/{scheduledToday.length} today
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 self-end sm:self-auto">
          <button
            type="button"
            onClick={onOpenHabitsModule}
            aria-label="Manage all habits"
            className="min-h-[38px] px-3 rounded-xl text-xs font-medium text-ink-muted hover:text-ink-primary hover:bg-surface-subtle transition-colors flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span>Manage</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onAddNewHabit}
            aria-label="Add new habit protocol"
            className="min-h-[38px] px-3 rounded-xl text-xs font-semibold bg-surface-subtle border border-hairline-strong text-ink-primary hover:border-accent/50 hover:text-accent transition-all flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Plus className="w-3.5 h-3.5 text-accent" />
            <span>New Protocol</span>
          </button>
        </div>
      </div>

      {/* Progress Line */}
      <div className="py-3">
        <div className="flex items-center justify-between text-[11px] text-ink-muted mb-1.5">
          <span>Today&apos;s Execution Target</span>
          <span className="font-mono font-semibold text-ink-primary tabular-nums">
            {completionPercentage}%
          </span>
        </div>
        <div className="w-full h-1.5 bg-surface-subtle border border-hairline rounded-full overflow-hidden">
          <div
            className="h-full bg-accent transition-[width] duration-500 ease-expo rounded-full"
            style={{ width: `${completionPercentage}%` }}
          />
        </div>
      </div>

      {/* Matrix Table */}
      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-hairline">
              <th className="text-left py-2 text-[10px] font-mono uppercase tracking-[0.14em] text-ink-faint w-1/2">
                Protocol
              </th>
              <th className="text-center py-2 text-[10px] font-mono uppercase tracking-[0.14em] text-ink-faint w-20">
                Streak
              </th>
              {past7Days.map((d) => (
                <th
                  key={d.dateStr}
                  className={`text-center py-2 px-1 text-[10px] font-mono ${
                    d.isToday ? 'text-accent font-bold' : 'text-ink-muted'
                  }`}
                >
                  <div>{d.dayLetter}</div>
                  <div className="text-[9px] opacity-75">{d.dayNumber}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {activeHabits.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-6 text-center text-xs text-ink-muted">
                  No active habit protocols configured.
                </td>
              </tr>
            ) : (
              activeHabits.map((habit) => {
                const { currentStreak } = calculateHabitStreak(habit, completions, todayStr);
                const isCompletedToday = isHabitCompletedOnDate(habit.id, todayStr, completions);

                return (
                  <tr
                    key={habit.id}
                    className="hover:bg-surface-subtle/40 transition-colors group/row"
                  >
                    <td className="py-1.5 pr-2">
                      <button
                        type="button"
                        onClick={() => onToggleHabit(habit.id)}
                        aria-label={`Toggle habit: ${habit.name}. Currently ${
                          isCompletedToday ? 'completed' : 'pending'
                        }`}
                        className="min-h-[44px] flex items-center text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                      >
                        <span
                          className={`text-xs font-medium transition-colors ${
                            isCompletedToday
                              ? 'text-ink-muted line-through'
                              : 'text-ink-primary group-hover/row:text-accent'
                          }`}
                        >
                          {habit.name}
                        </span>
                      </button>
                    </td>

                    <td className="py-1.5 text-center">
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-ink-primary tabular-nums">
                        {currentStreak > 0 ? (
                          <>
                            <span>{currentStreak}d</span>
                            <Flame className="w-3 h-3 text-status-warning" />
                          </>
                        ) : (
                          <span className="text-ink-faint font-normal">—</span>
                        )}
                      </span>
                    </td>

                    {past7Days.map((d) => {
                      const isScheduled = isHabitScheduledForDate(habit, d.dateStr);
                      const isCompleted = isHabitCompletedOnDate(habit.id, d.dateStr, completions);

                      if (d.isToday) {
                        return (
                          <td key={d.dateStr} className="text-center py-0.5 px-0.5">
                            <button
                              type="button"
                              onClick={() => onToggleHabit(habit.id)}
                              aria-label={`Toggle ${habit.name} for today. Status: ${
                                isCompleted ? 'Completed' : 'Not completed'
                              }`}
                              disabled={!isScheduled}
                              className="min-h-[44px] min-w-[44px] mx-auto flex items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent active:scale-90 transition-transform"
                            >
                              <div
                                className={`w-6 h-6 rounded-md flex items-center justify-center transition-all duration-150 ease-expo ${
                                  !isScheduled
                                    ? 'border border-dashed border-hairline text-ink-faint bg-transparent'
                                    : isCompleted
                                    ? 'bg-accent text-accent-contrast shadow-glow-sm'
                                    : 'border border-hairline-strong bg-surface-subtle hover:border-accent/60'
                                }`}
                              >
                                {isCompleted && <Check className="w-3.5 h-3.5 stroke-[3] animate-spring-pop" />}
                              </div>
                            </button>
                          </td>
                        );
                      }

                      return (
                        <td key={d.dateStr} className="text-center py-0.5 px-0.5">
                          <div
                            title={`${habit.name} on ${d.dateStr}: ${
                              !isScheduled ? 'Not scheduled' : isCompleted ? 'Completed' : 'Missed'
                            }`}
                            className="min-h-[44px] min-w-[44px] mx-auto flex items-center justify-center"
                          >
                            <div
                              className={`w-3 h-3 rounded-full transition-all ${
                                !isScheduled
                                  ? 'bg-transparent'
                                  : isCompleted
                                  ? 'bg-accent/85'
                                  : 'bg-surface-subtle border border-hairline'
                              }`}
                            />
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </SpotlightSurface>
  );
};
