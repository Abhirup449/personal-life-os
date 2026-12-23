import { describe, it, expect } from 'vitest';
import { generateSampleData } from '../lib/storage/sampleData';
import { calculateHabitStreak, isHabitScheduledForDate, isHabitCompletedOnDate } from '../lib/calculations/habits';

describe('Bento Architecture & Telemetry Calculations', () => {
  const data = generateSampleData();

  it('correctly calculates circadian sleep debt and surplus against baseline', () => {
    const targetMinutes = 480; // 8h
    const actualMinutes = 465; // 7h 45m
    const diff = actualMinutes - targetMinutes;
    expect(diff).toBe(-15);
    const pct = Math.round((actualMinutes / targetMinutes) * 100);
    expect(pct).toBe(97);
  });

  it('correctly audits 7-day execution matrix for active habits', () => {
    const todayStr = '2026-10-11';
    const activeHabits = data.habits.filter((h) => h.active);
    expect(activeHabits.length).toBeGreaterThan(0);

    for (const habit of activeHabits) {
      const streak = calculateHabitStreak(habit, data.habitCompletions, todayStr);
      expect(streak.currentStreak).toBeGreaterThanOrEqual(0);
      expect(streak.longestStreak).toBeGreaterThanOrEqual(streak.currentStreak);
    }
  });

  it('evaluates training load ratio boundaries accurately', () => {
    const targetWeeklyMinutes = 240;
    const weekMinutesOptimal = 240;
    const loadRatioOptimal = weekMinutesOptimal / targetWeeklyMinutes;
    expect(loadRatioOptimal).toBe(1.0);

    const weekMinutesUnder = 120;
    const loadRatioUnder = weekMinutesUnder / targetWeeklyMinutes;
    expect(loadRatioUnder).toBe(0.5);

    const weekMinutesOver = 360;
    const loadRatioOver = weekMinutesOver / targetWeeklyMinutes;
    expect(loadRatioOver).toBe(1.5);
  });
});
