export type Id = string;

export type DayRating = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type EnergyLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type SleepQuality = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type MasteryLevel = 'Beginner' | 'Developing' | 'Proficient' | 'Mastered';

export interface StudiedTopic {
  id: Id;
  name: string;
  durationMinutes?: number;
  retentionRating?: number; // 1 to 10 scale
  masteryLevel?: MasteryLevel;
  notes?: string;
}

// NDT / Study Tracker Specific Types
export type StudySectionId = 'A' | 'B' | 'C';

export interface StudySubtopic {
  id: string;
  title: string;
  completed: boolean;
}

export interface StudyTopicItem {
  id: string;
  section: StudySectionId; // 'A' | 'B' | 'C'
  sectionName: string; // e.g. "Standards & Qualification", "NDT Methods", "Basic Examination Fundamentals"
  code: string; // Notebook code: "SMT-TC 1A", "CP 189", "VT", "RT", "UT", "MT", "PT", "LT", "IR", "NRT", "AET", "MFL", etc.
  title: string; // Full title
  shortName: string;
  description: string;
  isStarred: boolean; // * priority flag from notebook
  completionPercentage: number; // 0 to 100
  isCompleted: boolean; // true if checked off
  confidenceLevel: 'Low' | 'Medium' | 'High' | 'Mastered';
  studyHoursTotal: number;
  lastStudiedDate?: string;
  subtopics: StudySubtopic[];
  keyFormulasAndConcepts: string[];
  notes?: string;
  revisionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface StudySettings {
  targetExamDate?: string;
  dailyStudyGoalMinutes: number;
  examName: string;
  primaryNotes?: string;
}

// Screen Time Telemetry
export interface ScreenTimeAppUsage {
  name: string;
  category: 'focus' | 'entertainment' | 'reading' | 'neutral';
  durationMinutes: number;
  icon?: string;
}

export interface ScreenTimeTelemetry {
  totalMinutes: number;
  focusMinutes: number;
  entertainmentMinutes: number;
  readingMinutes: number;
  neutralMinutes?: number;
  topApps: ScreenTimeAppUsage[];
  lastSyncedAt: string;
  deviceSource: string;
  isAutoSynced: boolean;
}

// Daily Log
export interface DailyLog {
  id: Id;
  date: string; // YYYY-MM-DD
  isSample?: boolean;
  dayRating?: DayRating;
  mood?: string;
  energyLevel?: EnergyLevel;
  notesAndReflection?: string;
  
  // Sleep
  bedtime?: string; // HH:mm
  wakeTime?: string; // HH:mm
  sleepDurationMinutes?: number;
  sleepQuality?: SleepQuality;
  sleepNotes?: string;

  // Activity
  steps?: number;
  activityNotes?: string;
  workoutDurationMinutes?: number;
  studyDurationMinutes?: number;
  readingDurationMinutes?: number;
  entertainmentDurationMinutes?: number; // Entertainment/distraction time that lowers the daily baseline
  negativeHabitNotes?: string;

  // Automated Device Screen Time Telemetry
  totalScreenTimeMinutes?: number;
  screenTimeBreakdown?: ScreenTimeTelemetry;

  // Learning & Study Tracking
  topicsStudied?: string[];
  studiedTopics?: StudiedTopic[];
  mainLearningCompleted?: string;
  keyTakeaway?: string;

  // Review
  whatWentWell?: string;
  whatWentPoorly?: string;
  whatDidILearn?: string;
  whatShouldIImproveTomorrow?: string;
  mostImportantTaskTomorrow?: string;

  createdAt: string;
  updatedAt: string;
}

// Fitness
export type WorkoutType = 'Strength' | 'Cardio' | 'HIIT' | 'Mobility' | 'Calisthenics' | 'Sports' | 'Other';
export type WeightUnit = 'kg' | 'lbs';
export type DistanceUnit = 'km' | 'miles';

export interface ExerciseSet {
  id: Id;
  setNumber: number;
  reps?: number;
  weight?: number;
  weightUnit?: WeightUnit;
  rpe?: number; // 1-10
  completed: boolean;
}

export interface Exercise {
  id: Id;
  name: string;
  sets: ExerciseSet[];
  notes?: string;
}

export interface Workout {
  id: Id;
  date: string; // YYYY-MM-DD
  isSample?: boolean;
  name: string;
  type: WorkoutType;
  durationMinutes: number;
  exercises: Exercise[];
  distance?: number;
  distanceUnit?: DistanceUnit;
  notes?: string;
  totalVolume?: number; // sum of (reps * weight)
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutTemplate {
  id: Id;
  name: string;
  type: WorkoutType;
  targetDurationMinutes: number;
  exercises: {
    name: string;
    targetSets: number;
    targetReps: number;
    suggestedWeight?: number;
    weightUnit: WeightUnit;
  }[];
  notes?: string;
}

export interface BodyMeasurement {
  id: Id;
  date: string; // YYYY-MM-DD
  isSample?: boolean;
  weight?: number;
  weightUnit: WeightUnit;
  waist?: number;
  waistUnit: 'cm' | 'in';
  bodyFatPercentage?: number;
  customMetricName?: string;
  customMetricValue?: number;
  customMetricUnit?: string;
  notes?: string;
  createdAt: string;
}

// Knowledge Journal
export interface KnowledgeEntry {
  id: Id;
  title: string;
  summary: string;
  content: string; // Markdown or formatted text
  category: string;
  tags: string[];
  importance: 1 | 2 | 3 | 4 | 5;
  sourceUrl?: string;
  relatedBookId?: Id;
  relatedGoalId?: Id;
  keyTakeaways: string[];
  practicalApplication?: string;
  reviewStatus: 'Needs Review' | 'Reviewed' | 'Mastered';
  isPinned?: boolean;
  isArchived?: boolean;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

// Reading Library
export type ReadingStatus = 'Want to Read' | 'Reading' | 'Completed' | 'On Hold' | 'Abandoned';

export interface ReadingProgressLog {
  date: string; // YYYY-MM-DD
  pageNumber: number;
  pagesReadDelta: number;
}

export interface Book {
  id: Id;
  title: string;
  author: string;
  coverImageUrl?: string;
  genre: string;
  status: ReadingStatus;
  totalPages?: number;
  currentPage: number;
  startDate?: string;
  completionDate?: string;
  rating?: 1 | 2 | 3 | 4 | 5;
  personalNotes?: string;
  keyLessons?: string[];
  purchaseUrl?: string;
  progressLogs?: ReadingProgressLog[];
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

// Goals & Habits
export type GoalPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type GoalStatus = 'Not Started' | 'In Progress' | 'On Hold' | 'Completed' | 'Cancelled';

export interface GoalMilestone {
  id: Id;
  title: string;
  targetDate?: string;
  completed: boolean;
  completedDate?: string;
}

export interface Goal {
  id: Id;
  title: string;
  description: string;
  category: string;
  creationDate: string;
  targetDate: string;
  priority: GoalPriority;
  status: GoalStatus;
  progressPercentage: number;
  currentValue?: number;
  targetValue?: number;
  unit?: string;
  milestones: GoalMilestone[];
  notes?: string;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type HabitFrequency = 'Daily' | 'Weekdays' | 'Weekends' | 'Specific Days' | 'Times Per Week';

export interface Habit {
  id: Id;
  name: string;
  description?: string;
  category: string;
  frequency: HabitFrequency;
  daysOfWeek?: number[]; // 0=Sun, 1=Mon, ..., 6=Sat
  targetPerWeek?: number;
  active: boolean;
  startDate: string; // YYYY-MM-DD
  reminderTime?: string; // HH:mm
  targetQuantity?: number;
  unit?: string;
  isNegative?: boolean; // true = negative habit/vice (lowers productivity baseline when completed/occurred)
  impactMinutes?: number; // minutes subtracted from productivity baseline (default 30m)
  icon?: string;
  color?: string;
  isSample?: boolean;
  createdAt: string;
}

export interface HabitCompletion {
  id: Id;
  habitId: Id;
  date: string; // YYYY-MM-DD
  completed: boolean;
  quantity?: number;
  notes?: string;
  timestamp: string;
}

// Settings
export interface AppSettings {
  theme: 'dark' | 'light';
  density: 'comfortable' | 'compact';
  defaultWeightUnit: WeightUnit;
  defaultDistanceUnit: DistanceUnit;
  weekStartDay: 0 | 1; // 0: Sunday, 1: Monday
  defaultAnalyticsRange: '7d' | '30d' | '90d' | 'month' | 'year';
  userName: string;
  userTitle: string;
}

// Complete App Data Store
export interface AppData {
  schemaVersion: number;
  exportedAt?: string;
  settings: AppSettings;
  dailyLogs: DailyLog[];
  workouts: Workout[];
  workoutTemplates: WorkoutTemplate[];
  bodyMeasurements: BodyMeasurement[];
  knowledgeEntries: KnowledgeEntry[];
  books: Book[];
  goals: Goal[];
  habits: Habit[];
  habitCompletions: HabitCompletion[];
  studyTopics?: StudyTopicItem[];
  studySettings?: StudySettings;
}
