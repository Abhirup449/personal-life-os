import React, { useState, useMemo } from 'react';
import {
  Target,
  Flame,
  Plus,
  Check,
  Edit2,
  Trash2,
} from 'lucide-react';
import {
  AppData,
  Goal,
  GoalMilestone,
  GoalPriority,
  GoalStatus,
  Habit,
  HabitFrequency,
} from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { SectionHeader } from '../../components/common/SectionHeader';
import { SpotlightSurface } from '../../components/common/SpotlightSurface';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { getTodayDateString } from '../../lib/dates/dateUtils';
import {
  calculateHabitStreak,
  isHabitScheduledForDate,
  isHabitCompletedOnDate,
} from '../../lib/calculations/habits';
import { subDays, format, parseISO } from 'date-fns';

interface GoalsHabitsPageProps {
  data: AppData;
  onSaveGoal: (goal: Goal) => void;
  onDeleteGoal: (id: string) => void;
  onSaveHabit: (habit: Habit) => void;
  onDeleteHabit: (id: string) => void;
  onToggleHabitCompletion: (habitId: string, date: string, forced?: boolean) => void;
  selectedGoalId?: string;
}

export const GoalsHabitsPage: React.FC<GoalsHabitsPageProps> = ({
  data,
  onSaveGoal,
  onDeleteGoal,
  onSaveHabit,
  onDeleteHabit,
  onToggleHabitCompletion,
}) => {
  const [activeTab, setActiveTab] = useState<'goals' | 'habits'>('goals');
  const todayStr = getTodayDateString();

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [deleteGoalId, setDeleteGoalId] = useState<string | null>(null);
  const [goalStatusFilter, setGoalStatusFilter] = useState<string>('all');
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');

  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [deleteHabitId, setDeleteHabitId] = useState<string | null>(null);

  const matrixDays = useMemo(() => {
    const list: string[] = [];
    for (let i = 13; i >= 0; i--) {
      list.push(format(subDays(parseISO(todayStr), i), 'yyyy-MM-dd'));
    }
    return list;
  }, [todayStr]);

  const filteredGoals = useMemo(() => {
    return data.goals.filter((g) => {
      if (goalStatusFilter !== 'all' && g.status !== goalStatusFilter) return false;
      return true;
    });
  }, [data.goals, goalStatusFilter]);

  const handleOpenNewGoal = () => {
    const newGoal: Goal = {
      id: `goal-${Date.now()}`,
      title: '',
      description: '',
      category: 'Software & Engineering',
      creationDate: todayStr,
      targetDate: format(subDays(parseISO(todayStr), -30), 'yyyy-MM-dd'),
      priority: 'High',
      status: 'In Progress',
      progressPercentage: 0,
      milestones: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setEditingGoal(newGoal);
    setGoalModalOpen(true);
  };

  const handleOpenEditGoal = (goal: Goal) => {
    setEditingGoal({ ...goal });
    setGoalModalOpen(true);
  };

  const handleSaveGoalForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGoal || !editingGoal.title.trim()) return;

    onSaveGoal({
      ...editingGoal,
      updatedAt: new Date().toISOString(),
    });
    setGoalModalOpen(false);
  };

  const handleToggleMilestone = (goal: Goal, milestoneId: string) => {
    const updatedMilestones = goal.milestones.map((m) => {
      if (m.id === milestoneId) {
        const nextState = !m.completed;
        return {
          ...m,
          completed: nextState,
          completedDate: nextState ? todayStr : undefined,
        };
      }
      return m;
    });

    const completedCount = updatedMilestones.filter((m) => m.completed).length;
    const progress =
      updatedMilestones.length > 0
        ? Math.round((completedCount / updatedMilestones.length) * 100)
        : goal.progressPercentage;

    const updatedGoal: Goal = {
      ...goal,
      milestones: updatedMilestones,
      progressPercentage: progress,
      status:
        progress === 100
          ? 'Completed'
          : goal.status === 'Completed'
          ? 'In Progress'
          : goal.status,
      updatedAt: new Date().toISOString(),
    };
    onSaveGoal(updatedGoal);
  };

  const handleAddMilestoneToForm = () => {
    if (newMilestoneTitle.trim() && editingGoal) {
      const newM: GoalMilestone = {
        id: `m-${Date.now()}`,
        title: newMilestoneTitle.trim(),
        completed: false,
      };
      setEditingGoal({
        ...editingGoal,
        milestones: [...editingGoal.milestones, newM],
      });
      setNewMilestoneTitle('');
    }
  };

  const handleRemoveMilestoneFromForm = (id: string) => {
    if (editingGoal) {
      setEditingGoal({
        ...editingGoal,
        milestones: editingGoal.milestones.filter((m) => m.id !== id),
      });
    }
  };

  const handleOpenNewHabit = () => {
    const newHabit: Habit = {
      id: `habit-${Date.now()}`,
      name: '',
      description: '',
      category: 'Health',
      frequency: 'Daily',
      active: true,
      startDate: todayStr,
      createdAt: todayStr,
    };
    setEditingHabit(newHabit);
    setHabitModalOpen(true);
  };

  const handleOpenEditHabit = (h: Habit) => {
    setEditingHabit({ ...h });
    setHabitModalOpen(true);
  };

  const handleSaveHabitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHabit || !editingHabit.name.trim()) return;
    onSaveHabit(editingHabit);
    setHabitModalOpen(false);
  };

  const inputClass =
    'w-full bg-surface-subtle border border-hairline-strong rounded-xl px-3.5 py-2 text-xs text-ink-primary placeholder-ink-faint focus:outline-none focus:border-accent';

  return (
    <div className="space-y-8 animate-kinetic-in">
      <SectionHeader
        index="06"
        eyebrow="Behavioral Architecture"
        title="Goals &amp; Habit Matrix"
        subtitle="Separate macroscopic strategic outcomes from daily behavioral protocols."
        actions={
          <div className="flex items-center gap-3 flex-wrap">
            <SegmentedControl
              ariaLabel="Goals and Habits View Switcher"
              size="sm"
              value={activeTab}
              onChange={setActiveTab}
              options={[
                { id: 'goals', label: 'Macro Goals', badge: data.goals.length },
                { id: 'habits', label: 'Habit Matrix', badge: data.habits.length },
              ]}
            />
            {activeTab === 'goals' ? (
              <Button
                variant="primary"
                size="sm"
                icon={<Plus className="w-4 h-4" />}
                onClick={handleOpenNewGoal}
              >
                Create Goal
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                icon={<Plus className="w-4 h-4" />}
                onClick={handleOpenNewHabit}
              >
                Create Habit
              </Button>
            )}
          </div>
        }
      />

      {activeTab === 'goals' && (
        <div className="space-y-6">
          <SpotlightSurface className="p-3.5 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <span className="text-xs text-ink-muted font-medium">Filter Status:</span>
              <select
                value={goalStatusFilter}
                onChange={(e) => setGoalStatusFilter(e.target.value)}
                className="bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-1.5 text-xs text-ink-primary focus:outline-none focus:border-accent"
              >
                <option value="all">All Goals</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Not Started">Not Started</option>
                <option value="On Hold">On Hold</option>
              </select>
            </div>

            <div className="text-xs text-ink-muted font-mono tabular-nums">
              {data.goals.filter((g) => g.status === 'Completed').length} of {data.goals.length}{' '}
              completed
            </div>
          </SpotlightSurface>

          {filteredGoals.length === 0 ? (
            <EmptyState
              icon={<Target className="w-7 h-7" />}
              title="No goals matching filter"
              description="Define objectives with key milestones to anchor your daily focus."
              actionLabel="Create New Goal"
              onAction={handleOpenNewGoal}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredGoals.map((goal) => {
                const isOverdue =
                  goal.status !== 'Completed' && goal.targetDate && goal.targetDate < todayStr;
                const isDueSoon =
                  goal.status !== 'Completed' &&
                  goal.targetDate &&
                  goal.targetDate >= todayStr &&
                  goal.targetDate <= format(subDays(parseISO(todayStr), -7), 'yyyy-MM-dd');

                return (
                  <Card key={goal.id} className="space-y-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge
                            variant={
                              goal.priority === 'Critical'
                                ? 'rose'
                                : goal.priority === 'High'
                                ? 'amber'
                                : 'brand'
                            }
                            size="sm"
                          >
                            {goal.priority}
                          </Badge>

                          <Badge
                            variant={goal.status === 'Completed' ? 'emerald' : 'muted'}
                            size="sm"
                          >
                            {goal.status}
                          </Badge>

                          {isOverdue && (
                            <Badge variant="rose" size="sm">
                              Overdue
                            </Badge>
                          )}

                          {isDueSoon && (
                            <Badge variant="amber" size="sm">
                              Due Soon
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditGoal(goal)}
                            aria-label={`Edit ${goal.title}`}
                            className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteGoalId(goal.id)}
                            aria-label={`Delete ${goal.title}`}
                            className="p-1.5 rounded-lg text-ink-muted hover:text-status-negative transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h4 className="text-base font-bold text-ink-primary tracking-tight mt-2.5">
                        {goal.title}
                      </h4>

                      <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                        {goal.description}
                      </p>

                      <div className="mt-4">
                        <ProgressBar
                          value={goal.progressPercentage}
                          size="sm"
                          showLabel
                          color={goal.status === 'Completed' ? 'bg-status-positive' : 'bg-accent'}
                        />
                      </div>

                      {goal.milestones.length > 0 && (
                        <div className="mt-4 space-y-1.5">
                          <div className="text-[10px] font-mono font-semibold text-ink-faint uppercase tracking-wider">
                            Milestones
                          </div>
                          <div className="divide-y divide-hairline border border-hairline rounded-xl overflow-hidden bg-surface-subtle/30">
                            {goal.milestones.map((m) => (
                              <div
                                key={m.id}
                                role="checkbox"
                                aria-checked={m.completed}
                                tabIndex={0}
                                onClick={() => handleToggleMilestone(goal, m.id)}
                                onKeyDown={(e) => {
                                  if (e.key === ' ' || e.key === 'Enter') {
                                    e.preventDefault();
                                    handleToggleMilestone(goal, m.id);
                                  }
                                }}
                                className={`flex items-center gap-2.5 px-3 py-2.5 text-xs cursor-pointer select-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                                  m.completed
                                    ? 'text-ink-muted line-through'
                                    : 'text-ink-primary hover:bg-surface-subtle/60'
                                }`}
                              >
                                <div
                                  className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                    m.completed
                                      ? 'bg-status-positive border-status-positive text-[#09090B]'
                                      : 'border-hairline-strong bg-surface-elevated'
                                  }`}
                                >
                                  {m.completed && <Check className="w-3 h-3 stroke-[3]" />}
                                </div>
                                <span className="truncate">{m.title}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-hairline flex items-center justify-between text-[11px] font-mono text-ink-muted">
                      <span>Target {goal.targetDate}</span>
                      <span>{goal.category}</span>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'habits' && (
        <SpotlightSurface className="p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-hairline">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
                Historical Consistency
              </span>
              <h3 className="text-sm font-semibold text-ink-primary tracking-tight mt-0.5 flex items-center gap-2">
                <Flame className="w-4 h-4 text-status-warning" />
                <span>14-Day Execution Matrix</span>
              </h3>
            </div>
            <span className="text-[11px] font-mono text-ink-muted hidden sm:inline">
              Click any cell to toggle completion
            </span>
          </div>

          {data.habits.length === 0 ? (
            <EmptyState
              icon={<Flame className="w-7 h-7" />}
              title="No habits configured"
              description="Create daily and weekly habits to cultivate compounding momentum."
              actionLabel="Create First Habit"
              onAction={handleOpenNewHabit}
            />
          ) : (
            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-hairline text-ink-muted">
                    <th className="py-2.5 px-2 font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                      Protocol
                    </th>
                    <th className="py-2.5 px-2 text-center font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                      Streak
                    </th>
                    <th className="py-2.5 px-2 text-center font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                      Best
                    </th>
                    {matrixDays.map((d) => (
                      <th
                        key={d}
                        className={`py-2.5 px-1 text-center font-mono text-[10px] ${
                          d === todayStr ? 'text-accent font-bold' : 'text-ink-muted'
                        }`}
                      >
                        {d.slice(8)}
                      </th>
                    ))}
                    <th className="py-2.5 px-2 text-right font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                      Edit
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {data.habits.map((habit) => {
                    const { currentStreak, longestStreak } = calculateHabitStreak(
                      habit,
                      data.habitCompletions,
                      todayStr
                    );

                    return (
                      <tr key={habit.id} className="hover:bg-surface-subtle/40 transition-colors">
                        <td className="py-2.5 px-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-ink-primary">{habit.name}</span>
                            {habit.isNegative && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-status-negative/15 text-status-negative border border-status-negative/30">
                                Vice (-{habit.impactMinutes || 30}m)
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-ink-faint">
                            {habit.frequency} • {habit.category}
                          </div>
                        </td>

                        <td className="py-2.5 px-2 text-center font-mono tabular-nums">
                          <span className="inline-flex items-center gap-1 font-bold text-status-warning">
                            <Flame className="w-3 h-3" />
                            <span>{currentStreak}d</span>
                          </span>
                        </td>

                        <td className="py-2.5 px-2 text-center font-mono text-ink-muted tabular-nums">
                          {longestStreak}d
                        </td>

                        {matrixDays.map((dateStr) => {
                          const isScheduled = isHabitScheduledForDate(habit, dateStr);
                          const isDone = isHabitCompletedOnDate(
                            habit.id,
                            dateStr,
                            data.habitCompletions
                          );

                          return (
                            <td key={dateStr} className="py-2 px-1 text-center">
                              {!isScheduled ? (
                                <span className="text-ink-faint font-bold text-[10px]">•</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onToggleHabitCompletion(habit.id, dateStr)}
                                  className={`w-6 h-6 rounded-md border flex items-center justify-center transition-all mx-auto ${
                                    isDone
                                      ? habit.isNegative
                                        ? 'bg-status-negative border-status-negative text-white'
                                        : 'bg-accent border-accent text-accent-contrast shadow-glow-sm'
                                      : habit.isNegative
                                      ? 'bg-surface-subtle border-status-negative/30 text-transparent hover:border-status-negative'
                                      : 'bg-surface-subtle border-hairline-strong text-transparent hover:border-accent'
                                  }`}
                                  title={`${dateStr}: ${
                                    isDone
                                      ? habit.isNegative
                                        ? `Occurred (-${habit.impactMinutes || 30}m penalty)`
                                        : 'Completed'
                                      : 'Pending'
                                  }`}
                                >
                                  {isDone && <Check className="w-3 h-3 stroke-[3]" />}
                                </button>
                              )}
                            </td>
                          );
                        })}

                        <td className="py-2.5 px-2 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEditHabit(habit)}
                              aria-label={`Edit ${habit.name}`}
                              className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary transition-colors"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteHabitId(habit.id)}
                              aria-label={`Delete ${habit.name}`}
                              className="p-1.5 rounded-lg text-ink-muted hover:text-status-negative transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </SpotlightSurface>
      )}

      {/* Create / Edit Goal Modal */}
      <Modal
        isOpen={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editingGoal?.title ? 'Edit Goal' : 'Create Macro Goal'}
        maxWidth="lg"
      >
        {editingGoal && (
          <form onSubmit={handleSaveGoalForm} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Goal Title</label>
              <input
                type="text"
                placeholder="e.g. Master Distributed Systems Architecture"
                value={editingGoal.title}
                onChange={(e) => setEditingGoal({ ...editingGoal, title: e.target.value })}
                className={`${inputClass} font-semibold`}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Category</label>
                <input
                  type="text"
                  value={editingGoal.category}
                  onChange={(e) => setEditingGoal({ ...editingGoal, category: e.target.value })}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Priority</label>
                <select
                  value={editingGoal.priority}
                  onChange={(e) =>
                    setEditingGoal({ ...editingGoal, priority: e.target.value as GoalPriority })
                  }
                  className={inputClass}
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Status</label>
                <select
                  value={editingGoal.status}
                  onChange={(e) =>
                    setEditingGoal({ ...editingGoal, status: e.target.value as GoalStatus })
                  }
                  className={inputClass}
                >
                  <option value="In Progress">In Progress</option>
                  <option value="Not Started">Not Started</option>
                  <option value="Completed">Completed</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Target Date
                </label>
                <input
                  type="date"
                  value={editingGoal.targetDate}
                  onChange={(e) => setEditingGoal({ ...editingGoal, targetDate: e.target.value })}
                  className={`${inputClass} font-mono`}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Progress (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={editingGoal.progressPercentage}
                  onChange={(e) =>
                    setEditingGoal({
                      ...editingGoal,
                      progressPercentage: Number(e.target.value),
                    })
                  }
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Description</label>
              <textarea
                rows={2}
                placeholder="Scope, desired outcome, and impact..."
                value={editingGoal.description}
                onChange={(e) => setEditingGoal({ ...editingGoal, description: e.target.value })}
                className={`${inputClass} resize-y`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Add Milestone
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Read Kleppmann chapters 5-9"
                  value={newMilestoneTitle}
                  onChange={(e) => setNewMilestoneTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddMilestoneToForm();
                    }
                  }}
                  className={inputClass}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleAddMilestoneToForm}
                >
                  Add
                </Button>
              </div>

              {editingGoal.milestones.length > 0 && (
                <div className="space-y-1.5 mt-2">
                  {editingGoal.milestones.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between text-xs p-2 rounded-lg bg-surface-subtle border border-hairline"
                    >
                      <span className="text-ink-primary">{m.title}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveMilestoneFromForm(m.id)}
                        className="text-ink-muted hover:text-status-negative px-1"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-hairline">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setGoalModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Goal
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Create / Edit Habit Modal */}
      <Modal
        isOpen={habitModalOpen}
        onClose={() => setHabitModalOpen(false)}
        title={editingHabit?.name ? 'Edit Habit' : 'Create Recurring Habit'}
        maxWidth="md"
      >
        {editingHabit && (
          <form onSubmit={handleSaveHabitForm} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Habit Name</label>
              <input
                type="text"
                placeholder="e.g. 90m Deep Work, Hydration, Strength Training"
                value={editingHabit.name}
                onChange={(e) => setEditingHabit({ ...editingHabit, name: e.target.value })}
                className={`${inputClass} font-semibold`}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Category</label>
                <input
                  type="text"
                  placeholder="e.g. Productivity, Health"
                  value={editingHabit.category}
                  onChange={(e) => setEditingHabit({ ...editingHabit, category: e.target.value })}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Frequency</label>
                <select
                  value={editingHabit.frequency}
                  onChange={(e) =>
                    setEditingHabit({
                      ...editingHabit,
                      frequency: e.target.value as HabitFrequency,
                    })
                  }
                  className={inputClass}
                >
                  <option value="Daily">Daily</option>
                  <option value="Weekdays">Weekdays (Mon-Fri)</option>
                  <option value="Weekends">Weekends (Sat-Sun)</option>
                  <option value="Times Per Week">Times Per Week</option>
                </select>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-subtle border border-hairline space-y-2.5">
              <label className="block text-xs font-medium text-ink-muted">
                Habit Behavioral Archetype
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEditingHabit({ ...editingHabit, isNegative: false })}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold text-center border transition-all ${
                    !editingHabit.isNegative
                      ? 'bg-accent-soft border-accent-border text-accent'
                      : 'bg-surface-elevated border-hairline text-ink-muted hover:text-ink-primary'
                  }`}
                >
                  Positive (Build)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setEditingHabit({
                      ...editingHabit,
                      isNegative: true,
                      impactMinutes: editingHabit.impactMinutes || 30,
                    })
                  }
                  className={`py-2 px-3 rounded-lg text-xs font-semibold text-center border transition-all ${
                    editingHabit.isNegative
                      ? 'bg-status-negative/15 border-status-negative/40 text-status-negative'
                      : 'bg-surface-elevated border-hairline text-ink-muted hover:text-ink-primary'
                  }`}
                >
                  Negative (Vice / Avoid)
                </button>
              </div>

              {editingHabit.isNegative && (
                <div className="pt-2 border-t border-hairline flex items-center justify-between gap-3">
                  <div className="text-[11px] text-status-negative">
                    Baseline Penalty (minutes deducted from 7d MA):
                  </div>
                  <input
                    type="number"
                    value={editingHabit.impactMinutes || 30}
                    onChange={(e) =>
                      setEditingHabit({
                        ...editingHabit,
                        impactMinutes: Math.max(5, Number(e.target.value) || 30),
                      })
                    }
                    className="w-20 bg-surface-elevated border border-status-negative/40 rounded-lg px-2.5 py-1 text-xs text-ink-primary font-mono text-center"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={editingHabit.startDate}
                  onChange={(e) => setEditingHabit({ ...editingHabit, startDate: e.target.value })}
                  className={`${inputClass} font-mono`}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Target Qty (optional)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 90"
                  value={editingHabit.targetQuantity || ''}
                  onChange={(e) =>
                    setEditingHabit({
                      ...editingHabit,
                      targetQuantity: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Description / Protocol
              </label>
              <input
                type="text"
                placeholder="Exact routine trigger and implementation detail"
                value={editingHabit.description || ''}
                onChange={(e) => setEditingHabit({ ...editingHabit, description: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-hairline">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setHabitModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Habit
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteGoalId}
        onClose={() => setDeleteGoalId(null)}
        onConfirm={() => {
          if (deleteGoalId) onDeleteGoal(deleteGoalId);
        }}
        title="Delete Goal"
        message="Are you sure you want to delete this goal and all associated milestones?"
        confirmLabel="Delete Goal"
        danger
      />

      <ConfirmDialog
        isOpen={!!deleteHabitId}
        onClose={() => setDeleteHabitId(null)}
        onConfirm={() => {
          if (deleteHabitId) onDeleteHabit(deleteHabitId);
        }}
        title="Delete Habit"
        message="Are you sure you want to delete this habit? All historical completion logs for this habit will also be removed."
        confirmLabel="Delete Habit"
        danger
      />
    </div>
  );
};
