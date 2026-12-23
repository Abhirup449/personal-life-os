import { AppData, DailyLog, Workout, KnowledgeEntry, Book, Goal, Habit, HabitCompletion, BodyMeasurement, WorkoutTemplate, AppSettings, StudyTopicItem, StudySettings } from '../../types';
import { generateSampleData } from './sampleData';
import { validateBackupJson } from '../export/backup';
import { getTodayDateString } from '../dates/dateUtils';
import { ScreenTimeParseResult } from '../parsers/screenTimeParser';
import { autoSyncScreenTime, enrichLogWithScreenTime } from '../services/screenTimeService';
import { getDefaultStudyTopics, getDefaultStudySettings } from './studyData';

export const STORAGE_KEY = 'personal-life-os:data:v1';

export class StorageService {
  private static cachedData: AppData | null = null;
  private static listeners: Set<(data: AppData) => void> = new Set();

  /**
   * Subscribe to data mutations
   */
  public static subscribe(listener: (data: AppData) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private static notifyListeners(data: AppData) {
    this.cachedData = data;
    this.listeners.forEach((listener) => {
      try {
        listener(data);
      } catch (err) {
        console.error('Error notifying storage listener:', err);
      }
    });
  }

  /**
   * Loads the current application data from localStorage.
   * If empty or corrupt, cleanly initializes with sample data.
   */
  public static load(): AppData {
    if (this.cachedData) {
      return this.cachedData;
    }

    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return generateSampleData();
      }

      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = generateSampleData();
        this.save(initial);
        return initial;
      }

      const parsed = JSON.parse(raw);
      // Basic schema check
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.dailyLogs) && Array.isArray(parsed.habits)) {
        this.cachedData = parsed as AppData;

        // Auto-backfill check: Ensure telemetry covers the full 30-day window (including Oct 15th and prior)
        const hasExtendedHistory = parsed.dailyLogs.length >= 28;
        if (!hasExtendedHistory) {
          this.populatePastDaysData(30);
        }

        // Automated Screen Time Telemetry Ingestion:
        // Automatically syncs today's live screen time and ensures all past logs have telemetry attached
        const { updatedData, syncedToday } = autoSyncScreenTime(this.cachedData);
        if (syncedToday) {
          this.cachedData = updatedData;
        }

        // Ensure study topics and settings are hydrated from study notebook baseline
        let studyHydrated = false;
        if (!Array.isArray(this.cachedData.studyTopics) || this.cachedData.studyTopics.length === 0) {
          this.cachedData.studyTopics = getDefaultStudyTopics();
          studyHydrated = true;
        }
        if (!this.cachedData.studySettings) {
          this.cachedData.studySettings = getDefaultStudySettings();
          studyHydrated = true;
        }

        if ((syncedToday || studyHydrated) && typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.cachedData));
        }

        return this.cachedData;
      } else {
        console.warn('Storage data corrupted or incompatible version, reinitializing with sample data');
        const fallback = generateSampleData();
        this.save(fallback);
        return fallback;
      }
    } catch (err) {
      console.error('Failed to parse stored data from localStorage:', err);
      const fallback = generateSampleData();
      return fallback;
    }
  }

  /**
   * Persists application data to localStorage and notifies reactive listeners.
   */
  public static save(data: AppData): boolean {
    try {
      this.cachedData = data;
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
      this.notifyListeners(data);
      return true;
    } catch (err) {
      console.error('Failed to write to localStorage:', err);
      return false;
    }
  }

  /**
   * Computes approximate storage size formatted in KB or MB
   */
  public static getStorageEstimate(): { usedBytes: number; formatted: string } {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return { usedBytes: 0, formatted: '0 KB' };
      }
      const raw = window.localStorage.getItem(STORAGE_KEY) || '';
      const bytes = new Blob([raw]).size;
      if (bytes < 1024) {
        return { usedBytes: bytes, formatted: `${bytes} B` };
      } else if (bytes < 1024 * 1024) {
        return { usedBytes: bytes, formatted: `${(bytes / 1024).toFixed(1)} KB` };
      } else {
        return { usedBytes: bytes, formatted: `${(bytes / (1024 * 1024)).toFixed(2)} MB` };
      }
    } catch {
      return { usedBytes: 0, formatted: 'Unknown' };
    }
  }

  /**
   * Exports full data store as a JSON backup string
   */
  public static exportJson(): string {
    const current = this.load();
    const payload: AppData = {
      ...current,
      exportedAt: new Date().toISOString(),
    };
    return JSON.stringify(payload, null, 2);
  }

  /**
   * Imports JSON backup with validation and replace/merge options
   */
  public static importJson(
    jsonStr: string,
    mode: 'replace' | 'merge' = 'replace'
  ): { success: boolean; message: string; summary?: any } {
    const validation = validateBackupJson(jsonStr);
    if (!validation.valid || !validation.data) {
      return {
        success: false,
        message: validation.error || 'Invalid backup structure',
      };
    }

    const imported = validation.data;

    if (mode === 'replace') {
      this.save(imported);
      return {
        success: true,
        message: 'Successfully restored all records from backup file.',
        summary: validation.summary,
      };
    } else {
      // Merge records by ID (imported updates or appends)
      const current = this.load();

      const mergeById = <T extends { id: string }>(currentList: T[], incomingList: T[]): T[] => {
        const map = new Map<string, T>();
        for (const item of currentList) map.set(item.id, item);
        for (const item of incomingList) map.set(item.id, item);
        return Array.from(map.values());
      };

      const merged: AppData = {
        schemaVersion: Math.max(current.schemaVersion, imported.schemaVersion),
        exportedAt: imported.exportedAt,
        settings: { ...current.settings, ...imported.settings },
        dailyLogs: mergeById(current.dailyLogs, imported.dailyLogs),
        workouts: mergeById(current.workouts, imported.workouts),
        workoutTemplates: mergeById(current.workoutTemplates || [], imported.workoutTemplates || []),
        bodyMeasurements: mergeById(current.bodyMeasurements || [], imported.bodyMeasurements || []),
        knowledgeEntries: mergeById(current.knowledgeEntries, imported.knowledgeEntries),
        books: mergeById(current.books, imported.books),
        goals: mergeById(current.goals, imported.goals),
        habits: mergeById(current.habits, imported.habits),
        habitCompletions: mergeById(current.habitCompletions, imported.habitCompletions),
      };

      this.save(merged);
      return {
        success: true,
        message: 'Successfully merged records from backup with existing data.',
        summary: validation.summary,
      };
    }
  }

  /**
   * Reset data to realistic sample data
   */
  public static resetToSample(): void {
    const sample = generateSampleData();
    const { updatedData } = autoSyncScreenTime(sample);
    this.save(updatedData);
  }

  /**
   * Automatically polls or updates device screen time telemetry for today.
   */
  public static syncCurrentScreenTime(): AppData {
    const current = this.cachedData || this.load();
    const { updatedData } = autoSyncScreenTime(current);
    this.save(updatedData);
    return updatedData;
  }

  /**
   * Populates realistic randomized telemetry for past days (e.g. past 30 days).
   * Generates diverse sleep metrics, study topics, workout loads, reading delta, and habit completions.
   */
  public static populatePastDaysData(daysCount = 30): {
    addedLogs: number;
    addedWorkouts: number;
    addedCompletions: number;
  } {
    const current = this.cachedData || this.load();
    const today = new Date();

    const TOPIC_PRESETS = [
      { name: 'Distributed Systems & Raft Consensus', minutes: 75, retention: 9, mastery: 'Proficient' as const, notes: 'Covered leader election terms and append entries RPC flow.' },
      { name: 'TypeScript Type-Level Metaprogramming', minutes: 55, retention: 9, mastery: 'Mastered' as const, notes: 'Recursive conditional types and distributive conditional mappings.' },
      { name: 'Vector Indexing (HNSW) & Semantic Search', minutes: 60, retention: 8, mastery: 'Proficient' as const, notes: 'Hierarchical navigable small world graphs vs inverted file index.' },
      { name: 'CRDTs & Local-First State Convergence', minutes: 65, retention: 8, mastery: 'Developing' as const, notes: 'Understood state-based vs operation-based conflict resolution.' },
      { name: 'Database Query Optimizers & Index Scans', minutes: 50, retention: 7, mastery: 'Developing' as const, notes: 'Clustered vs non-clustered index trade-offs and write amplification.' },
      { name: 'Cache Invalidation & Multi-Tier Caching', minutes: 45, retention: 8, mastery: 'Proficient' as const, notes: 'Cache-aside vs write-through latency overhead in edge nodes.' },
      { name: 'High Output Management & Leverage Ratios', minutes: 40, retention: 9, mastery: 'Proficient' as const, notes: 'Managerial leverage equation and task-relevant maturity.' },
      { name: 'Linux Kernel eBPF Probes & Tracing', minutes: 70, retention: 8, mastery: 'Developing' as const, notes: 'Wrote kprobe filter for tracking TCP retransmits and socket buffer drops.' },
    ];

    const WORKOUT_PRESETS = [
      {
        name: 'Upper Body Hypertrophy (Push/Pull)',
        type: 'Strength' as const,
        duration: 55,
        exercises: [
          {
            id: 'ex-1',
            name: 'Barbell Incline Bench Press',
            sets: [
              { id: 's-1-1', setNumber: 1, reps: 8, weight: 80, weightUnit: 'kg' as const, rpe: 8, completed: true },
              { id: 's-1-2', setNumber: 2, reps: 8, weight: 80, weightUnit: 'kg' as const, rpe: 8.5, completed: true },
              { id: 's-1-3', setNumber: 3, reps: 7, weight: 80, weightUnit: 'kg' as const, rpe: 9, completed: true },
            ],
          },
          {
            id: 'ex-2',
            name: 'Weighted Pull-Ups',
            sets: [
              { id: 's-2-1', setNumber: 1, reps: 6, weight: 15, weightUnit: 'kg' as const, rpe: 8, completed: true },
              { id: 's-2-2', setNumber: 2, reps: 6, weight: 15, weightUnit: 'kg' as const, rpe: 8.5, completed: true },
            ],
          },
        ],
      },
      {
        name: 'Lower Body Strength & Posterior Chain',
        type: 'Strength' as const,
        duration: 50,
        exercises: [
          {
            id: 'ex-3',
            name: 'Barbell Back Squat',
            sets: [
              { id: 's-3-1', setNumber: 1, reps: 5, weight: 110, weightUnit: 'kg' as const, rpe: 8, completed: true },
              { id: 's-3-2', setNumber: 2, reps: 5, weight: 110, weightUnit: 'kg' as const, rpe: 8.5, completed: true },
              { id: 's-3-3', setNumber: 3, reps: 5, weight: 110, weightUnit: 'kg' as const, rpe: 9, completed: true },
            ],
          },
          {
            id: 'ex-4',
            name: 'Romanian Deadlifts',
            sets: [
              { id: 's-4-1', setNumber: 1, reps: 8, weight: 100, weightUnit: 'kg' as const, rpe: 8, completed: true },
              { id: 's-4-2', setNumber: 2, reps: 8, weight: 100, weightUnit: 'kg' as const, rpe: 8.5, completed: true },
            ],
          },
        ],
      },
      {
        name: 'Cardio Engine & Zone 2 Base',
        type: 'Cardio' as const,
        duration: 40,
        distance: 6.5,
        distanceUnit: 'km' as const,
        exercises: [],
      },
      {
        name: 'Overhead Press & Deltoids',
        type: 'Strength' as const,
        duration: 45,
        exercises: [
          {
            id: 'ex-5',
            name: 'Standing Overhead Barbell Press',
            sets: [
              { id: 's-5-1', setNumber: 1, reps: 6, weight: 55, weightUnit: 'kg' as const, rpe: 8, completed: true },
              { id: 's-5-2', setNumber: 2, reps: 6, weight: 55, weightUnit: 'kg' as const, rpe: 8.5, completed: true },
              { id: 's-5-3', setNumber: 3, reps: 5, weight: 55, weightUnit: 'kg' as const, rpe: 9, completed: true },
            ],
          },
        ],
      },
    ];

    const SLEEP_CONFIGS = [
      { duration: 480, bedtime: '23:15', wakeTime: '07:15', quality: 8 as const, mood: 'Focused & Energized', dayRating: 9 as const },
      { duration: 465, bedtime: '23:30', wakeTime: '07:15', quality: 8 as const, mood: 'Calm & Steady', dayRating: 8 as const },
      { duration: 435, bedtime: '00:00', wakeTime: '07:15', quality: 7 as const, mood: 'Productive', dayRating: 7 as const, entertainmentMin: 45, entNote: 'Streamed video teardown late night.' },
      { duration: 495, bedtime: '22:45', wakeTime: '07:00', quality: 9 as const, mood: 'Peak Flow', dayRating: 10 as const },
      { duration: 450, bedtime: '23:30', wakeTime: '07:00', quality: 8 as const, mood: 'High Clarity', dayRating: 8 as const },
      { duration: 420, bedtime: '00:15', wakeTime: '07:15', quality: 7 as const, mood: 'Moderate Energy', dayRating: 7 as const, entertainmentMin: 60, entNote: 'Tech documentary binge.' },
      { duration: 480, bedtime: '23:00', wakeTime: '07:00', quality: 8 as const, mood: 'Disciplined', dayRating: 9 as const },
    ];

    const newLogs: DailyLog[] = [...current.dailyLogs];
    const newWorkouts: Workout[] = [...current.workouts];
    const newCompletions: HabitCompletion[] = [...current.habitCompletions];
    let addedLogs = 0;
    let addedWorkouts = 0;
    let addedCompletions = 0;

    const daysToGenerate = Math.min(daysCount, 45);

    for (let i = 0; i < daysToGenerate; i++) {
      const dateObj = new Date(today);
      dateObj.setDate(dateObj.getDate() - i);
      const dateStr = dateObj.toISOString().slice(0, 10);

      const sleepCfg = SLEEP_CONFIGS[i % SLEEP_CONFIGS.length];
      const topic1 = TOPIC_PRESETS[(i * 2) % TOPIC_PRESETS.length];
      const topic2 = TOPIC_PRESETS[(i * 2 + 1) % TOPIC_PRESETS.length];
      const hasWorkout = i % 2 === 0 || i === 1 || i === 5;
      const workoutDuration = hasWorkout ? (i % 3 === 0 ? 55 : i % 3 === 1 ? 50 : 45) : 0;
      const readingDuration = 25 + (i * 5) % 20;

      const logData: DailyLog = {
        id: `log-${dateStr}`,
        date: dateStr,
        isSample: true,
        dayRating: sleepCfg.dayRating,
        mood: sleepCfg.mood,
        energyLevel: sleepCfg.dayRating >= 8 ? 8 : 7,
        notesAndReflection: `Telemetry logged for ${dateStr}. Maintained focused deep work rhythm and strict protocol consistency.`,
        bedtime: sleepCfg.bedtime,
        wakeTime: sleepCfg.wakeTime,
        sleepDurationMinutes: sleepCfg.duration,
        sleepQuality: sleepCfg.quality,
        sleepNotes: 'Restorative circadian rhythm alignment.',
        steps: 8200 + (i * 730) % 4500,
        workoutDurationMinutes: workoutDuration,
        studyDurationMinutes: topic1.minutes + (i % 2 === 0 ? topic2.minutes : 0),
        readingDurationMinutes: readingDuration,
        entertainmentDurationMinutes: sleepCfg.entertainmentMin || 0,
        negativeHabitNotes: sleepCfg.entNote,
        topicsStudied: i % 2 === 0 ? [topic1.name, topic2.name] : [topic1.name],
        studiedTopics: [
          {
            id: `topic-${dateStr}-1`,
            name: topic1.name,
            durationMinutes: topic1.minutes,
            retentionRating: topic1.retention,
            masteryLevel: topic1.mastery,
            notes: topic1.notes,
          },
          ...(i % 2 === 0
            ? [
                {
                  id: `topic-${dateStr}-2`,
                  name: topic2.name,
                  durationMinutes: topic2.minutes,
                  retentionRating: topic2.retention,
                  masteryLevel: topic2.mastery,
                  notes: topic2.notes,
                },
              ]
            : []),
        ],
        mainLearningCompleted: `Studied ${topic1.name}.`,
        keyTakeaway: topic1.notes,
        whatWentWell: 'High attention span and zero context fragmentation.',
        whatWentPoorly: sleepCfg.entertainmentMin ? 'Slightly delayed bedtime due to video stream.' : 'None noted.',
        whatDidILearn: topic1.name,
        whatShouldIImproveTomorrow: 'Maintain consistent evening wind-down anchor.',
        mostImportantTaskTomorrow: 'Deep architectural focus session.',
        createdAt: `${dateStr}T22:00:00Z`,
        updatedAt: `${dateStr}T22:00:00Z`,
      };

      const enrichedLog = enrichLogWithScreenTime(logData, false);

      const existingLogIdx = newLogs.findIndex((l) => l.date === dateStr);
      if (existingLogIdx >= 0) {
        newLogs[existingLogIdx] = enrichedLog;
      } else {
        newLogs.push(enrichedLog);
        addedLogs++;
      }

      // Add workout session for workout days
      if (hasWorkout) {
        const workoutPreset = WORKOUT_PRESETS[i % WORKOUT_PRESETS.length];
        const workoutId = `workout-${dateStr}`;
        const existingWorkoutIdx = newWorkouts.findIndex((w) => w.date === dateStr);
        const workoutObj: Workout = {
          id: workoutId,
          date: dateStr,
          isSample: true,
          name: workoutPreset.name,
          type: workoutPreset.type,
          durationMinutes: workoutPreset.duration,
          exercises: workoutPreset.exercises,
          distance: workoutPreset.distance,
          distanceUnit: workoutPreset.distanceUnit,
          totalVolume: workoutPreset.type === 'Strength' ? 3200 + i * 250 : undefined,
          createdAt: `${dateStr}T18:00:00Z`,
          updatedAt: `${dateStr}T18:00:00Z`,
        };

        if (existingWorkoutIdx >= 0) {
          newWorkouts[existingWorkoutIdx] = workoutObj;
        } else {
          newWorkouts.push(workoutObj);
          addedWorkouts++;
        }
      }

      // Habit completions for all active habits
      for (const habit of current.habits) {
        if (habit.active) {
          // 85% completion probability to ensure active streaks
          const isDone = (i + habit.name.length) % 5 !== 0;
          if (isDone) {
            const key = `${habit.id}:${dateStr}`;
            const existingCompIdx = newCompletions.findIndex(
              (c) => c.habitId === habit.id && c.date === dateStr
            );
            const compObj: HabitCompletion = {
              id: `comp-${key}`,
              habitId: habit.id,
              date: dateStr,
              completed: true,
              timestamp: `${dateStr}T20:00:00Z`,
            };
            if (existingCompIdx >= 0) {
              newCompletions[existingCompIdx] = compObj;
            } else {
              newCompletions.push(compObj);
              addedCompletions++;
            }
          }
        }
      }
    }

    newLogs.sort((a, b) => b.date.localeCompare(a.date));
    newWorkouts.sort((a, b) => b.date.localeCompare(a.date));

    const updatedData: AppData = {
      ...current,
      dailyLogs: newLogs,
      workouts: newWorkouts,
      habitCompletions: newCompletions,
    };

    this.save(updatedData);
    return { addedLogs, addedWorkouts, addedCompletions };
  }

  /**
   * Completely clear all user data (leaves empty lists)
   */
  public static clearAll(): void {
    const empty: AppData = {
      schemaVersion: 1,
      settings: {
        theme: 'dark',
        density: 'comfortable',
        defaultWeightUnit: 'kg',
        defaultDistanceUnit: 'km',
        weekStartDay: 1,
        defaultAnalyticsRange: '30d',
        userName: 'Abhirup Sarkar',
        userTitle: 'Personal Command Center',
      },
      dailyLogs: [],
      workouts: [],
      workoutTemplates: [],
      bodyMeasurements: [],
      knowledgeEntries: [],
      books: [],
      goals: [],
      habits: [],
      habitCompletions: [],
    };
    this.save(empty);
  }

  // --- ENTITY-SPECIFIC HELPERS ---

  // Daily Log
  public static saveDailyLog(log: DailyLog): void {
    const data = this.load();
    const existingIndex = data.dailyLogs.findIndex((l) => l.date === log.date || l.id === log.id);
    let updatedLogs: DailyLog[];
    if (existingIndex >= 0) {
      updatedLogs = [...data.dailyLogs];
      updatedLogs[existingIndex] = { ...log, updatedAt: new Date().toISOString() };
    } else {
      updatedLogs = [log, ...data.dailyLogs];
    }
    this.save({ ...data, dailyLogs: updatedLogs });
  }

  /**
   * Imports parsed screen time metrics into the specified date's daily log.
   * Maps focus minutes to studyDurationMinutes, entertainment to entertainmentDurationMinutes,
   * and reading to readingDurationMinutes.
   */
  public static importScreenTime(parsed: ScreenTimeParseResult): { success: boolean; date: string; updatedLog: DailyLog } {
    const data = this.load();
    const dateStr = parsed.date;
    const existingIndex = data.dailyLogs.findIndex((l) => l.date === dateStr);
    
    let baseLog: DailyLog;
    if (existingIndex >= 0) {
      baseLog = data.dailyLogs[existingIndex];
    } else {
      baseLog = {
        id: `log-${dateStr}`,
        date: dateStr,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    const updatedLog: DailyLog = {
      ...baseLog,
      studyDurationMinutes: (baseLog.studyDurationMinutes || 0) + parsed.focusMinutes,
      entertainmentDurationMinutes: (baseLog.entertainmentDurationMinutes || 0) + parsed.entertainmentMinutes,
      readingDurationMinutes: (baseLog.readingDurationMinutes || 0) + parsed.readingMinutes,
      negativeHabitNotes: parsed.entertainmentMinutes > 0
        ? (baseLog.negativeHabitNotes ? `${baseLog.negativeHabitNotes} • Screen Time: ${parsed.entertainmentMinutes}m entertainment/social` : `Screen Time: ${parsed.entertainmentMinutes}m entertainment/social`)
        : baseLog.negativeHabitNotes,
      updatedAt: new Date().toISOString(),
    };

    let updatedLogs: DailyLog[];
    if (existingIndex >= 0) {
      updatedLogs = [...data.dailyLogs];
      updatedLogs[existingIndex] = updatedLog;
    } else {
      updatedLogs = [updatedLog, ...data.dailyLogs];
      updatedLogs.sort((a, b) => b.date.localeCompare(a.date));
    }

    this.save({ ...data, dailyLogs: updatedLogs });
    return { success: true, date: dateStr, updatedLog };
  }

  public static deleteDailyLog(id: string): void {
    const data = this.load();
    this.save({
      ...data,
      dailyLogs: data.dailyLogs.filter((l) => l.id !== id),
    });
  }

  // Workout
  public static saveWorkout(workout: Workout): void {
    const data = this.load();
    const existingIndex = data.workouts.findIndex((w) => w.id === workout.id);
    let updatedWorkouts: Workout[];
    if (existingIndex >= 0) {
      updatedWorkouts = [...data.workouts];
      updatedWorkouts[existingIndex] = { ...workout, updatedAt: new Date().toISOString() };
    } else {
      updatedWorkouts = [workout, ...data.workouts];
    }
    this.save({ ...data, workouts: updatedWorkouts });
  }

  public static deleteWorkout(id: string): void {
    const data = this.load();
    this.save({
      ...data,
      workouts: data.workouts.filter((w) => w.id !== id),
    });
  }

  // Workout Templates
  public static saveWorkoutTemplate(template: WorkoutTemplate): void {
    const data = this.load();
    const templates = data.workoutTemplates || [];
    const index = templates.findIndex((t) => t.id === template.id);
    let updated: WorkoutTemplate[];
    if (index >= 0) {
      updated = [...templates];
      updated[index] = template;
    } else {
      updated = [...templates, template];
    }
    this.save({ ...data, workoutTemplates: updated });
  }

  public static deleteWorkoutTemplate(id: string): void {
    const data = this.load();
    this.save({
      ...data,
      workoutTemplates: (data.workoutTemplates || []).filter((t) => t.id !== id),
    });
  }

  // Body Measurements
  public static saveBodyMeasurement(measurement: BodyMeasurement): void {
    const data = this.load();
    const measurements = data.bodyMeasurements || [];
    const index = measurements.findIndex((m) => m.id === measurement.id);
    let updated: BodyMeasurement[];
    if (index >= 0) {
      updated = [...measurements];
      updated[index] = measurement;
    } else {
      updated = [measurement, ...measurements];
    }
    this.save({ ...data, bodyMeasurements: updated });
  }

  public static deleteBodyMeasurement(id: string): void {
    const data = this.load();
    this.save({
      ...data,
      bodyMeasurements: (data.bodyMeasurements || []).filter((m) => m.id !== id),
    });
  }

  // Knowledge Entry
  public static saveKnowledgeEntry(entry: KnowledgeEntry): void {
    const data = this.load();
    const index = data.knowledgeEntries.findIndex((e) => e.id === entry.id);
    let updated: KnowledgeEntry[];
    if (index >= 0) {
      updated = [...data.knowledgeEntries];
      updated[index] = { ...entry, updatedAt: new Date().toISOString() };
    } else {
      updated = [entry, ...data.knowledgeEntries];
    }
    this.save({ ...data, knowledgeEntries: updated });
  }

  public static deleteKnowledgeEntry(id: string): void {
    const data = this.load();
    this.save({
      ...data,
      knowledgeEntries: data.knowledgeEntries.filter((e) => e.id !== id),
    });
  }

  // Book
  public static saveBook(book: Book): void {
    const data = this.load();
    const index = data.books.findIndex((b) => b.id === book.id);
    let updated: Book[];
    if (index >= 0) {
      updated = [...data.books];
      updated[index] = { ...book, updatedAt: new Date().toISOString() };
    } else {
      updated = [book, ...data.books];
    }
    this.save({ ...data, books: updated });
  }

  public static deleteBook(id: string): void {
    const data = this.load();
    this.save({
      ...data,
      books: data.books.filter((b) => b.id !== id),
    });
  }

  // Goals
  public static saveGoal(goal: Goal): void {
    const data = this.load();
    const index = data.goals.findIndex((g) => g.id === goal.id);
    let updated: Goal[];
    if (index >= 0) {
      updated = [...data.goals];
      updated[index] = { ...goal, updatedAt: new Date().toISOString() };
    } else {
      updated = [goal, ...data.goals];
    }
    this.save({ ...data, goals: updated });
  }

  public static deleteGoal(id: string): void {
    const data = this.load();
    this.save({
      ...data,
      goals: data.goals.filter((g) => g.id !== id),
    });
  }

  // Habits
  public static saveHabit(habit: Habit): void {
    const data = this.load();
    const index = data.habits.findIndex((h) => h.id === habit.id);
    let updated: Habit[];
    if (index >= 0) {
      updated = [...data.habits];
      updated[index] = habit;
    } else {
      updated = [habit, ...data.habits];
    }
    this.save({ ...data, habits: updated });
  }

  public static deleteHabit(id: string): void {
    const data = this.load();
    this.save({
      ...data,
      habits: data.habits.filter((h) => h.id !== id),
      habitCompletions: data.habitCompletions.filter((c) => c.habitId !== id),
    });
  }

  // Habit Completions (toggle / edit)
  public static toggleHabitCompletion(
    habitId: string,
    date: string,
    forcedStatus?: boolean,
    quantity?: number
  ): boolean {
    const data = this.load();
    const existingIndex = data.habitCompletions.findIndex(
      (c) => c.habitId === habitId && c.date === date
    );

    let updatedCompletions: HabitCompletion[];
    let newStatus = false;

    if (existingIndex >= 0) {
      const existing = data.habitCompletions[existingIndex];
      newStatus = forcedStatus !== undefined ? forcedStatus : !existing.completed;
      updatedCompletions = [...data.habitCompletions];
      updatedCompletions[existingIndex] = {
        ...existing,
        completed: newStatus,
        quantity: quantity !== undefined ? quantity : existing.quantity,
        timestamp: new Date().toISOString(),
      };
    } else {
      newStatus = forcedStatus !== undefined ? forcedStatus : true;
      const newCompletion: HabitCompletion = {
        id: `comp-${habitId}-${date}`,
        habitId,
        date,
        completed: newStatus,
        quantity,
        timestamp: new Date().toISOString(),
      };
      updatedCompletions = [...data.habitCompletions, newCompletion];
    }

    this.save({ ...data, habitCompletions: updatedCompletions });
    return newStatus;
  }

  // App Settings
  public static updateSettings(settings: Partial<AppSettings>): void {
    const data = this.load();
    this.save({
      ...data,
      settings: { ...data.settings, ...settings },
    });
  }

  // ============================================================
  // Study Tracker (NDT Certification & Custom Topics)
  // ============================================================
  public static saveStudyTopic(topic: StudyTopicItem): void {
    const data = this.load();
    const topics = data.studyTopics || getDefaultStudyTopics();
    const index = topics.findIndex((t) => t.id === topic.id);
    let updated: StudyTopicItem[];
    if (index >= 0) {
      updated = [...topics];
      updated[index] = { ...topic, updatedAt: new Date().toISOString() };
    } else {
      updated = [topic, ...topics];
    }
    this.save({ ...data, studyTopics: updated });
  }

  public static deleteStudyTopic(id: string): void {
    const data = this.load();
    const topics = data.studyTopics || getDefaultStudyTopics();
    this.save({
      ...data,
      studyTopics: topics.filter((t) => t.id !== id),
    });
  }

  public static updateStudyProgress(
    id: string,
    completionPercentage: number,
    isCompleted?: boolean
  ): void {
    const data = this.load();
    const topics = data.studyTopics || getDefaultStudyTopics();
    const clamped = Math.max(0, Math.min(100, Math.round(completionPercentage)));
    const getConfidence = (pct: number): 'Low' | 'Medium' | 'High' | 'Mastered' => {
      if (pct >= 100) return 'Mastered';
      if (pct >= 75) return 'High';
      if (pct >= 40) return 'Medium';
      return 'Low';
    };
    const updated: StudyTopicItem[] = topics.map((t) => {
      if (t.id === id) {
        const completed = isCompleted !== undefined ? isCompleted : clamped >= 100;
        return {
          ...t,
          completionPercentage: clamped,
          isCompleted: completed,
          confidenceLevel: getConfidence(clamped),
          updatedAt: new Date().toISOString(),
        };
      }
      return t;
    });
    this.save({ ...data, studyTopics: updated });
  }

  public static toggleStudyStarred(id: string): boolean {
    const data = this.load();
    const topics = data.studyTopics || getDefaultStudyTopics();
    let newStarred = false;
    const updated = topics.map((t) => {
      if (t.id === id) {
        newStarred = !t.isStarred;
        return {
          ...t,
          isStarred: newStarred,
          updatedAt: new Date().toISOString(),
        };
      }
      return t;
    });
    this.save({ ...data, studyTopics: updated });
    return newStarred;
  }

  public static toggleStudySubtopic(topicId: string, subtopicId: string): void {
    const data = this.load();
    const topics = data.studyTopics || getDefaultStudyTopics();
    const getConfidence = (pct: number): 'Low' | 'Medium' | 'High' | 'Mastered' => {
      if (pct >= 100) return 'Mastered';
      if (pct >= 75) return 'High';
      if (pct >= 40) return 'Medium';
      return 'Low';
    };
    const updated: StudyTopicItem[] = topics.map((t) => {
      if (t.id === topicId) {
        const updatedSubtopics = t.subtopics.map((s) =>
          s.id === subtopicId ? { ...s, completed: !s.completed } : s
        );
        const total = updatedSubtopics.length;
        const completedCount = updatedSubtopics.filter((s) => s.completed).length;
        const autoPct = total > 0 ? Math.round((completedCount / total) * 100) : t.completionPercentage;
        return {
          ...t,
          subtopics: updatedSubtopics,
          completionPercentage: autoPct,
          isCompleted: autoPct >= 100,
          confidenceLevel: getConfidence(autoPct),
          updatedAt: new Date().toISOString(),
        };
      }
      return t;
    });
    this.save({ ...data, studyTopics: updated });
  }

  public static logStudySession(
    topicId: string,
    durationMinutes: number,
    sessionNotes?: string
  ): void {
    const data = this.load();
    const topics = data.studyTopics || getDefaultStudyTopics();
    const todayStr = getTodayDateString();
    let studiedTopicName = '';

    const updatedTopics = topics.map((t) => {
      if (t.id === topicId) {
        studiedTopicName = t.shortName || t.code;
        const additionalHours = Math.round((durationMinutes / 60) * 10) / 10;
        return {
          ...t,
          studyHoursTotal: Math.round(((t.studyHoursTotal || 0) + additionalHours) * 10) / 10,
          lastStudiedDate: todayStr,
          revisionCount: (t.revisionCount || 0) + 1,
          notes: sessionNotes ? `${t.notes ? t.notes + '\n\n' : ''}[${todayStr}] ${sessionNotes}` : t.notes,
          updatedAt: new Date().toISOString(),
        };
      }
      return t;
    });

    // Automatically enrich today's daily log
    const todayLogIndex = data.dailyLogs.findIndex((l) => l.date === todayStr);
    let updatedDailyLogs = [...data.dailyLogs];

    if (todayLogIndex >= 0) {
      const existingLog = data.dailyLogs[todayLogIndex];
      const existingTopics = existingLog.topicsStudied || [];
      const topicsList = existingTopics.includes(studiedTopicName)
        ? existingTopics
        : [...existingTopics, studiedTopicName];

      const existingStudied = existingLog.studiedTopics || [];
      const updatedStudied = [...existingStudied, {
        id: `studied-${Date.now()}`,
        name: studiedTopicName,
        durationMinutes,
        notes: sessionNotes,
      }];

      updatedDailyLogs[todayLogIndex] = {
        ...existingLog,
        studyDurationMinutes: (existingLog.studyDurationMinutes || 0) + durationMinutes,
        topicsStudied: topicsList,
        studiedTopics: updatedStudied,
        updatedAt: new Date().toISOString(),
      };
    } else {
      const newLog: DailyLog = {
        id: `log-${todayStr}`,
        date: todayStr,
        studyDurationMinutes: durationMinutes,
        topicsStudied: [studiedTopicName],
        studiedTopics: [{
          id: `studied-${Date.now()}`,
          name: studiedTopicName,
          durationMinutes,
          notes: sessionNotes,
        }],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      updatedDailyLogs = [newLog, ...updatedDailyLogs];
    }

    this.save({
      ...data,
      studyTopics: updatedTopics,
      dailyLogs: updatedDailyLogs,
    });
  }

  public static saveStudySettings(settings: StudySettings): void {
    const data = this.load();
    this.save({
      ...data,
      studySettings: settings,
    });
  }

  public static resetStudyTopicsToBaseline(): void {
    const data = this.load();
    this.save({
      ...data,
      studyTopics: getDefaultStudyTopics(),
      studySettings: getDefaultStudySettings(),
    });
  }
}
