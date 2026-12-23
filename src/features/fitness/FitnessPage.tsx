import React, { useState, useMemo } from 'react';
import {
  Dumbbell,
  Plus,
  TrendingUp,
  Calendar,
  Flame,
  Activity,
  Layers,
  Copy,
  Trash2,
  Edit2,
  Scale,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  AppData,
  Workout,
  WorkoutType,
  WeightUnit,
  DistanceUnit,
  Exercise,
  ExerciseSet,
  WorkoutTemplate,
  BodyMeasurement,
} from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { StatCard } from '../../components/common/StatCard';
import { EmptyState } from '../../components/common/EmptyState';
import { SectionHeader } from '../../components/common/SectionHeader';
import { SpotlightSurface } from '../../components/common/SpotlightSurface';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { getTodayDateString, formatDisplayDate } from '../../lib/dates/dateUtils';
import {
  calculateWorkoutTotalVolume,
  getExerciseProgression,
  getDistinctExercises,
} from '../../lib/calculations/fitness';

interface FitnessPageProps {
  data: AppData;
  onSaveWorkout: (workout: Workout) => void;
  onDeleteWorkout: (id: string) => void;
  onSaveTemplate: (template: WorkoutTemplate) => void;
  onDeleteTemplate: (id: string) => void;
  onSaveMeasurement: (measurement: BodyMeasurement) => void;
  onDeleteMeasurement: (id: string) => void;
}

export const FitnessPage: React.FC<FitnessPageProps> = ({
  data,
  onSaveWorkout,
  onDeleteWorkout,
  onSaveTemplate,
  onDeleteTemplate,
  onSaveMeasurement,
  onDeleteMeasurement,
}) => {
  const [activeTab, setActiveTab] = useState<
    'workouts' | 'progression' | 'measurements' | 'templates'
  >('workouts');

  const [workoutModalOpen, setWorkoutModalOpen] = useState(false);
  const [editingWorkout, setEditingWorkout] = useState<Workout | null>(null);
  const [deleteWorkoutId, setDeleteWorkoutId] = useState<string | null>(null);

  const [measurementModalOpen, setMeasurementModalOpen] = useState(false);
  const [deleteMeasurementId, setDeleteMeasurementId] = useState<string | null>(null);

  const [templateModalOpen, setTemplateModalOpen] = useState(false);

  const distinctExercises = useMemo(
    () => getDistinctExercises(data.workouts),
    [data.workouts]
  );
  const [selectedProgressionExercise, setSelectedProgressionExercise] = useState<string>(
    distinctExercises[0] || 'Barbell Back Squat'
  );

  const totalWorkouts = data.workouts.length;
  const totalMinutes = data.workouts.reduce((sum, w) => sum + (w.durationMinutes || 0), 0);
  const strengthWorkouts = data.workouts.filter((w) => w.type === 'Strength');
  const totalVolumeKg = strengthWorkouts.reduce(
    (sum, w) => sum + (calculateWorkoutTotalVolume(w) || 0),
    0
  );

  const progressionData = useMemo(() => {
    return getExerciseProgression(data.workouts, selectedProgressionExercise);
  }, [data.workouts, selectedProgressionExercise]);

  const handleOpenWorkoutModal = (workout?: Workout) => {
    if (workout) {
      setEditingWorkout(workout);
    } else {
      setEditingWorkout({
        id: `workout-${Date.now()}`,
        date: getTodayDateString(),
        name: 'New Workout Session',
        type: 'Strength',
        durationMinutes: 45,
        exercises: [
          {
            id: `ex-1`,
            name: 'Barbell Back Squat',
            sets: [
              {
                id: 's1',
                setNumber: 1,
                reps: 5,
                weight: 100,
                weightUnit: data.settings.defaultWeightUnit,
                completed: true,
              },
              {
                id: 's2',
                setNumber: 2,
                reps: 5,
                weight: 100,
                weightUnit: data.settings.defaultWeightUnit,
                completed: true,
              },
              {
                id: 's3',
                setNumber: 3,
                reps: 5,
                weight: 100,
                weightUnit: data.settings.defaultWeightUnit,
                completed: true,
              },
            ],
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
    setWorkoutModalOpen(true);
  };

  const handleSaveWorkoutForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWorkout) return;
    const vol = calculateWorkoutTotalVolume(editingWorkout);
    onSaveWorkout({
      ...editingWorkout,
      totalVolume: vol,
      updatedAt: new Date().toISOString(),
    });
    setWorkoutModalOpen(false);
  };

  const handleAddExerciseToForm = () => {
    if (!editingWorkout) return;
    const newEx: Exercise = {
      id: `ex-${Date.now()}`,
      name: '',
      sets: [
        {
          id: `s-${Date.now()}-1`,
          setNumber: 1,
          reps: 8,
          weight: 50,
          weightUnit: data.settings.defaultWeightUnit,
          completed: true,
        },
      ],
    };
    setEditingWorkout({
      ...editingWorkout,
      exercises: [...editingWorkout.exercises, newEx],
    });
  };

  const handleAddSetToExercise = (exIndex: number) => {
    if (!editingWorkout) return;
    const ex = editingWorkout.exercises[exIndex];
    const lastSet = ex.sets[ex.sets.length - 1];
    const newSet: ExerciseSet = {
      id: `s-${Date.now()}-${ex.sets.length + 1}`,
      setNumber: ex.sets.length + 1,
      reps: lastSet?.reps || 8,
      weight: lastSet?.weight || 50,
      weightUnit: lastSet?.weightUnit || data.settings.defaultWeightUnit,
      completed: true,
    };
    const updatedExercises = [...editingWorkout.exercises];
    updatedExercises[exIndex] = { ...ex, sets: [...ex.sets, newSet] };
    setEditingWorkout({ ...editingWorkout, exercises: updatedExercises });
  };

  const handleRemoveSet = (exIndex: number, setIndex: number) => {
    if (!editingWorkout) return;
    const ex = editingWorkout.exercises[exIndex];
    const filteredSets = ex.sets
      .filter((_, idx) => idx !== setIndex)
      .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
    const updatedExercises = [...editingWorkout.exercises];
    updatedExercises[exIndex] = { ...ex, sets: filteredSets };
    setEditingWorkout({ ...editingWorkout, exercises: updatedExercises });
  };

  const handleApplyTemplate = (template: WorkoutTemplate) => {
    const newWorkout: Workout = {
      id: `workout-${Date.now()}`,
      date: getTodayDateString(),
      name: template.name,
      type: template.type,
      durationMinutes: template.targetDurationMinutes,
      notes: template.notes,
      exercises: template.exercises.map((te, idx) => ({
        id: `ex-${Date.now()}-${idx}`,
        name: te.name,
        sets: Array.from({ length: te.targetSets }).map((_, sIdx) => ({
          id: `s-${Date.now()}-${sIdx}`,
          setNumber: sIdx + 1,
          reps: te.targetReps,
          weight: te.suggestedWeight || 0,
          weightUnit: te.weightUnit,
          completed: true,
        })),
      })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setEditingWorkout(newWorkout);
    setWorkoutModalOpen(true);
  };

  const inputClass =
    'w-full bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary placeholder-ink-faint focus:outline-none focus:border-accent';

  return (
    <div className="space-y-8 animate-kinetic-in">
      <SectionHeader
        index="05"
        eyebrow="Physical Conditioning"
        title="Fitness &amp; Performance"
        subtitle="Strength volume, progressive overload curves, cardio conditioning, and body composition."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="secondary"
              size="sm"
              icon={<Scale className="w-4 h-4" />}
              onClick={() => setMeasurementModalOpen(true)}
            >
              Log Weight / Body
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => handleOpenWorkoutModal()}
            >
              Log Workout
            </Button>
          </div>
        }
      />

      {/* Top Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Total Sessions"
          value={totalWorkouts}
          sublabel="Logged workouts"
          icon={<Activity className="w-4 h-4 text-accent" />}
        />
        <StatCard
          label="Total Time"
          value={`${Math.round(totalMinutes / 60)}h`}
          sublabel={`${totalMinutes}m`}
          icon={<Calendar className="w-4 h-4 text-status-positive" />}
          iconBg="bg-status-positive/10 text-status-positive border-status-positive/25"
        />
        <StatCard
          hero
          label="Strength Volume"
          value={totalVolumeKg > 1000 ? `${(totalVolumeKg / 1000).toFixed(1)}k` : totalVolumeKg}
          sublabel="kg total"
          icon={<Flame className="w-4 h-4 text-accent" />}
        />
        <StatCard
          label="Templates Ready"
          value={data.workoutTemplates?.length || 0}
          sublabel="Protocols"
          icon={<Layers className="w-4 h-4 text-accent" />}
        />
      </div>

      {/* Sub-Tabs */}
      <SegmentedControl
        ariaLabel="Fitness Module Sections"
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { id: 'workouts', label: 'Sessions', badge: data.workouts.length },
          { id: 'progression', label: 'Progression' },
          {
            id: 'measurements',
            label: 'Measurements',
            badge: data.bodyMeasurements?.length || 0,
          },
          { id: 'templates', label: 'Templates', badge: data.workoutTemplates?.length || 0 },
        ]}
      />

      {/* TAB 1: WORKOUT SESSIONS */}
      {activeTab === 'workouts' && (
        <div className="space-y-4">
          {data.workouts.length === 0 ? (
            <EmptyState
              icon={<Dumbbell className="w-7 h-7" />}
              title="No workout sessions logged yet"
              description="Record resistance training, cardio runs, or mobility work to monitor volume and personal records."
              actionLabel="Log First Workout"
              onAction={() => handleOpenWorkoutModal()}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.workouts
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((workout) => {
                  const vol = workout.totalVolume || calculateWorkoutTotalVolume(workout);
                  return (
                    <Card key={workout.id} className="space-y-3.5 relative group">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-sm font-bold text-ink-primary tracking-tight">
                              {workout.name}
                            </h4>
                            {workout.isSample && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-subtle text-ink-muted border border-hairline">
                                Sample
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-ink-muted mt-1 flex items-center gap-2">
                            <span className="font-mono">{formatDisplayDate(workout.date)}</span>
                            <span>•</span>
                            <Badge variant={workout.type === 'Strength' ? 'brand' : 'emerald'} size="sm">
                              {workout.type}
                            </Badge>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenWorkoutModal(workout)}
                            className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-subtle transition-colors"
                            aria-label={`Edit ${workout.name}`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteWorkoutId(workout.id)}
                            className="p-1.5 rounded-lg text-ink-muted hover:text-status-negative hover:bg-surface-subtle transition-colors"
                            aria-label={`Delete ${workout.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Hairline Stats Bar */}
                      <div className="grid grid-cols-3 border border-hairline rounded-xl divide-x divide-hairline bg-surface-subtle/40 text-center">
                        <div className="py-2.5 px-2">
                          <div className="text-[10px] font-mono uppercase text-ink-faint">
                            Duration
                          </div>
                          <div className="text-xs font-bold text-ink-primary font-mono tabular-nums mt-0.5">
                            {workout.durationMinutes}m
                          </div>
                        </div>
                        {workout.type === 'Strength' ? (
                          <div className="py-2.5 px-2">
                            <div className="text-[10px] font-mono uppercase text-ink-faint">
                              Volume
                            </div>
                            <div className="text-xs font-bold text-accent font-mono tabular-nums mt-0.5">
                              {vol ? `${vol} kg` : '0 kg'}
                            </div>
                          </div>
                        ) : (
                          <div className="py-2.5 px-2">
                            <div className="text-[10px] font-mono uppercase text-ink-faint">
                              Distance
                            </div>
                            <div className="text-xs font-bold text-status-positive font-mono tabular-nums mt-0.5">
                              {workout.distance
                                ? `${workout.distance} ${workout.distanceUnit || 'km'}`
                                : '—'}
                            </div>
                          </div>
                        )}
                        <div className="py-2.5 px-2">
                          <div className="text-[10px] font-mono uppercase text-ink-faint">
                            Exercises
                          </div>
                          <div className="text-xs font-bold text-ink-primary font-mono tabular-nums mt-0.5">
                            {workout.exercises.length}
                          </div>
                        </div>
                      </div>

                      {workout.exercises.length > 0 && (
                        <div className="divide-y divide-hairline border border-hairline rounded-xl overflow-hidden bg-surface-subtle/20">
                          {workout.exercises.map((ex) => (
                            <div
                              key={ex.id}
                              className="text-xs px-3 py-2 flex items-center justify-between gap-2"
                            >
                              <span className="font-medium text-ink-primary truncate">
                                {ex.name}
                              </span>
                              <span className="text-ink-muted font-mono text-[11px] shrink-0 tabular-nums">
                                {ex.sets
                                  .filter((s) => s.completed)
                                  .map((s) => `${s.weight}${s.weightUnit || 'kg'}×${s.reps}`)
                                  .join(', ')}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {workout.notes && (
                        <p className="text-[11px] text-ink-muted italic pt-1 border-t border-hairline">
                          &ldquo;{workout.notes}&rdquo;
                        </p>
                      )}
                    </Card>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: EXERCISE PROGRESSION */}
      {activeTab === 'progression' && (
        <SpotlightSurface className="p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-hairline">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
                Progressive Overload
              </span>
              <h3 className="text-sm font-semibold text-ink-primary tracking-tight mt-0.5 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-accent" />
                <span>Strength &amp; Weight Progression</span>
              </h3>
            </div>

            {distinctExercises.length > 0 && (
              <div className="flex items-center gap-2">
                <label className="text-xs text-ink-muted">Exercise:</label>
                <select
                  value={selectedProgressionExercise}
                  onChange={(e) => setSelectedProgressionExercise(e.target.value)}
                  className="bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-1.5 text-xs text-ink-primary focus:outline-none focus:border-accent"
                >
                  {distinctExercises.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {progressionData.length < 2 ? (
            <div className="text-center py-10 text-xs text-ink-muted">
              Log at least two workouts containing &ldquo;{selectedProgressionExercise}&rdquo; to
              display progression trend.
            </div>
          ) : (
            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={progressionData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--border-hairline)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    stroke="var(--text-faint)"
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="var(--text-faint)"
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    tickLine={false}
                    unit="kg"
                  />
                  <Tooltip
                    content={({ active, payload, label }: any) => {
                      if (active && payload && payload.length) {
                        const item = payload[0].payload;
                        return (
                          <div className="bg-surface-elevated border border-hairline-strong p-3 rounded-xl shadow-xl text-xs space-y-1">
                            <div className="font-semibold text-ink-primary">
                              {item.workoutName} ({label})
                            </div>
                            <div className="text-accent font-mono">
                              Max Weight: {item.maxWeight} {item.weightUnit}
                            </div>
                            <div className="text-ink-muted font-mono">
                              Total Volume: {item.totalVolume} {item.weightUnit}
                            </div>
                            <div className="text-ink-muted font-mono">
                              Total Reps: {item.totalReps}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="maxWeight"
                    stroke="#38BDF8"
                    strokeWidth={2.5}
                    dot={{ fill: '#38BDF8', r: 4 }}
                    activeDot={{ r: 6 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </SpotlightSurface>
      )}

      {/* TAB 3: BODY MEASUREMENTS */}
      {activeTab === 'measurements' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-semibold text-ink-primary">Body Composition Log</h3>
              <p className="text-[11px] text-ink-muted">
                Historical bodyweight, waist, and body fat entries
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setMeasurementModalOpen(true)}
            >
              Add Measurement
            </Button>
          </div>

          {!data.bodyMeasurements || data.bodyMeasurements.length === 0 ? (
            <EmptyState
              icon={<Scale className="w-7 h-7" />}
              title="No body measurements recorded"
              description="Track body weight and circumference to measure physical trends over time."
              actionLabel="Log Measurement"
              onAction={() => setMeasurementModalOpen(true)}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.bodyMeasurements
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((m) => (
                  <Card key={m.id} className="space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-hairline">
                      <span className="text-xs font-semibold text-ink-primary font-mono">
                        {formatDisplayDate(m.date)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDeleteMeasurementId(m.id)}
                        className="text-ink-muted hover:text-status-negative p-1 rounded"
                        aria-label="Delete measurement"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3 font-mono">
                      {m.weight !== undefined && (
                        <div>
                          <div className="text-[10px] text-ink-muted uppercase font-sans">
                            Weight
                          </div>
                          <div className="text-base font-bold text-ink-primary tabular-nums">
                            {m.weight} {m.weightUnit}
                          </div>
                        </div>
                      )}
                      {m.waist !== undefined && (
                        <div>
                          <div className="text-[10px] text-ink-muted uppercase font-sans">
                            Waist
                          </div>
                          <div className="text-base font-bold text-ink-primary tabular-nums">
                            {m.waist} {m.waistUnit}
                          </div>
                        </div>
                      )}
                      {m.bodyFatPercentage !== undefined && (
                        <div>
                          <div className="text-[10px] text-ink-muted uppercase font-sans">
                            Body Fat
                          </div>
                          <div className="text-base font-bold text-status-positive tabular-nums">
                            {m.bodyFatPercentage}%
                          </div>
                        </div>
                      )}
                    </div>

                    {m.notes && (
                      <p className="text-[11px] text-ink-muted italic pt-1">
                        &ldquo;{m.notes}&rdquo;
                      </p>
                    )}
                  </Card>
                ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: WORKOUT TEMPLATES */}
      {activeTab === 'templates' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-semibold text-ink-primary">Workout Templates</h3>
              <p className="text-[11px] text-ink-muted">
                Standard routines you can launch in one click
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setTemplateModalOpen(true)}
            >
              New Template
            </Button>
          </div>

          {!data.workoutTemplates || data.workoutTemplates.length === 0 ? (
            <EmptyState
              icon={<Layers className="w-7 h-7" />}
              title="No workout templates"
              description="Save repeatable workout splits (e.g. Upper Body, Squat Focus) for effortless one-click logging."
              actionLabel="Create Template"
              onAction={() => setTemplateModalOpen(true)}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.workoutTemplates.map((t) => (
                <Card key={t.id} className="space-y-3.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-ink-primary">{t.name}</h4>
                      <div className="text-xs text-ink-muted font-mono mt-0.5">
                        {t.type} • {t.targetDurationMinutes}m target
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="primary"
                        size="sm"
                        icon={<Copy className="w-3.5 h-3.5" />}
                        onClick={() => handleApplyTemplate(t)}
                      >
                        Use Now
                      </Button>
                      <button
                        type="button"
                        onClick={() => onDeleteTemplate(t.id)}
                        className="p-1.5 rounded-lg text-ink-muted hover:text-status-negative hover:bg-surface-subtle"
                        aria-label={`Delete ${t.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="divide-y divide-hairline border border-hairline rounded-xl overflow-hidden bg-surface-subtle/20">
                    {t.exercises.map((te, idx) => (
                      <div
                        key={idx}
                        className="text-xs px-3 py-2 flex justify-between items-center"
                      >
                        <span className="font-medium text-ink-primary">{te.name}</span>
                        <span className="font-mono text-ink-muted text-[11px] tabular-nums">
                          {te.targetSets}×{te.targetReps} @ {te.suggestedWeight || 0}
                          {te.weightUnit}
                        </span>
                      </div>
                    ))}
                  </div>

                  {t.notes && (
                    <p className="text-[11px] text-ink-muted italic">&ldquo;{t.notes}&rdquo;</p>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Workout Log / Edit Modal */}
      <Modal
        isOpen={workoutModalOpen}
        onClose={() => setWorkoutModalOpen(false)}
        title={editingWorkout ? 'Log Workout Session' : 'New Workout'}
        subtitle="Record your training exercises, sets, reps and load"
        maxWidth="2xl"
      >
        {editingWorkout && (
          <form onSubmit={handleSaveWorkoutForm} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Date</label>
                <input
                  type="date"
                  value={editingWorkout.date}
                  onChange={(e) => setEditingWorkout({ ...editingWorkout, date: e.target.value })}
                  className={`${inputClass} font-mono`}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Workout Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Squat & Upper Push Focus"
                  value={editingWorkout.name}
                  onChange={(e) => setEditingWorkout({ ...editingWorkout, name: e.target.value })}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Workout Type
                </label>
                <select
                  value={editingWorkout.type}
                  onChange={(e) =>
                    setEditingWorkout({ ...editingWorkout, type: e.target.value as WorkoutType })
                  }
                  className={inputClass}
                >
                  <option value="Strength">Strength</option>
                  <option value="Cardio">Cardio</option>
                  <option value="HIIT">HIIT</option>
                  <option value="Mobility">Mobility</option>
                  <option value="Calisthenics">Calisthenics</option>
                  <option value="Sports">Sports</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Duration (minutes)
                </label>
                <input
                  type="number"
                  value={editingWorkout.durationMinutes}
                  onChange={(e) =>
                    setEditingWorkout({
                      ...editingWorkout,
                      durationMinutes: Number(e.target.value) || 0,
                    })
                  }
                  className={`${inputClass} font-mono`}
                  required
                />
              </div>

              {editingWorkout.type === 'Cardio' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-ink-muted mb-1">
                      Distance
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 5.5"
                      value={editingWorkout.distance || ''}
                      onChange={(e) =>
                        setEditingWorkout({
                          ...editingWorkout,
                          distance: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink-muted mb-1">Unit</label>
                    <select
                      value={editingWorkout.distanceUnit || 'km'}
                      onChange={(e) =>
                        setEditingWorkout({
                          ...editingWorkout,
                          distanceUnit: e.target.value as DistanceUnit,
                        })
                      }
                      className={inputClass}
                    >
                      <option value="km">Kilometers (km)</option>
                      <option value="miles">Miles (mi)</option>
                    </select>
                  </div>
                </>
              )}
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-primary">
                  Exercises &amp; Sets
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  icon={<Plus className="w-3.5 h-3.5" />}
                  onClick={handleAddExerciseToForm}
                >
                  Add Exercise
                </Button>
              </div>

              {editingWorkout.exercises.map((ex, exIdx) => (
                <div
                  key={ex.id}
                  className="p-3.5 rounded-xl bg-surface-subtle/50 border border-hairline space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      placeholder="Exercise Name (e.g. Barbell Squat, Pull-Ups)"
                      value={ex.name}
                      onChange={(e) => {
                        const updated = [...editingWorkout.exercises];
                        updated[exIdx].name = e.target.value;
                        setEditingWorkout({ ...editingWorkout, exercises: updated });
                      }}
                      className={`${inputClass} font-semibold`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const updated = editingWorkout.exercises.filter((_, idx) => idx !== exIdx);
                        setEditingWorkout({ ...editingWorkout, exercises: updated });
                      }}
                      className="text-ink-muted hover:text-status-negative p-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {ex.sets.map((set, sIdx) => (
                      <div key={set.id} className="flex items-center gap-2 text-xs">
                        <span className="w-6 text-ink-muted font-mono text-[11px]">
                          #{set.setNumber}
                        </span>
                        <input
                          type="number"
                          placeholder="Reps"
                          value={set.reps || ''}
                          onChange={(e) => {
                            const updated = [...editingWorkout.exercises];
                            updated[exIdx].sets[sIdx].reps = Number(e.target.value);
                            setEditingWorkout({ ...editingWorkout, exercises: updated });
                          }}
                          className="w-20 bg-surface-elevated border border-hairline-strong rounded-lg px-2 py-1 text-xs text-ink-primary font-mono"
                        />
                        <span className="text-ink-muted text-xs">reps @</span>
                        <input
                          type="number"
                          step="0.5"
                          placeholder="Weight"
                          value={set.weight !== undefined ? set.weight : ''}
                          onChange={(e) => {
                            const updated = [...editingWorkout.exercises];
                            updated[exIdx].sets[sIdx].weight = Number(e.target.value);
                            setEditingWorkout({ ...editingWorkout, exercises: updated });
                          }}
                          className="w-20 bg-surface-elevated border border-hairline-strong rounded-lg px-2 py-1 text-xs text-ink-primary font-mono"
                        />
                        <span className="text-ink-muted font-mono text-xs">
                          {set.weightUnit || 'kg'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSet(exIdx, sIdx)}
                          className="text-ink-muted hover:text-status-negative p-1 ml-auto"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddSetToExercise(exIdx)}
                    className="text-[11px] text-accent hover:underline font-medium pt-1"
                  >
                    + Add Set
                  </button>
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Workout Notes
              </label>
              <textarea
                rows={2}
                placeholder="RPE reflections, pump, mobility notes"
                value={editingWorkout.notes || ''}
                onChange={(e) => setEditingWorkout({ ...editingWorkout, notes: e.target.value })}
                className={`${inputClass} resize-y`}
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-hairline">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setWorkoutModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Workout
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Body Measurement Modal */}
      <Modal
        isOpen={measurementModalOpen}
        onClose={() => setMeasurementModalOpen(false)}
        title="Log Body Measurement"
        maxWidth="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.target as any;
            const meas: BodyMeasurement = {
              id: `meas-${Date.now()}`,
              date: form.date.value,
              weight: form.weight.value ? Number(form.weight.value) : undefined,
              weightUnit: form.weightUnit.value as WeightUnit,
              waist: form.waist.value ? Number(form.waist.value) : undefined,
              waistUnit: 'cm',
              bodyFatPercentage: form.bodyFat.value ? Number(form.bodyFat.value) : undefined,
              notes: form.notes.value.trim() || undefined,
              createdAt: new Date().toISOString(),
            };
            onSaveMeasurement(meas);
            setMeasurementModalOpen(false);
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1">Date</label>
            <input
              name="date"
              type="date"
              defaultValue={getTodayDateString()}
              className={`${inputClass} font-mono`}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Weight</label>
              <input
                name="weight"
                type="number"
                step="0.1"
                placeholder="75.5"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Unit</label>
              <select
                name="weightUnit"
                defaultValue={data.settings.defaultWeightUnit}
                className={inputClass}
              >
                <option value="kg">kg</option>
                <option value="lbs">lbs</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Waist (cm)
              </label>
              <input
                name="waist"
                type="number"
                step="0.5"
                placeholder="82.0"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Body Fat (%)
              </label>
              <input
                name="bodyFat"
                type="number"
                step="0.1"
                placeholder="14.5"
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1">Notes</label>
            <input name="notes" type="text" placeholder="Morning fasting check" className={inputClass} />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-hairline">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setMeasurementModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Save Entry
            </Button>
          </div>
        </form>
      </Modal>

      {/* New Template Modal */}
      <Modal
        isOpen={templateModalOpen}
        onClose={() => setTemplateModalOpen(false)}
        title="Create Workout Template"
        maxWidth="md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.target as any;
            const newTemplate: WorkoutTemplate = {
              id: `tpl-${Date.now()}`,
              name: form.tplName.value,
              type: form.tplType.value as WorkoutType,
              targetDurationMinutes: Number(form.tplDuration.value) || 45,
              notes: form.tplNotes.value.trim() || undefined,
              exercises: [
                {
                  name: form.ex1Name.value || 'Compound Exercise',
                  targetSets: Number(form.ex1Sets.value) || 3,
                  targetReps: Number(form.ex1Reps.value) || 8,
                  suggestedWeight: Number(form.ex1Weight.value) || 0,
                  weightUnit: 'kg',
                },
              ],
            };
            onSaveTemplate(newTemplate);
            setTemplateModalOpen(false);
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1">
              Template Name
            </label>
            <input
              name="tplName"
              type="text"
              placeholder="e.g. Pull Day Focus"
              required
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Type</label>
              <select name="tplType" className={inputClass}>
                <option value="Strength">Strength</option>
                <option value="Cardio">Cardio</option>
                <option value="HIIT">HIIT</option>
                <option value="Mobility">Mobility</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Target Duration (min)
              </label>
              <input
                name="tplDuration"
                type="number"
                defaultValue={45}
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-surface-subtle/50 border border-hairline space-y-2">
            <span className="text-xs font-semibold text-ink-primary">
              Primary Exercise Target
            </span>
            <input
              name="ex1Name"
              type="text"
              placeholder="Exercise name"
              defaultValue="Barbell Squat"
              className={inputClass}
              required
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                name="ex1Sets"
                type="number"
                placeholder="Sets"
                defaultValue={3}
                className={`${inputClass} font-mono`}
              />
              <input
                name="ex1Reps"
                type="number"
                placeholder="Reps"
                defaultValue={5}
                className={`${inputClass} font-mono`}
              />
              <input
                name="ex1Weight"
                type="number"
                placeholder="Kg"
                defaultValue={100}
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1">Notes</label>
            <input
              name="tplNotes"
              type="text"
              placeholder="Rest intervals, warmup protocol"
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-hairline">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setTemplateModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Save Template
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteWorkoutId}
        onClose={() => setDeleteWorkoutId(null)}
        onConfirm={() => {
          if (deleteWorkoutId) onDeleteWorkout(deleteWorkoutId);
        }}
        title="Delete Workout"
        message="Are you sure you want to delete this workout record? Volume and progression calculations will adjust accordingly."
        confirmLabel="Delete Workout"
        danger
      />

      <ConfirmDialog
        isOpen={!!deleteMeasurementId}
        onClose={() => setDeleteMeasurementId(null)}
        onConfirm={() => {
          if (deleteMeasurementId) onDeleteMeasurement(deleteMeasurementId);
        }}
        title="Delete Measurement"
        message="Are you sure you want to remove this body composition record?"
        confirmLabel="Delete Record"
        danger
      />
    </div>
  );
};
