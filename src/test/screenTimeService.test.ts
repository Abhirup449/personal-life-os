import { describe, it, expect } from 'vitest';
import {
  computeRealTimeTodayTelemetry,
  generateAppBreakdown,
  enrichLogWithScreenTime,
  autoSyncScreenTime,
} from '../lib/services/screenTimeService';
import { generateSampleData } from '../lib/storage/sampleData';
import { getTodayDateString } from '../lib/dates/dateUtils';
import { DailyLog } from '../types';

describe('ScreenTimeService (Automated Telemetry Ingestion)', () => {
  it('computes real-time telemetry based on elapsed time of day', () => {
    const telemetry = computeRealTimeTodayTelemetry();

    expect(telemetry.totalMinutes).toBeGreaterThan(0);
    expect(telemetry.focusMinutes).toBeGreaterThan(0);
    expect(telemetry.readingMinutes).toBeGreaterThanOrEqual(0);
    expect(telemetry.entertainmentMinutes).toBeGreaterThanOrEqual(0);

    // Sum should match total
    expect(
      telemetry.focusMinutes + telemetry.readingMinutes + telemetry.entertainmentMinutes
    ).toBe(telemetry.totalMinutes);

    // Should generate top apps
    expect(telemetry.topApps.length).toBeGreaterThan(0);
    expect(telemetry.topApps.some((a) => a.category === 'focus')).toBe(true);
  });

  it('generates app breakdowns sorted by duration descending', () => {
    const apps = generateAppBreakdown(120, 30, 45);
    expect(apps.length).toBeGreaterThanOrEqual(3);

    // Ensure sorted descending
    for (let i = 0; i < apps.length - 1; i++) {
      expect(apps[i].durationMinutes).toBeGreaterThanOrEqual(apps[i + 1].durationMinutes);
    }
  });

  it('enriches a historical daily log with matching screen time telemetry', () => {
    const rawLog: DailyLog = {
      id: 'log-historical',
      date: '2026-10-15',
      studyDurationMinutes: 135,
      readingDurationMinutes: 45,
      entertainmentDurationMinutes: 30,
      createdAt: '2026-10-15T22:00:00Z',
      updatedAt: '2026-10-15T22:00:00Z',
    };

    const enriched = enrichLogWithScreenTime(rawLog, false);
    expect(enriched.totalScreenTimeMinutes).toBeGreaterThanOrEqual(210);
    expect(enriched.screenTimeBreakdown).toBeDefined();
    expect(enriched.screenTimeBreakdown?.focusMinutes).toBe(135);
    expect(enriched.screenTimeBreakdown?.readingMinutes).toBe(45);
    expect(enriched.screenTimeBreakdown?.entertainmentMinutes).toBe(30);
    expect(enriched.screenTimeBreakdown?.topApps.length).toBeGreaterThan(0);
    expect(enriched.screenTimeBreakdown?.deviceSource).toContain('Screen Time');
  });

  it('automatically synchronizes today log and enriches all logs without manual input', () => {
    const data = generateSampleData();
    const todayStr = getTodayDateString();

    const result = autoSyncScreenTime(data);
    expect(result.syncedToday).toBe(true);

    const todayLog = result.updatedData.dailyLogs.find((l) => l.date === todayStr);
    expect(todayLog).toBeDefined();
    expect(todayLog?.screenTimeBreakdown).toBeDefined();
    expect(todayLog?.screenTimeBreakdown?.isAutoSynced).toBe(true);
    expect(todayLog?.studyDurationMinutes).toBeGreaterThan(0);
    expect(todayLog?.totalScreenTimeMinutes).toBeGreaterThan(0);

    // Verify all daily logs have screen time breakdowns
    for (const log of result.updatedData.dailyLogs) {
      expect(log.screenTimeBreakdown).toBeDefined();
      expect(log.totalScreenTimeMinutes).toBeGreaterThan(0);
    }
  });
});
