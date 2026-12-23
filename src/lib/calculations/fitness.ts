import { Workout, Exercise } from '../../types';

/**
 * Calculates total training volume (reps * weight) for a single exercise or workout.
 */
export function calculateExerciseVolume(exercise: Exercise): number {
  return exercise.sets.reduce((total, set) => {
    if (set.completed && set.reps && set.weight && set.weight > 0) {
      return total + (set.reps * set.weight);
    }
    return total;
  }, 0);
}

export function calculateWorkoutTotalVolume(workout: Workout): number {
  return workout.exercises.reduce((total, ex) => total + calculateExerciseVolume(ex), 0);
}

/**
 * Calculates historical progression for a specific exercise across workouts.
 */
export interface ExerciseProgressionPoint {
  date: string;
  workoutName: string;
  maxWeight: number;
  totalVolume: number;
  totalReps: number;
  weightUnit: string;
}

export function getExerciseProgression(
  workouts: Workout[],
  exerciseName: string
): ExerciseProgressionPoint[] {
  const normalizedName = exerciseName.trim().toLowerCase();
  const sortedWorkouts = [...workouts].sort((a, b) => a.date.localeCompare(b.date));

  const progression: ExerciseProgressionPoint[] = [];

  for (const workout of sortedWorkouts) {
    const exercise = workout.exercises.find(
      (e) => e.name.trim().toLowerCase() === normalizedName
    );

    if (exercise && exercise.sets.length > 0) {
      let maxWeight = 0;
      let totalVolume = 0;
      let totalReps = 0;
      let unit = 'kg';

      for (const set of exercise.sets) {
        if (set.completed) {
          if (set.weight && set.weight > maxWeight) {
            maxWeight = set.weight;
          }
          if (set.weightUnit) {
            unit = set.weightUnit;
          }
          if (set.reps) {
            totalReps += set.reps;
            if (set.weight) {
              totalVolume += set.reps * set.weight;
            }
          }
        }
      }

      if (totalReps > 0 || maxWeight > 0) {
        progression.push({
          date: workout.date,
          workoutName: workout.name,
          maxWeight,
          totalVolume,
          totalReps,
          weightUnit: unit,
        });
      }
    }
  }

  return progression;
}

/**
 * Get distinct exercise names across all workouts
 */
export function getDistinctExercises(workouts: Workout[]): string[] {
  const set = new Set<string>();
  for (const w of workouts) {
    for (const ex of w.exercises) {
      if (ex.name.trim()) {
        set.add(ex.name.trim());
      }
    }
  }
  return Array.from(set).sort();
}
