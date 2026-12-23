import { describe, it, expect } from 'vitest';
import { calculateSleepDurationMinutes, formatMinutesToHours } from '../lib/calculations/sleep';
import { calculateHabitStreak, calculateHabitCompletionRate, isHabitScheduledForDate } from '../lib/calculations/habits';
import { calculateExerciseVolume, getExerciseProgression } from '../lib/calculations/fitness';
import { calculateAnalyticsSummary } from '../lib/calculations/analytics';
import { Habit, HabitCompletion, Workout, AppData } from '../types';

describe('Sleep Calculation Engine', () => {
  it('calculates duration for sleep within same calendar day', () => {
    // 01:00 to 09:00 = 8 hours (480 minutes)
    expect(calculateSleepDurationMinutes('01:00', '09:00')).toBe(480);
  });

  it('accurately calculates duration crossing midnight', () => {
    // 23:30 to 07:15 = 465 minutes (7h 45m)
    expect(calculateSleepDurationMinutes('23:30', '07:15')).toBe(465);
    // 22:00 to 06:00 = 480 minutes (8h)
    expect(calculateSleepDurationMinutes('22:00', '06:00')).toBe(480);
  });

  it('handles invalid or empty times gracefully', () => {
    expect(calculateSleepDurationMinutes('', '07:00')).toBeUndefined();
    expect(calculateSleepDurationMinutes('invalid', '07:00')).toBeUndefined();
    expect(calculateSleepDurationMinutes(undefined, undefined)).toBeUndefined();
  });

  it('formats minutes into readable hours and minutes', () => {
    expect(formatMinutesToHours(480)).toBe('8h');
    expect(formatMinutesToHours(465)).toBe('7h 45m');
    expect(formatMinutesToHours(30)).toBe('30m');
    expect(formatMinutesToHours(0)).toBe('0m');
  });
});

describe('Habit Streaks & Schedule Calculations', () => {
  const dailyHabit: Habit = {
    id: 'h1',
    name: 'Morning Meditation',
    category: 'Mindset',
    frequency: 'Daily',
    active: true,
    startDate: '2026-10-01',
    createdAt: '2026-10-01',
  };

  const weekdayHabit: Habit = {
    id: 'h2',
    name: 'Gym Workout',
    category: 'Fitness',
    frequency: 'Weekdays',
    active: true,
    startDate: '2026-10-01',
    createdAt: '2026-10-01',
  };

  it('does not schedule days prior to habit startDate', () => {
    expect(isHabitScheduledForDate(dailyHabit, '2026-09-30')).toBe(false);
    expect(isHabitScheduledForDate(dailyHabit, '2026-10-01')).toBe(true);
  });

  it('correctly identifies weekdays vs weekends', () => {
    // 2026-10-09 is Friday, 2026-10-10 is Saturday, 2026-10-11 is Sunday
    expect(isHabitScheduledForDate(weekdayHabit, '2026-10-09')).toBe(true);
    expect(isHabitScheduledForDate(weekdayHabit, '2026-10-10')).toBe(false);
    expect(isHabitScheduledForDate(weekdayHabit, '2026-10-11')).toBe(false);
  });

  it('calculates current streak and longest streak accurately', () => {
    const completions: HabitCompletion[] = [
      { id: 'c1', habitId: 'h1', date: '2026-10-09', completed: true, timestamp: '' },
      { id: 'c2', habitId: 'h1', date: '2026-10-10', completed: true, timestamp: '' },
      { id: 'c3', habitId: 'h1', date: '2026-10-11', completed: true, timestamp: '' },
    ];

    const { currentStreak, longestStreak } = calculateHabitStreak(dailyHabit, completions, '2026-10-11');
    expect(currentStreak).toBe(3);
    expect(longestStreak).toBe(3);
  });

  it('calculates completion rate with correct scheduled denominator', () => {
    // Over a 3-day window: 2026-10-09 (Fri), 2026-10-10 (Sat), 2026-10-11 (Sun)
    // Weekday habit is only scheduled on 2026-10-09 (1 day)!
    const completions: HabitCompletion[] = [
      { id: 'c1', habitId: 'h2', date: '2026-10-09', completed: true, timestamp: '' },
    ];

    const result = calculateHabitCompletionRate(weekdayHabit, completions, '2026-10-09', '2026-10-11');
    expect(result.scheduledCount).toBe(1); // Saturday and Sunday not scheduled!
    expect(result.completedCount).toBe(1);
    expect(result.rate).toBe(100);
  });
});

describe('Fitness Calculations', () => {
  it('calculates exercise volume correctly across multiple sets', () => {
    const exercise = {
      id: 'e1',
      name: 'Bench Press',
      sets: [
        { id: 's1', setNumber: 1, reps: 10, weight: 80, completed: true },
        { id: 's2', setNumber: 2, reps: 8, weight: 85, completed: true },
        { id: 's3', setNumber: 3, reps: 6, weight: 90, completed: false }, // uncompleted ignored
      ],
    };

    // Volume = (10 * 80) + (8 * 85) = 800 + 680 = 1480
    expect(calculateExerciseVolume(exercise)).toBe(1480);
  });

  it('extracts exercise progression chronologically', () => {
    const workouts: Workout[] = [
      {
        id: 'w1',
        date: '2026-10-01',
        name: 'Upper Body A',
        type: 'Strength',
        durationMinutes: 45,
        createdAt: '',
        updatedAt: '',
        exercises: [
          {
            id: 'e1',
            name: 'Barbell Back Squat',
            sets: [{ id: 's1', setNumber: 1, reps: 5, weight: 100, completed: true }],
          },
        ],
      },
      {
        id: 'w2',
        date: '2026-10-08',
        name: 'Upper Body B',
        type: 'Strength',
        durationMinutes: 50,
        createdAt: '',
        updatedAt: '',
        exercises: [
          {
            id: 'e2',
            name: 'Barbell Back Squat',
            sets: [{ id: 's2', setNumber: 1, reps: 5, weight: 105, completed: true }],
          },
        ],
      },
    ];

    const progression = getExerciseProgression(workouts, 'Barbell Back Squat');
    expect(progression.length).toBe(2);
    expect(progression[0].maxWeight).toBe(100);
    expect(progression[1].maxWeight).toBe(105);
  });
});

describe('7-Day Moving Average Baseline Engine', () => {
  it('accurately computes 7-day moving average across trailing days', () => {
    const syntheticData: AppData = {
      schemaVersion: 1,
      settings: {
        userName: 'Tester',
        userTitle: 'Solo Operator',
        theme: 'dark',
        density: 'comfortable',
        defaultWeightUnit: 'kg',
        defaultDistanceUnit: 'km',
        weekStartDay: 1,
        defaultAnalyticsRange: '7d',
      },
      dailyLogs: [
        {
          id: 'l1',
          date: '2026-10-01',
          dayRating: 8,
          studyDurationMinutes: 70,
          workoutDurationMinutes: 0,
          readingDurationMinutes: 0,
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'l2',
          date: '2026-10-02',
          dayRating: 8,
          studyDurationMinutes: 70,
          workoutDurationMinutes: 0,
          readingDurationMinutes: 0,
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'l3',
          date: '2026-10-03',
          dayRating: 8,
          studyDurationMinutes: 70,
          workoutDurationMinutes: 0,
          readingDurationMinutes: 0,
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'l4',
          date: '2026-10-04',
          dayRating: 8,
          studyDurationMinutes: 70,
          workoutDurationMinutes: 0,
          readingDurationMinutes: 0,
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'l5',
          date: '2026-10-05',
          dayRating: 8,
          studyDurationMinutes: 70,
          workoutDurationMinutes: 0,
          readingDurationMinutes: 0,
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'l6',
          date: '2026-10-06',
          dayRating: 8,
          studyDurationMinutes: 70,
          workoutDurationMinutes: 0,
          readingDurationMinutes: 0,
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'l7',
          date: '2026-10-07',
          dayRating: 8,
          studyDurationMinutes: 70,
          workoutDurationMinutes: 0,
          readingDurationMinutes: 0,
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'l8',
          date: '2026-10-08',
          dayRating: 8,
          studyDurationMinutes: 140, // double study on day 8
          workoutDurationMinutes: 0,
          readingDurationMinutes: 0,
          createdAt: '',
          updatedAt: '',
        },
      ],
      workouts: [],
      workoutTemplates: [],
      bodyMeasurements: [],
      knowledgeEntries: [],
      books: [],
      goals: [],
      habits: [],
      habitCompletions: [],
    };

    const { summary, chartData } = calculateAnalyticsSummary(
      syntheticData,
      '2026-10-07',
      '2026-10-08'
    );

    // Day 7 (2026-10-07) trailing 7 days (Oct 1 to Oct 7) has 7 * 70 = 490.
    // 490 / 7 = 70.
    const day7Point = chartData.find((p) => p.date === '2026-10-07');
    expect(day7Point?.movingAverage7d).toBe(70);
    expect(day7Point?.baselineIndicator).toBe(70);

    // Day 8 (2026-10-08) trailing 7 days (Oct 2 to Oct 8) has 6 * 70 + 140 = 560.
    // 560 / 7 = 80.
    const day8Point = chartData.find((p) => p.date === '2026-10-08');
    expect(day8Point?.movingAverage7d).toBe(80);
    expect(day8Point?.baselineIndicator).toBe(80);

    // Summary current 7-day moving average should match day 8: 80
    expect(summary.current7DayMovingAverageMinutes).toBe(80);
  });

  it('demonstrates that entertainment and negative habits directly lower the baseline indicator', () => {
    const dataWithVice: AppData = {
      schemaVersion: 1,
      settings: {
        userName: 'Tester',
        userTitle: 'Solo Operator',
        theme: 'dark',
        density: 'comfortable',
        defaultWeightUnit: 'kg',
        defaultDistanceUnit: 'km',
        weekStartDay: 1,
        defaultAnalyticsRange: '7d',
      },
      dailyLogs: [
        {
          id: 'l1',
          date: '2026-10-01',
          dayRating: 8,
          studyDurationMinutes: 70,
          workoutDurationMinutes: 0,
          readingDurationMinutes: 0,
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'l2',
          date: '2026-10-02',
          dayRating: 8,
          studyDurationMinutes: 70,
          workoutDurationMinutes: 0,
          readingDurationMinutes: 0,
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'l3',
          date: '2026-10-03',
          dayRating: 8,
          studyDurationMinutes: 70,
          workoutDurationMinutes: 0,
          readingDurationMinutes: 0,
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'l4',
          date: '2026-10-04',
          dayRating: 8,
          studyDurationMinutes: 70,
          workoutDurationMinutes: 0,
          readingDurationMinutes: 0,
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'l5',
          date: '2026-10-05',
          dayRating: 8,
          studyDurationMinutes: 70,
          workoutDurationMinutes: 0,
          readingDurationMinutes: 0,
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'l6',
          date: '2026-10-06',
          dayRating: 8,
          studyDurationMinutes: 70,
          workoutDurationMinutes: 0,
          readingDurationMinutes: 0,
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'l7',
          date: '2026-10-07',
          dayRating: 8,
          studyDurationMinutes: 70,
          workoutDurationMinutes: 0,
          readingDurationMinutes: 0,
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'l8',
          date: '2026-10-08',
          dayRating: 8,
          studyDurationMinutes: 140, // 140 min study
          workoutDurationMinutes: 0,
          readingDurationMinutes: 0,
          entertainmentDurationMinutes: 70, // 70 min entertainment logged!
          createdAt: '',
          updatedAt: '',
        },
      ],
      workouts: [],
      workoutTemplates: [],
      bodyMeasurements: [],
      knowledgeEntries: [],
      books: [],
      goals: [],
      habits: [
        {
          id: 'neg-1',
          name: 'Social Media Doomscroll',
          category: 'Vice',
          frequency: 'Daily',
          active: true,
          startDate: '2026-10-01',
          isNegative: true,
          impactMinutes: 35, // 35m penalty
          createdAt: '',
        },
      ],
      habitCompletions: [
        {
          id: 'c-neg',
          habitId: 'neg-1',
          date: '2026-10-08',
          completed: true, // vice committed on Oct 8
          timestamp: '',
        },
      ],
    };

    const { summary, chartData } = calculateAnalyticsSummary(
      dataWithVice,
      '2026-10-07',
      '2026-10-08'
    );

    const day8 = chartData.find((p) => p.date === '2026-10-08')!;
    expect(day8.totalActivityMinutes).toBe(140);
    expect(day8.entertainmentMinutes).toBe(70);
    expect(day8.negativeHabitMinutes).toBe(35);
    expect(day8.totalNegativeMinutes).toBe(105);
    // Net activity = 140 - 105 = 35 minutes!
    expect(day8.netActivityMinutes).toBe(35);

    // Trailing 7 days for Oct 8:
    // Days 2 to 7 (6 days) each had 70 min net = 420 min.
    // Day 8 has 35 min net.
    // Total trailing net = 420 + 35 = 455 min.
    // 455 / 7 = 65 min! (Lowered from 80 min down to 65 min by the vice/entertainment!)
    expect(day8.movingAverage7d).toBe(65);
    expect(day8.baselineIndicator).toBe(65);
    expect(summary.current7DayMovingAverageMinutes).toBe(65);
    expect(summary.totalEntertainmentMinutes).toBe(70);
    expect(summary.totalNegativeHabitMinutes).toBe(35);
  });
});
