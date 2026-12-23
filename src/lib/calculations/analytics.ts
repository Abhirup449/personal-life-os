import { AppData, DailyLog, Workout, Book, Habit, HabitCompletion, BodyMeasurement } from '../../types';
import { getDaysInRange, formatShortDate } from '../dates/dateUtils';
import { calculateHabitCompletionRate } from './habits';
import { parseISO, subDays, format } from 'date-fns';

export interface AnalyticsSummary {
  dateRange: { start: string; end: string };
  totalDaysInRange: number;
  loggedDaysCount: number;
  averageSleepMinutes: number;
  averageSleepDurationFormatted: string;
  totalStudyMinutes: number;
  totalWorkoutMinutes: number;
  totalWorkoutSessions: number;
  totalReadingMinutes: number;
  totalEntertainmentMinutes: number;
  totalNegativeHabitMinutes: number;
  totalNegativeMinutes: number;
  totalNetActivityMinutes: number;
  totalPagesRead: number;
  completedBooksCount: number;
  averageDayRating: number;
  habitCompletionRate: number;
  totalHabitsScheduled: number;
  totalHabitsCompleted: number;
  current7DayMovingAverageMinutes: number;
}

export interface DailyActivityChartPoint {
  date: string;
  label: string;
  studyMinutes: number;
  workoutMinutes: number;
  readingMinutes: number;
  entertainmentMinutes: number;
  negativeHabitMinutes: number;
  totalNegativeMinutes: number;
  totalActivityMinutes: number;
  netActivityMinutes: number;
  baselineIndicator: number;
  movingAverage7d: number;
  sleepHours: number;
  dayRating?: number;
}

export interface HabitAnalyticsPoint {
  habitId: string;
  habitName: string;
  category: string;
  rate: number;
  completedCount: number;
  scheduledCount: number;
}

export function calculateAnalyticsSummary(
  data: AppData,
  startDate: string,
  endDate: string
): {
  summary: AnalyticsSummary;
  chartData: DailyActivityChartPoint[];
  habitStats: HabitAnalyticsPoint[];
  weightTrend: { date: string; label: string; weight: number; unit: string }[];
} {
  const days = getDaysInRange(startDate, endDate);
  const totalDays = days.length;

  const relevantLogs = data.dailyLogs.filter(
    (l) => l.date >= startDate && l.date <= endDate
  );
  const relevantWorkouts = data.workouts.filter(
    (w) => w.date >= startDate && w.date <= endDate
  );
  const relevantMeasurements = data.bodyMeasurements
    .filter((m) => m.date >= startDate && m.date <= endDate && m.weight && m.weight > 0)
    .sort((a, b) => a.date.localeCompare(b.date));

  // Map logs by date for fast lookup
  const logMap = new Map<string, DailyLog>();
  for (const log of relevantLogs) {
    logMap.set(log.date, log);
  }

  // Workouts by date
  const workoutMinByDate = new Map<string, number>();
  for (const w of relevantWorkouts) {
    const cur = workoutMinByDate.get(w.date) || 0;
    workoutMinByDate.set(w.date, cur + (w.durationMinutes || 0));
  }

  // All workout minutes mapped by date across all data (not just date range)
  // so we can compute accurate trailing 7-day windows even at start of range
  const allWorkoutMinByDate = new Map<string, number>();
  for (const w of data.workouts) {
    const cur = allWorkoutMinByDate.get(w.date) || 0;
    allWorkoutMinByDate.set(w.date, cur + (w.durationMinutes || 0));
  }

  // All logs mapped by date across all data
  const allLogMap = new Map<string, DailyLog>();
  for (const l of data.dailyLogs) {
    allLogMap.set(l.date, l);
  }

  // Negative habit lookup map: date -> total negative habit impact minutes
  const negativeHabitPenaltyByDate = new Map<string, number>();
  const negativeHabits = data.habits.filter((h) => h.active && h.isNegative);
  for (const comp of data.habitCompletions) {
    if (comp.completed) {
      const matchedHabit = negativeHabits.find((h) => h.id === comp.habitId);
      if (matchedHabit) {
        const penalty = matchedHabit.impactMinutes || 30;
        const cur = negativeHabitPenaltyByDate.get(comp.date) || 0;
        negativeHabitPenaltyByDate.set(comp.date, cur + penalty);
      }
    }
  }

  // Calculate daily activity breakdown for any date
  const getDayBreakdown = (dStr: string) => {
    const log = allLogMap.get(dStr);
    const workoutFromLog = log?.workoutDurationMinutes || 0;
    const workoutFromWorkouts = allWorkoutMinByDate.get(dStr) || 0;
    const workoutMinutes = Math.max(workoutFromLog, workoutFromWorkouts);
    const studyMinutes = log?.studyDurationMinutes || 0;
    const readingMinutes = log?.readingDurationMinutes || 0;
    const entertainmentMinutes = log?.entertainmentDurationMinutes || 0;
    const negativeHabitMinutes = negativeHabitPenaltyByDate.get(dStr) || 0;
    const totalNegativeMinutes = entertainmentMinutes + negativeHabitMinutes;

    const totalActivityMinutes = studyMinutes + workoutMinutes + readingMinutes;
    const netActivityMinutes = Math.max(0, totalActivityMinutes - totalNegativeMinutes);

    return {
      studyMinutes,
      workoutMinutes,
      readingMinutes,
      entertainmentMinutes,
      negativeHabitMinutes,
      totalNegativeMinutes,
      totalActivityMinutes,
      netActivityMinutes,
    };
  };

  // 1. Chart Points for each day in range
  const chartData: DailyActivityChartPoint[] = days.map((date) => {
    const log = logMap.get(date);
    const breakdown = getDayBreakdown(date);

    const sleepMin = log?.sleepDurationMinutes || 0;
    const sleepHours = sleepMin > 0 ? Number((sleepMin / 60).toFixed(1)) : 0;

    // Calculate 7-day trailing moving average of net activity for baseline indicator
    // Negative habits and entertainment lower this baseline
    const dateObj = parseISO(date);
    let trailing7DaySum = 0;
    for (let i = 0; i < 7; i++) {
      const pastDateStr = format(subDays(dateObj, i), 'yyyy-MM-dd');
      trailing7DaySum += getDayBreakdown(pastDateStr).netActivityMinutes;
    }
    const movingAverage7d = Math.round(trailing7DaySum / 7);

    return {
      date,
      label: formatShortDate(date),
      studyMinutes: breakdown.studyMinutes,
      workoutMinutes: breakdown.workoutMinutes,
      readingMinutes: breakdown.readingMinutes,
      entertainmentMinutes: breakdown.entertainmentMinutes,
      negativeHabitMinutes: breakdown.negativeHabitMinutes,
      totalNegativeMinutes: breakdown.totalNegativeMinutes,
      totalActivityMinutes: breakdown.totalActivityMinutes,
      netActivityMinutes: breakdown.netActivityMinutes,
      baselineIndicator: movingAverage7d,
      movingAverage7d,
      sleepHours,
      dayRating: log?.dayRating,
    };
  });

  // 2. Summary metrics
  let totalSleepMin = 0;
  let sleepLogCount = 0;
  let totalStudyMin = 0;
  let totalReadingMin = 0;
  let totalDayRating = 0;
  let dayRatingCount = 0;

  for (const log of relevantLogs) {
    if (log.sleepDurationMinutes && log.sleepDurationMinutes > 0) {
      totalSleepMin += log.sleepDurationMinutes;
      sleepLogCount++;
    }
    if (log.studyDurationMinutes) {
      totalStudyMin += log.studyDurationMinutes;
    }
    if (log.readingDurationMinutes) {
      totalReadingMin += log.readingDurationMinutes;
    }
    if (log.dayRating) {
      totalDayRating += log.dayRating;
      dayRatingCount++;
    }
  }

  let totalWorkoutMinutes = 0;
  for (const point of chartData) {
    totalWorkoutMinutes += point.workoutMinutes;
  }

  const avgSleepMinutes = sleepLogCount > 0 ? Math.round(totalSleepMin / sleepLogCount) : 0;
  const avgSleepHours = Math.floor(avgSleepMinutes / 60);
  const avgSleepRemainder = avgSleepMinutes % 60;
  const avgSleepFormatted = avgSleepMinutes > 0 ? `${avgSleepHours}h ${avgSleepRemainder}m` : '0h';

  const averageDayRating = dayRatingCount > 0 ? Number((totalDayRating / dayRatingCount).toFixed(1)) : 0;

  // Pages read calculation: sum from progress logs in range, plus books completed in range
  let totalPagesRead = 0;
  let completedBooksCount = 0;

  for (const book of data.books) {
    if (book.progressLogs) {
      for (const pl of book.progressLogs) {
        if (pl.date >= startDate && pl.date <= endDate) {
          totalPagesRead += pl.pagesReadDelta || 0;
        }
      }
    }
    if (book.status === 'Completed' && book.completionDate && book.completionDate >= startDate && book.completionDate <= endDate) {
      completedBooksCount++;
    }
  }

  // 3. Habits stats
  const habitStats: HabitAnalyticsPoint[] = [];
  let totalScheduledAll = 0;
  let totalCompletedAll = 0;

  for (const habit of data.habits) {
    if (habit.active) {
      const { rate, completedCount, scheduledCount } = calculateHabitCompletionRate(
        habit,
        data.habitCompletions,
        startDate,
        endDate
      );
      totalScheduledAll += scheduledCount;
      totalCompletedAll += completedCount;
      habitStats.push({
        habitId: habit.id,
        habitName: habit.name,
        category: habit.category,
        rate,
        completedCount,
        scheduledCount,
      });
    }
  }

  const overallHabitRate =
    totalScheduledAll > 0 ? Math.round((totalCompletedAll / totalScheduledAll) * 100) : 0;

  // Weight trend
  const weightTrend = relevantMeasurements.map((m) => ({
    date: m.date,
    label: formatShortDate(m.date),
    weight: m.weight || 0,
    unit: m.weightUnit,
  }));

  const latestMovingAvg =
    chartData.length > 0 ? chartData[chartData.length - 1].movingAverage7d : 0;

  let totalEntertainmentMin = 0;
  let totalNegativeHabitMin = 0;
  let totalNegativeMin = 0;
  let totalNetActivityMin = 0;

  for (const point of chartData) {
    totalEntertainmentMin += point.entertainmentMinutes;
    totalNegativeHabitMin += point.negativeHabitMinutes;
    totalNegativeMin += point.totalNegativeMinutes;
    totalNetActivityMin += point.netActivityMinutes;
  }

  const summary: AnalyticsSummary = {
    dateRange: { start: startDate, end: endDate },
    totalDaysInRange: totalDays,
    loggedDaysCount: relevantLogs.length,
    averageSleepMinutes: avgSleepMinutes,
    averageSleepDurationFormatted: avgSleepFormatted,
    totalStudyMinutes: totalStudyMin,
    totalWorkoutMinutes,
    totalWorkoutSessions: relevantWorkouts.length,
    totalReadingMinutes: totalReadingMin,
    totalEntertainmentMinutes: totalEntertainmentMin,
    totalNegativeHabitMinutes: totalNegativeHabitMin,
    totalNegativeMinutes: totalNegativeMin,
    totalNetActivityMinutes: totalNetActivityMin,
    totalPagesRead,
    completedBooksCount,
    averageDayRating,
    habitCompletionRate: overallHabitRate,
    totalHabitsScheduled: totalScheduledAll,
    totalHabitsCompleted: totalCompletedAll,
    current7DayMovingAverageMinutes: latestMovingAvg,
  };

  return {
    summary,
    chartData,
    habitStats,
    weightTrend,
  };
}
