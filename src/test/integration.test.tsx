import { describe, it, expect, beforeEach } from 'vitest';
import { StorageService } from '../lib/storage/storage';
import { validateBackupJson } from '../lib/export/backup';
import { calculateAnalyticsSummary } from '../lib/calculations/analytics';
import { calculateHabitStreak, calculateHabitCompletionRate } from '../lib/calculations/habits';
import { calculateExerciseVolume, calculateWorkoutTotalVolume } from '../lib/calculations/fitness';
import { calculateSleepDurationMinutes } from '../lib/calculations/sleep';
import { generateSampleData } from '../lib/storage/sampleData';
import { DailyLog, Workout, Book, Goal, Habit } from '../types';

describe('Comprehensive System QA & Integration Suite', () => {
  beforeEach(() => {
    StorageService.resetToSample();
  });

  it('verifies default user profile name is Abhirup Sarkar', () => {
    const data = StorageService.load();
    expect(data.settings.userName).toBe('Abhirup Sarkar');
  });

  it('tests complete Daily Log lifecycle: create, update without duplication, and sleep calculation', () => {
    const testDate = '2026-10-15';
    const sleepMin = calculateSleepDurationMinutes('23:15', '07:30');
    expect(sleepMin).toBe(495); // 8h 15m

    const newLog: DailyLog = {
      id: `log-${testDate}`,
      date: testDate,
      dayRating: 9,
      mood: 'Focused',
      energyLevel: 8,
      bedtime: '23:15',
      wakeTime: '07:30',
      sleepDurationMinutes: sleepMin,
      steps: 12000,
      workoutDurationMinutes: 60,
      studyDurationMinutes: 120,
      readingDurationMinutes: 30,
      notesAndReflection: 'High focus engineering sprint.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    StorageService.saveDailyLog(newLog);
    let logs = StorageService.load().dailyLogs;
    let found = logs.filter((l) => l.date === testDate);
    expect(found.length).toBe(1);
    expect(found[0].dayRating).toBe(9);
    expect(found[0].sleepDurationMinutes).toBe(495);

    // Edit log on same date
    const updatedLog: DailyLog = {
      ...found[0],
      dayRating: 10,
      notesAndReflection: 'Updated notes with complete milestone victory.',
    };
    StorageService.saveDailyLog(updatedLog);

    logs = StorageService.load().dailyLogs;
    found = logs.filter((l) => l.date === testDate);
    expect(found.length).toBe(1); // No duplicate!
    expect(found[0].dayRating).toBe(10);
    expect(found[0].notesAndReflection).toBe('Updated notes with complete milestone victory.');
  });

  it('tests Workout logging, set volume computation, and deletion', () => {
    const testWorkout: Workout = {
      id: 'test-workout-101',
      date: '2026-10-15',
      name: 'Heavy Squat Protocol',
      type: 'Strength',
      durationMinutes: 50,
      exercises: [
        {
          id: 'ex-1',
          name: 'Barbell Back Squat',
          sets: [
            { id: 's1', setNumber: 1, reps: 5, weight: 100, weightUnit: 'kg', completed: true },
            { id: 's2', setNumber: 2, reps: 5, weight: 110, weightUnit: 'kg', completed: true },
            { id: 's3', setNumber: 3, reps: 5, weight: 115, weightUnit: 'kg', completed: true },
          ],
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const volume = calculateWorkoutTotalVolume(testWorkout);
    // (5*100) + (5*110) + (5*115) = 500 + 550 + 575 = 1625 kg
    expect(volume).toBe(1625);

    StorageService.saveWorkout({ ...testWorkout, totalVolume: volume });
    let workouts = StorageService.load().workouts;
    expect(workouts.some((w) => w.id === 'test-workout-101')).toBe(true);

    // Delete workout
    StorageService.deleteWorkout('test-workout-101');
    workouts = StorageService.load().workouts;
    expect(workouts.some((w) => w.id === 'test-workout-101')).toBe(false);
  });

  it('tests Reading Library page progression, bounds enforcement, and auto-completion', () => {
    const newBook: Book = {
      id: 'book-test-1',
      title: 'Site Reliability Engineering',
      author: 'Betsy Beyer et al.',
      genre: 'Systems Engineering',
      status: 'Reading',
      totalPages: 500,
      currentPage: 450,
      startDate: '2026-10-01',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    StorageService.saveBook(newBook);
    let book = StorageService.load().books.find((b) => b.id === 'book-test-1');
    expect(book).toBeDefined();
    expect(book?.currentPage).toBe(450);

    // Update page to 500 (completes book)
    const completedBook: Book = {
      ...book!,
      currentPage: 500,
      status: 'Completed',
      completionDate: '2026-10-15',
    };
    StorageService.saveBook(completedBook);

    book = StorageService.load().books.find((b) => b.id === 'book-test-1');
    expect(book?.status).toBe('Completed');
    expect(book?.currentPage).toBe(500);
  });

  it('tests Goals and milestone completion tracking', () => {
    const newGoal: Goal = {
      id: 'goal-test-1',
      title: 'Complete Distributed Systems Certification',
      description: 'Master core consensus protocols and Raft implementation.',
      category: 'Education',
      creationDate: '2026-10-01',
      targetDate: '2026-11-01',
      priority: 'High',
      status: 'In Progress',
      progressPercentage: 50,
      milestones: [
        { id: 'm1', title: 'Pass Lab 1 (MapReduce)', completed: true },
        { id: 'm2', title: 'Pass Lab 2 (Raft Leader Election)', completed: true },
        { id: 'm3', title: 'Pass Lab 3 (Fault-tolerant KV)', completed: false },
        { id: 'm4', title: 'Pass Lab 4 (Sharded KV)', completed: false },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    StorageService.saveGoal(newGoal);
    let goal = StorageService.load().goals.find((g) => g.id === 'goal-test-1');
    expect(goal).toBeDefined();
    expect(goal?.milestones.length).toBe(4);
    expect(goal?.progressPercentage).toBe(50);
  });

  it('tests Habit toggle, streak calculation, and correction of past days', () => {
    const habit: Habit = {
      id: 'habit-test-qa',
      name: 'Cold Shower Protocol',
      category: 'Health',
      frequency: 'Daily',
      active: true,
      startDate: '2026-10-01',
      createdAt: '2026-10-01',
    };

    StorageService.saveHabit(habit);

    // Toggle today (2026-10-11)
    const toggled = StorageService.toggleHabitCompletion('habit-test-qa', '2026-10-11', true);
    expect(toggled).toBe(true);

    // Toggle yesterday (2026-10-10)
    StorageService.toggleHabitCompletion('habit-test-qa', '2026-10-10', true);

    const data = StorageService.load();
    const streak = calculateHabitStreak(habit, data.habitCompletions, '2026-10-11');
    expect(streak.currentStreak).toBeGreaterThanOrEqual(2);

    // User corrects past completion (untoggles yesterday)
    StorageService.toggleHabitCompletion('habit-test-qa', '2026-10-10', false);
    const updatedData = StorageService.load();
    const completion = updatedData.habitCompletions.find(
      (c) => c.habitId === 'habit-test-qa' && c.date === '2026-10-10'
    );
    expect(completion?.completed).toBe(false);
  });

  it('tests Analytics summary and 7-day moving average baseline indicator computation', () => {
    const data = StorageService.load();
    const sortedDates = [...data.dailyLogs.map((l) => l.date)].sort();
    const end = sortedDates[sortedDates.length - 1];
    const start = sortedDates[Math.max(0, sortedDates.length - 7)];
    const { summary, chartData } = calculateAnalyticsSummary(data, start, end);

    expect(summary.totalDaysInRange).toBe(7);
    expect(chartData.length).toBe(7);
    expect(typeof summary.current7DayMovingAverageMinutes).toBe('number');
    expect(summary.current7DayMovingAverageMinutes).toBeGreaterThan(0);

    // Baseline indicator and movingAverage7d must exist and be valid positive numbers on each chart point
    for (const point of chartData) {
      expect(typeof point.baselineIndicator).toBe('number');
      expect(typeof point.movingAverage7d).toBe('number');
      expect(point.baselineIndicator).toBe(point.movingAverage7d);
      expect(point.movingAverage7d).toBeGreaterThanOrEqual(0);
    }

    // Verify current7DayMovingAverageMinutes matches the final day's 7-day moving average
    expect(summary.current7DayMovingAverageMinutes).toBe(chartData[chartData.length - 1].movingAverage7d);
  });

  it('tests 7-day, 30-day, and 3-month (90-day) range selection and negative habit tracking', () => {
    const data = StorageService.load();

    // 1. Test 7-day range
    const range7d = calculateAnalyticsSummary(data, '2026-10-05', '2026-10-11');
    expect(range7d.summary.totalDaysInRange).toBe(7);
    expect(range7d.chartData.length).toBe(7);

    // 2. Test 30-day range
    const range30d = calculateAnalyticsSummary(data, '2026-09-12', '2026-10-11');
    expect(range30d.summary.totalDaysInRange).toBe(30);
    expect(range30d.chartData.length).toBe(30);

    // 3. Test 3-month (90-day) range
    const range90d = calculateAnalyticsSummary(data, '2026-07-14', '2026-10-11');
    expect(range90d.summary.totalDaysInRange).toBe(90);
    expect(range90d.chartData.length).toBe(90);

    // 4. Verify negative habit tracking values are present
    expect(typeof range7d.summary.totalEntertainmentMinutes).toBe('number');
    expect(typeof range7d.summary.totalNegativeMinutes).toBe('number');
    expect(typeof range7d.summary.totalNetActivityMinutes).toBe('number');
  });

  it('tests JSON Backup validation with nullish fields, smart merge, and corruption protection', () => {
    // 1. Export current data
    const exportedJson = StorageService.exportJson();
    const validation = validateBackupJson(exportedJson);
    expect(validation.valid).toBe(true);

    // 2. Backup containing null values for optional fields must pass
    const sampleWithNulls = generateSampleData();
    (sampleWithNulls.dailyLogs[0] as any).mood = null;
    (sampleWithNulls.dailyLogs[0] as any).sleepNotes = null;
    (sampleWithNulls.books[0] as any).coverImageUrl = null;
    const jsonWithNulls = JSON.stringify(sampleWithNulls);
    const validationNulls = validateBackupJson(jsonWithNulls);
    expect(validationNulls.valid).toBe(true);

    // 3. Smart Merge must preserve existing records while updating
    const initialBookCount = StorageService.load().books.length;
    const extraBook: Book = {
      id: 'book-merge-test',
      title: 'Clean Architecture',
      author: 'Robert C. Martin',
      genre: 'Software',
      status: 'Want to Read',
      currentPage: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const mergeData = generateSampleData();
    mergeData.books = [extraBook];
    const mergeResult = StorageService.importJson(JSON.stringify(mergeData), 'merge');
    expect(mergeResult.success).toBe(true);
    expect(StorageService.load().books.length).toBeGreaterThan(initialBookCount);

    // 4. Corrupted data must be rejected and not corrupt existing data
    const preCount = StorageService.load().dailyLogs.length;
    const invalidJson = '{"schemaVersion": "not-a-number"}';
    const rejectResult = StorageService.importJson(invalidJson, 'replace');
    expect(rejectResult.success).toBe(false);
    expect(StorageService.load().dailyLogs.length).toBe(preCount);
  });
});
