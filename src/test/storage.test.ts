import { describe, it, expect, beforeEach } from 'vitest';
import { StorageService } from '../lib/storage/storage';
import { validateBackupJson } from '../lib/export/backup';
import { generateSampleData } from '../lib/storage/sampleData';

describe('Storage & Backup Protocol', () => {
  beforeEach(() => {
    StorageService.resetToSample();
  });

  it('exports valid JSON containing schema version and records', () => {
    const jsonStr = StorageService.exportJson();
    expect(typeof jsonStr).toBe('string');
    const parsed = JSON.parse(jsonStr);
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.dailyLogs.length).toBeGreaterThan(0);
    expect(parsed.habits.length).toBeGreaterThan(0);
  });

  it('validates a correct backup successfully', () => {
    const sample = generateSampleData();
    const result = validateBackupJson(JSON.stringify(sample));
    expect(result.valid).toBe(true);
    expect(result.data).toBeDefined();
    expect(result.summary?.dailyLogs).toBe(sample.dailyLogs.length);
  });

  it('rejects corrupted or incomplete JSON with an informative error', () => {
    const corruptJson = '{"schemaVersion": 1, "dailyLogs": "not an array"}';
    const result = validateBackupJson(corruptJson);
    expect(result.valid).toBe(false);
    expect(result.error).toBeDefined();
  });

  it('preserves existing data when an invalid import is attempted', () => {
    const beforeCount = StorageService.load().dailyLogs.length;
    const corruptJson = '{"invalid": true}';
    const importRes = StorageService.importJson(corruptJson, 'replace');
    expect(importRes.success).toBe(false);

    // Data must not be destroyed
    const afterCount = StorageService.load().dailyLogs.length;
    expect(afterCount).toBe(beforeCount);
  });

  it('allows safe creation and editing of daily logs without duplication', () => {
    const testLog = {
      id: 'test-log-1',
      date: '2026-10-11',
      notesAndReflection: 'Initial notes',
      createdAt: '2026-10-11T10:00:00Z',
      updatedAt: '2026-10-11T10:00:00Z',
    };

    StorageService.saveDailyLog(testLog);
    let currentLogs = StorageService.load().dailyLogs;
    const match = currentLogs.find((l) => l.date === '2026-10-11');
    expect(match).toBeDefined();
    expect(match?.notesAndReflection).toBe('Initial notes');

    // Edit the log
    const updatedLog = {
      ...testLog,
      notesAndReflection: 'Updated evening reflection',
    };
    StorageService.saveDailyLog(updatedLog);

    currentLogs = StorageService.load().dailyLogs;
    const matchingLogs = currentLogs.filter((l) => l.date === '2026-10-11');
    expect(matchingLogs.length).toBe(1); // No duplicates!
    expect(matchingLogs[0].notesAndReflection).toBe('Updated evening reflection');
  });

  it('populates randomized telemetry for past days including sleep, workouts, and study topics', () => {
    const res = StorageService.populatePastDaysData(7);
    const data = StorageService.load();
    expect(data.dailyLogs.length).toBeGreaterThanOrEqual(7);
    expect(data.workouts.length).toBeGreaterThan(0);
    expect(data.habitCompletions.length).toBeGreaterThan(0);

    // Verify recent log has study topics and sleep duration
    const latest = data.dailyLogs[0];
    expect(latest.sleepDurationMinutes).toBeGreaterThan(0);
    expect(latest.studyDurationMinutes).toBeGreaterThan(0);
    expect(latest.studiedTopics?.length).toBeGreaterThan(0);
  });

  it('verifies October 15th telemetry is fully populated across dailyLogs, workouts, and habits', () => {
    StorageService.populatePastDaysData(35);
    const data = StorageService.load();
    const oct15Str = '2026-10-15';
    const oct15Log = data.dailyLogs.find((l) => l.date === oct15Str);
    expect(oct15Log).toBeDefined();
    expect(oct15Log?.sleepDurationMinutes).toBeGreaterThan(0);
    expect(oct15Log?.studyDurationMinutes).toBeGreaterThan(0);
    expect(oct15Log?.studiedTopics?.length).toBeGreaterThan(0);

    const oct15Workout = data.workouts.find((w) => w.date === oct15Str);
    expect(oct15Workout).toBeDefined();

    const oct15Completions = data.habitCompletions.filter((c) => c.date === oct15Str && c.completed);
    expect(oct15Completions.length).toBeGreaterThan(0);
  });
});
