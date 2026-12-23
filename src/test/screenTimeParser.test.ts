import { describe, it, expect } from 'vitest';
import {
  parseDurationStringToMinutes,
  classifyScreenTimeName,
  parseScreenTimeText,
} from '../lib/parsers/screenTimeParser';

describe('Screen Time Parsing Engine', () => {
  it('parses various human-readable time durations into exact minutes', () => {
    expect(parseDurationStringToMinutes('2h 30m')).toBe(150);
    expect(parseDurationStringToMinutes('1h45m')).toBe(105);
    expect(parseDurationStringToMinutes('45m')).toBe(45);
    expect(parseDurationStringToMinutes('90 mins')).toBe(90);
    expect(parseDurationStringToMinutes('2 hours 15 minutes')).toBe(135);
    expect(parseDurationStringToMinutes('1.5h')).toBe(90);
    expect(parseDurationStringToMinutes('3:15')).toBe(195);
  });

  it('accurately classifies applications and categories', () => {
    expect(classifyScreenTimeName('YouTube')).toBe('entertainment');
    expect(classifyScreenTimeName('Netflix')).toBe('entertainment');
    expect(classifyScreenTimeName('Social Networking')).toBe('entertainment');
    expect(classifyScreenTimeName('VS Code')).toBe('focus');
    expect(classifyScreenTimeName('Xcode')).toBe('focus');
    expect(classifyScreenTimeName('Productivity & Finance')).toBe('focus');
    expect(classifyScreenTimeName('Kindle')).toBe('reading');
    expect(classifyScreenTimeName('Apple Books')).toBe('reading');
  });

  it('parses multi-line copied Screen Time summary text', () => {
    const rawCopiedText = `
      Productivity & Finance: 3h 15m
      Social & Entertainment: 1h 45m
      Reading: 30m
    `;

    const result = parseScreenTimeText(rawCopiedText, '2026-10-31');
    expect(result.focusMinutes).toBe(195); // 3h 15m
    expect(result.entertainmentMinutes).toBe(105); // 1h 45m
    expect(result.readingMinutes).toBe(30);
    expect(result.totalMinutes).toBe(330);
  });

  it('parses app-by-app breakdowns', () => {
    const rawAppList = `
      VS Code: 2h 30m
      Terminal: 45m
      YouTube: 50m
      Instagram: 25m
      Kindle: 40m
    `;

    const result = parseScreenTimeText(rawAppList, '2026-10-31');
    expect(result.focusMinutes).toBe(195); // 150m + 45m
    expect(result.entertainmentMinutes).toBe(75); // 50m + 25m
    expect(result.readingMinutes).toBe(40);
  });

  it('parses JSON format directly', () => {
    const jsonStr = JSON.stringify({
      date: '2026-10-31',
      studyMinutes: 120,
      entertainmentMinutes: 45,
      readingMinutes: 30,
    });

    const result = parseScreenTimeText(jsonStr);
    expect(result.focusMinutes).toBe(120);
    expect(result.entertainmentMinutes).toBe(45);
    expect(result.readingMinutes).toBe(30);
    expect(result.totalMinutes).toBe(195);
  });
});
