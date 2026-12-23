import { z } from 'zod';
import { AppData } from '../../types';

export const DayRatingSchema = z.union([
  z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5),
  z.literal(6), z.literal(7), z.literal(8), z.literal(9), z.literal(10)
]);

export const StudiedTopicSchema = z.object({
  id: z.string(),
  name: z.string(),
  durationMinutes: z.number().nullish(),
  retentionRating: z.number().nullish(),
  masteryLevel: z.enum(['Beginner', 'Developing', 'Proficient', 'Mastered']).nullish(),
  notes: z.string().nullish(),
});

export const ScreenTimeAppUsageSchema = z.object({
  name: z.string(),
  category: z.enum(['focus', 'entertainment', 'reading', 'neutral']),
  durationMinutes: z.number(),
  icon: z.string().optional(),
});

export const ScreenTimeTelemetrySchema = z.object({
  totalMinutes: z.number(),
  focusMinutes: z.number(),
  entertainmentMinutes: z.number(),
  readingMinutes: z.number(),
  neutralMinutes: z.number().optional(),
  topApps: z.array(ScreenTimeAppUsageSchema),
  lastSyncedAt: z.string(),
  deviceSource: z.string(),
  isAutoSynced: z.boolean(),
});

export const DailyLogSchema = z.object({
  id: z.string(),
  date: z.string(),
  isSample: z.boolean().nullish(),
  dayRating: DayRatingSchema.nullish(),
  mood: z.string().nullish(),
  energyLevel: DayRatingSchema.nullish(),
  notesAndReflection: z.string().nullish(),
  bedtime: z.string().nullish(),
  wakeTime: z.string().nullish(),
  sleepDurationMinutes: z.number().nullish(),
  sleepQuality: DayRatingSchema.nullish(),
  sleepNotes: z.string().nullish(),
  steps: z.number().nullish(),
  activityNotes: z.string().nullish(),
  workoutDurationMinutes: z.number().nullish(),
  studyDurationMinutes: z.number().nullish(),
  readingDurationMinutes: z.number().nullish(),
  entertainmentDurationMinutes: z.number().nullish(),
  negativeHabitNotes: z.string().nullish(),
  totalScreenTimeMinutes: z.number().nullish(),
  screenTimeBreakdown: ScreenTimeTelemetrySchema.nullish(),
  topicsStudied: z.array(z.string()).nullish(),
  studiedTopics: z.array(StudiedTopicSchema).nullish(),
  mainLearningCompleted: z.string().nullish(),
  keyTakeaway: z.string().nullish(),
  whatWentWell: z.string().nullish(),
  whatWentPoorly: z.string().nullish(),
  whatDidILearn: z.string().nullish(),
  whatShouldIImproveTomorrow: z.string().nullish(),
  mostImportantTaskTomorrow: z.string().nullish(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const ExerciseSetSchema = z.object({
  id: z.string(),
  setNumber: z.number(),
  reps: z.number().optional(),
  weight: z.number().optional(),
  weightUnit: z.enum(['kg', 'lbs']).optional(),
  rpe: z.number().optional(),
  completed: z.boolean(),
});

export const ExerciseSchema = z.object({
  id: z.string(),
  name: z.string(),
  sets: z.array(ExerciseSetSchema),
  notes: z.string().optional(),
});

export const WorkoutSchema = z.object({
  id: z.string(),
  date: z.string(),
  isSample: z.boolean().nullish(),
  name: z.string(),
  type: z.enum(['Strength', 'Cardio', 'HIIT', 'Mobility', 'Calisthenics', 'Sports', 'Other']),
  durationMinutes: z.number(),
  exercises: z.array(ExerciseSchema),
  distance: z.number().nullish(),
  distanceUnit: z.enum(['km', 'miles']).nullish(),
  notes: z.string().nullish(),
  totalVolume: z.number().nullish(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const WorkoutTemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(['Strength', 'Cardio', 'HIIT', 'Mobility', 'Calisthenics', 'Sports', 'Other']),
  targetDurationMinutes: z.number(),
  exercises: z.array(z.object({
    name: z.string(),
    targetSets: z.number(),
    targetReps: z.number(),
    suggestedWeight: z.number().nullish(),
    weightUnit: z.enum(['kg', 'lbs']),
  })),
  notes: z.string().nullish(),
});

export const BodyMeasurementSchema = z.object({
  id: z.string(),
  date: z.string(),
  isSample: z.boolean().nullish(),
  weight: z.number().nullish(),
  weightUnit: z.enum(['kg', 'lbs']),
  waist: z.number().nullish(),
  waistUnit: z.enum(['cm', 'in']).nullish(),
  bodyFatPercentage: z.number().nullish(),
  customMetricName: z.string().nullish(),
  customMetricValue: z.number().nullish(),
  customMetricUnit: z.string().nullish(),
  notes: z.string().nullish(),
  createdAt: z.string(),
});

export const KnowledgeEntrySchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  content: z.string(),
  category: z.string(),
  tags: z.array(z.string()),
  importance: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  sourceUrl: z.string().nullish(),
  relatedBookId: z.string().nullish(),
  relatedGoalId: z.string().nullish(),
  keyTakeaways: z.array(z.string()),
  practicalApplication: z.string().nullish(),
  reviewStatus: z.enum(['Needs Review', 'Reviewed', 'Mastered']),
  isPinned: z.boolean().nullish(),
  isArchived: z.boolean().nullish(),
  isSample: z.boolean().nullish(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const ReadingProgressLogSchema = z.object({
  date: z.string(),
  pageNumber: z.number(),
  pagesReadDelta: z.number(),
});

export const BookSchema = z.object({
  id: z.string(),
  title: z.string(),
  author: z.string(),
  coverImageUrl: z.string().nullish(),
  genre: z.string(),
  status: z.enum(['Want to Read', 'Reading', 'Completed', 'On Hold', 'Abandoned']),
  totalPages: z.number().nullish(),
  currentPage: z.number(),
  startDate: z.string().nullish(),
  completionDate: z.string().nullish(),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).nullish(),
  personalNotes: z.string().nullish(),
  keyLessons: z.array(z.string()).nullish(),
  purchaseUrl: z.string().nullish(),
  progressLogs: z.array(ReadingProgressLogSchema).nullish(),
  isSample: z.boolean().nullish(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const GoalMilestoneSchema = z.object({
  id: z.string(),
  title: z.string(),
  targetDate: z.string().nullish(),
  completed: z.boolean(),
  completedDate: z.string().nullish(),
});

export const GoalSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  category: z.string(),
  creationDate: z.string(),
  targetDate: z.string(),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']),
  status: z.enum(['Not Started', 'In Progress', 'On Hold', 'Completed', 'Cancelled']),
  progressPercentage: z.number(),
  currentValue: z.number().nullish(),
  targetValue: z.number().nullish(),
  unit: z.string().nullish(),
  milestones: z.array(GoalMilestoneSchema),
  notes: z.string().nullish(),
  isSample: z.boolean().nullish(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const HabitSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullish(),
  category: z.string(),
  frequency: z.enum(['Daily', 'Weekdays', 'Weekends', 'Specific Days', 'Times Per Week']),
  daysOfWeek: z.array(z.number()).nullish(),
  targetPerWeek: z.number().nullish(),
  active: z.boolean(),
  startDate: z.string(),
  reminderTime: z.string().nullish(),
  targetQuantity: z.number().nullish(),
  unit: z.string().nullish(),
  isNegative: z.boolean().nullish(),
  impactMinutes: z.number().nullish(),
  icon: z.string().nullish(),
  color: z.string().nullish(),
  isSample: z.boolean().nullish(),
  createdAt: z.string(),
});

export const HabitCompletionSchema = z.object({
  id: z.string(),
  habitId: z.string(),
  date: z.string(),
  completed: z.boolean(),
  quantity: z.number().nullish(),
  notes: z.string().nullish(),
  timestamp: z.string(),
});

export const AppSettingsSchema = z.object({
  theme: z.enum(['dark', 'light']),
  density: z.enum(['comfortable', 'compact']),
  defaultWeightUnit: z.enum(['kg', 'lbs']),
  defaultDistanceUnit: z.enum(['km', 'miles']),
  weekStartDay: z.union([z.literal(0), z.literal(1)]),
  defaultAnalyticsRange: z.enum(['7d', '30d', '90d', 'month', 'year']),
  userName: z.string(),
  userTitle: z.string(),
});

export const AppDataBackupSchema = z.object({
  schemaVersion: z.number(),
  exportedAt: z.string().optional(),
  settings: AppSettingsSchema,
  dailyLogs: z.array(DailyLogSchema),
  workouts: z.array(WorkoutSchema),
  workoutTemplates: z.array(WorkoutTemplateSchema).optional().default([]),
  bodyMeasurements: z.array(BodyMeasurementSchema).optional().default([]),
  knowledgeEntries: z.array(KnowledgeEntrySchema),
  books: z.array(BookSchema),
  goals: z.array(GoalSchema),
  habits: z.array(HabitSchema),
  habitCompletions: z.array(HabitCompletionSchema),
});

export interface ImportValidationResult {
  valid: boolean;
  data?: AppData;
  error?: string;
  summary?: {
    dailyLogs: number;
    workouts: number;
    knowledgeEntries: number;
    books: number;
    goals: number;
    habits: number;
    completions: number;
  };
}

export function validateBackupJson(jsonString: string): ImportValidationResult {
  try {
    const raw = JSON.parse(jsonString);
    const parsed = AppDataBackupSchema.safeParse(raw);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return {
        valid: false,
        error: `Validation failed at ${issue.path.join('.') || 'root'}: ${issue.message}`,
      };
    }
    const data = parsed.data as AppData;
    return {
      valid: true,
      data,
      summary: {
        dailyLogs: data.dailyLogs.length,
        workouts: data.workouts.length,
        knowledgeEntries: data.knowledgeEntries.length,
        books: data.books.length,
        goals: data.goals.length,
        habits: data.habits.length,
        completions: data.habitCompletions.length,
      },
    };
  } catch (err) {
    return {
      valid: false,
      error: 'Invalid JSON file: Could not parse syntax',
    };
  }
}
