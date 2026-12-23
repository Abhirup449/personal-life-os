import { parseISO, getDay, subDays, format, isAfter, isBefore } from 'date-fns';
import { Habit, HabitCompletion } from '../../types';

/**
 * Checks if a habit is scheduled to be performed on a specific calendar date (YYYY-MM-DD).
 * Days before the habit's startDate are NEVER scheduled.
 */
export function isHabitScheduledForDate(habit: Habit, dateStr: string): boolean {
  if (dateStr < habit.startDate) {
    return false;
  }

  const date = parseISO(dateStr);
  const dayOfWeek = getDay(date); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday

  switch (habit.frequency) {
    case 'Daily':
      return true;
    case 'Weekdays':
      return dayOfWeek >= 1 && dayOfWeek <= 5;
    case 'Weekends':
      return dayOfWeek === 0 || dayOfWeek === 6;
    case 'Specific Days':
      return Array.isArray(habit.daysOfWeek) && habit.daysOfWeek.includes(dayOfWeek);
    case 'Times Per Week':
      return true; // Target per week can occur any day
    default:
      return true;
  }
}

/**
 * Checks if a habit was recorded as completed on a specific date.
 */
export function isHabitCompletedOnDate(
  habitId: string,
  dateStr: string,
  completions: HabitCompletion[]
): boolean {
  const record = completions.find((c) => c.habitId === habitId && c.date === dateStr);
  return !!record && record.completed;
}

export interface HabitStreakResult {
  currentStreak: number;
  longestStreak: number;
}

/**
 * Calculates current and longest streak for a habit according to its schedule and history.
 */
export function calculateHabitStreak(
  habit: Habit,
  completions: HabitCompletion[],
  todayStr = format(new Date(), 'yyyy-MM-dd')
): HabitStreakResult {
  // Completion map for O(1) lookups
  const completedSet = new Set(
    completions
      .filter((c) => c.habitId === habit.id && c.completed)
      .map((c) => c.date)
  );

  // 1. Current streak calculation
  let currentStreak = 0;
  const today = parseISO(todayStr);

  // Check today first
  const todayScheduled = isHabitScheduledForDate(habit, todayStr);
  const todayDone = completedSet.has(todayStr);

  let checkDate: Date;
  if (todayScheduled && todayDone) {
    currentStreak++;
    checkDate = subDays(today, 1);
  } else if (!todayScheduled) {
    // Today was not scheduled (e.g. weekend), check back from yesterday
    checkDate = subDays(today, 1);
  } else {
    // Today was scheduled but not yet completed. The streak is still alive if completed on previous scheduled day!
    checkDate = subDays(today, 1);
  }

  // Walk backward day by day until a scheduled day is missed or we reach before startDate
  let safetyLimit = 3650; // 10 years max
  while (safetyLimit-- > 0) {
    const curStr = format(checkDate, 'yyyy-MM-dd');
    if (curStr < habit.startDate) {
      break;
    }

    const scheduled = isHabitScheduledForDate(habit, curStr);
    if (scheduled) {
      if (completedSet.has(curStr)) {
        currentStreak++;
      } else {
        // Streak broken on this missed scheduled day
        break;
      }
    }
    // If not scheduled, skip day and keep streak alive
    checkDate = subDays(checkDate, 1);
  }

  // 2. Longest streak calculation
  // Find all scheduled dates chronologically between habit.startDate and todayStr
  let longestStreak = 0;
  let runningStreak = 0;

  if (todayStr >= habit.startDate) {
    let iterDate = parseISO(habit.startDate);
    const endDate = today;

    while (!isAfter(iterDate, endDate)) {
      const curStr = format(iterDate, 'yyyy-MM-dd');
      const scheduled = isHabitScheduledForDate(habit, curStr);

      if (scheduled) {
        if (completedSet.has(curStr)) {
          runningStreak++;
          if (runningStreak > longestStreak) {
            longestStreak = runningStreak;
          }
        } else {
          // If this scheduled day was today and it's not done yet, don't penalize running streak if it was done up to yesterday
          if (curStr !== todayStr) {
            runningStreak = 0;
          }
        }
      }
      iterDate = parseISO(format(subDays(iterDate, -1), 'yyyy-MM-dd')); // add 1 day
    }
  }

  return {
    currentStreak,
    longestStreak: Math.max(longestStreak, currentStreak),
  };
}

/**
 * Calculates habit completion percentage within a given date range.
 * Denominator is the number of scheduled days within the range (after habit startDate).
 */
export function calculateHabitCompletionRate(
  habit: Habit,
  completions: HabitCompletion[],
  startDateStr: string,
  endDateStr: string
): { rate: number; completedCount: number; scheduledCount: number } {
  const effectiveStart = startDateStr < habit.startDate ? habit.startDate : startDateStr;
  if (effectiveStart > endDateStr) {
    return { rate: 0, completedCount: 0, scheduledCount: 0 };
  }

  const completedSet = new Set(
    completions
      .filter((c) => c.habitId === habit.id && c.completed)
      .map((c) => c.date)
  );

  let scheduledCount = 0;
  let completedCount = 0;

  let iterDate = parseISO(effectiveStart);
  const end = parseISO(endDateStr);

  while (!isAfter(iterDate, end)) {
    const curStr = format(iterDate, 'yyyy-MM-dd');
    if (isHabitScheduledForDate(habit, curStr)) {
      scheduledCount++;
      if (completedSet.has(curStr)) {
        completedCount++;
      }
    }
    iterDate = parseISO(format(subDays(iterDate, -1), 'yyyy-MM-dd'));
  }

  const rate = scheduledCount > 0 ? Math.round((completedCount / scheduledCount) * 100) : 0;
  return { rate, completedCount, scheduledCount };
}
