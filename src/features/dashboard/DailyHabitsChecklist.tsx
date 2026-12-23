import React from 'react';
import { Habit, HabitCompletion } from '../../types';
import { isHabitScheduledForDate, isHabitCompletedOnDate } from '../../lib/calculations/habits';
import { Check, Plus, ExternalLink, Flame } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { ProgressBar } from '../../components/common/ProgressBar';

interface DailyHabitsChecklistProps {
  todayStr: string;
  habits: Habit[];
  completions: HabitCompletion[];
  onToggleHabit: (habitId: string) => void;
  onOpenHabitsModule: () => void;
  onAddNewHabit: () => void;
}

export const DailyHabitsChecklist: React.FC<DailyHabitsChecklistProps> = ({
  todayStr,
  habits,
  completions,
  onToggleHabit,
  onOpenHabitsModule,
  onAddNewHabit,
}) => {
  // Filter active habits scheduled for today
  const scheduledHabits = habits.filter(
    (h) => h.active && isHabitScheduledForDate(h, todayStr)
  );

  const completedCount = scheduledHabits.filter((h) =>
    isHabitCompletedOnDate(h.id, todayStr, completions)
  ).length;

  const totalCount = scheduledHabits.length;
  const completionPercentage =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Header with stats and progress */}
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-semibold text-white flex items-center gap-2">
            <span>Today's Protocols</span>
            <span className="text-[11px] font-mono text-dark-muted px-2 py-0.5 rounded-full bg-dark-card border border-dark-border">
              {completedCount} / {totalCount} completed
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onOpenHabitsModule} className="text-xs">
            Manage <ExternalLink className="w-3 h-3 ml-1" />
          </Button>
          <Button variant="secondary" size="sm" onClick={onAddNewHabit} className="text-xs">
            <Plus className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      <ProgressBar value={completionPercentage} size="sm" color="bg-brand-accent" />

      {/* Checklist items */}
      {scheduledHabits.length === 0 ? (
        <div className="text-center py-6 text-xs text-dark-muted border border-dashed border-dark-border rounded-xl">
          No habits scheduled for today.
        </div>
      ) : (
        <div className="space-y-2">
          {scheduledHabits.map((habit) => {
            const isDone = isHabitCompletedOnDate(habit.id, todayStr, completions);
            return (
              <div
                key={habit.id}
                onClick={() => onToggleHabit(habit.id)}
                className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer select-none group ${
                  isDone
                    ? 'bg-dark-card/40 border-dark-border/40 text-dark-muted'
                    : 'bg-dark-card/80 border-dark-border hover:border-brand-500/40 text-white'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-colors shrink-0 ${
                      isDone
                        ? habit.isNegative
                          ? 'bg-rose-500 border-rose-500 text-white shadow-glow-sm shadow-rose-500/30'
                          : 'bg-brand-accent border-brand-accent text-white shadow-glow-sm shadow-brand-accent/30'
                        : habit.isNegative
                          ? 'border-rose-500/40 bg-rose-500/5 group-hover:border-rose-400'
                          : 'border-dark-border group-hover:border-brand-400 bg-dark-surface'
                    }`}
                  >
                    {isDone && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 truncate">
                      <span
                        className={`text-xs font-medium ${
                          isDone
                            ? habit.isNegative
                              ? 'text-rose-300 font-semibold'
                              : 'line-through text-dark-muted'
                            : 'text-white'
                        }`}
                      >
                        {habit.name}
                      </span>
                      {habit.isNegative && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30 shrink-0">
                          Vice (-{habit.impactMinutes || 30}m)
                        </span>
                      )}
                    </div>
                    {habit.description && (
                      <div className="text-[11px] text-dark-muted truncate">
                        {habit.description}
                      </div>
                    )}
                    {habit.isNegative && isDone && (
                      <div className="text-[10px] text-rose-400/90 font-mono mt-0.5">
                        Occurred today • Lowers baseline by {habit.impactMinutes || 30} min
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-2">
                  {habit.targetQuantity && habit.unit && (
                    <span className="text-[10px] font-mono text-dark-muted bg-dark-surface px-1.5 py-0.5 rounded border border-dark-border/40">
                      {habit.targetQuantity} {habit.unit}
                    </span>
                  )}
                  <span className="text-[10px] text-dark-muted px-2 py-0.5 rounded-full bg-dark-surface border border-dark-border/50">
                    {habit.category}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
