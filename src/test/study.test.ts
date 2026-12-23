import { describe, it, expect, beforeEach } from 'vitest';
import { StorageService } from '../lib/storage/storage';
import { getDefaultStudyTopics, getDefaultStudySettings } from '../lib/storage/studyData';
import { getTodayDateString } from '../lib/dates/dateUtils';

describe('NDT Study Tracker Data & Storage Service', () => {
  beforeEach(() => {
    StorageService.resetStudyTopicsToBaseline();
  });

  it('correctly initializes the 15 topics directly from the study notebook', () => {
    const topics = getDefaultStudyTopics();
    expect(topics.length).toBe(15);

    // Group counts
    const groupA = topics.filter((t) => t.section === 'A');
    const groupB = topics.filter((t) => t.section === 'B');
    const groupC = topics.filter((t) => t.section === 'C');
    expect(groupA.length).toBe(2);
    expect(groupB.length).toBe(10);
    expect(groupC.length).toBe(3);

    // Section A notebook benchmarks
    const smt = topics.find((t) => t.code === 'SMT-TC 1A');
    expect(smt).toBeDefined();
    expect(smt?.completionPercentage).toBe(90);
    expect(smt?.isStarred).toBe(true);

    const cp189 = topics.find((t) => t.code === 'CP 189');
    expect(cp189).toBeDefined();
    expect(cp189?.completionPercentage).toBe(45);
    expect(cp189?.isStarred).toBe(true);

    // Section B notebook benchmarks: MT has checkmark ✓ (100% complete)
    const mt = topics.find((t) => t.code === 'MT');
    expect(mt).toBeDefined();
    expect(mt?.completionPercentage).toBe(100);
    expect(mt?.isCompleted).toBe(true);
    expect(mt?.isStarred).toBe(true);

    // Core Starred Methods in notebook: RT, UT, MT, PT
    const rt = topics.find((t) => t.code === 'RT');
    const ut = topics.find((t) => t.code === 'UT');
    const pt = topics.find((t) => t.code === 'PT');
    expect(rt?.isStarred).toBe(true);
    expect(ut?.isStarred).toBe(true);
    expect(pt?.isStarred).toBe(true);

    // Non-destructive testing overview in Section C
    const ndtOverview = topics.find((t) => t.code === 'Nondestructive testing');
    expect(ndtOverview).toBeDefined();
    expect(ndtOverview?.section).toBe('C');
  });

  it('updates topic completion percentage and mastery confidence level', () => {
    const data = StorageService.load();
    const rtTopic = data.studyTopics?.find((t) => t.code === 'RT');
    expect(rtTopic).toBeDefined();

    StorageService.updateStudyProgress(rtTopic!.id, 80);
    const updatedData = StorageService.load();
    const updatedRt = updatedData.studyTopics?.find((t) => t.code === 'RT');

    expect(updatedRt?.completionPercentage).toBe(80);
    expect(updatedRt?.confidenceLevel).toBe('High');
    expect(updatedRt?.isCompleted).toBe(false);

    // Mark 100%
    StorageService.updateStudyProgress(rtTopic!.id, 100);
    const completedData = StorageService.load();
    const completedRt = completedData.studyTopics?.find((t) => t.code === 'RT');
    expect(completedRt?.completionPercentage).toBe(100);
    expect(completedRt?.isCompleted).toBe(true);
    expect(completedRt?.confidenceLevel).toBe('Mastered');
  });

  it('toggles priority star on topics', () => {
    const data = StorageService.load();
    const vtTopic = data.studyTopics?.find((t) => t.code === 'VT');
    expect(vtTopic?.isStarred).toBe(false);

    const newState = StorageService.toggleStudyStarred(vtTopic!.id);
    expect(newState).toBe(true);

    const updatedData = StorageService.load();
    const updatedVt = updatedData.studyTopics?.find((t) => t.code === 'VT');
    expect(updatedVt?.isStarred).toBe(true);
  });

  it('toggles syllabus subtopics and dynamically updates topic progress', () => {
    const data = StorageService.load();
    const cpTopic = data.studyTopics?.find((t) => t.code === 'CP 189');
    expect(cpTopic).toBeDefined();
    const subtopicId = cpTopic!.subtopics[3].id; // uncompleted subtopic

    StorageService.toggleStudySubtopic(cpTopic!.id, subtopicId);

    const updatedData = StorageService.load();
    const updatedCp = updatedData.studyTopics?.find((t) => t.code === 'CP 189');
    const targetSub = updatedCp?.subtopics.find((s) => s.id === subtopicId);
    expect(targetSub?.completed).toBe(true);
  });

  it('logs study sessions, increments hours, and automatically syncs to daily log', () => {
    const data = StorageService.load();
    const utTopic = data.studyTopics?.find((t) => t.code === 'UT');
    expect(utTopic).toBeDefined();

    const initialHours = utTopic?.studyHoursTotal || 0;
    const todayStr = getTodayDateString();

    StorageService.logStudySession(utTopic!.id, 45, 'Mastered Snell\'s law angle beam refraction');

    const updatedData = StorageService.load();
    const updatedUt = updatedData.studyTopics?.find((t) => t.code === 'UT');
    expect(updatedUt?.studyHoursTotal).toBeGreaterThan(initialHours);
    expect(updatedUt?.lastStudiedDate).toBe(todayStr);

    // Verify today's daily log was enriched with study duration and topic
    const todayLog = updatedData.dailyLogs.find((l) => l.date === todayStr);
    expect(todayLog).toBeDefined();
    expect(todayLog?.studyDurationMinutes).toBeGreaterThanOrEqual(45);
    expect(todayLog?.topicsStudied).toContain(updatedUt?.shortName || updatedUt?.code);
  });

  it('resets topics cleanly back to the notebook baseline', () => {
    const data = StorageService.load();
    const smtTopic = data.studyTopics?.find((t) => t.code === 'SMT-TC 1A');
    StorageService.updateStudyProgress(smtTopic!.id, 10); // modify from 90% to 10%

    StorageService.resetStudyTopicsToBaseline();
    const resetData = StorageService.load();
    const resetSmt = resetData.studyTopics?.find((t) => t.code === 'SMT-TC 1A');
    expect(resetSmt?.completionPercentage).toBe(90);
    expect(resetSmt?.isStarred).toBe(true);
  });
});
