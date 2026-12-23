import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Save,
  Moon,
  Sun,
  Activity,
  Brain,
  CheckCircle,
  Sparkles,
  AlertCircle,
  Trash2,
  Star,
  Plus,
  Smartphone,
} from 'lucide-react';
import {
  AppData,
  DailyLog,
  DayRating,
  EnergyLevel,
  SleepQuality,
  StudiedTopic,
  MasteryLevel,
} from '../../types';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { SectionHeader } from '../../components/common/SectionHeader';
import { SpotlightSurface } from '../../components/common/SpotlightSurface';
import { getTodayDateString, formatDisplayDate } from '../../lib/dates/dateUtils';
import { calculateSleepDurationMinutes, formatMinutesToHours } from '../../lib/calculations/sleep';
import { subDays, addDays, parseISO, format } from 'date-fns';

interface DailyLogPageProps {
  data: AppData;
  onSaveLog: (log: DailyLog) => void;
  onDeleteLog: (id: string) => void;
  initialDate?: string;
}

export const DailyLogPage: React.FC<DailyLogPageProps> = ({
  data,
  onSaveLog,
  onDeleteLog,
  initialDate,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(initialDate || getTodayDateString());
  const [isSaved, setIsSaved] = useState<boolean>(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false);

  const existingLog = useMemo(() => {
    return data.dailyLogs.find((l) => l.date === selectedDate);
  }, [data.dailyLogs, selectedDate]);

  const [dayRating, setDayRating] = useState<DayRating | undefined>(undefined);
  const [mood, setMood] = useState<string>('');
  const [energyLevel, setEnergyLevel] = useState<EnergyLevel | undefined>(undefined);
  const [notesAndReflection, setNotesAndReflection] = useState<string>('');

  const [bedtime, setBedtime] = useState<string>('23:00');
  const [wakeTime, setWakeTime] = useState<string>('07:00');
  const [sleepQuality, setSleepQuality] = useState<SleepQuality | undefined>(undefined);
  const [sleepNotes, setSleepNotes] = useState<string>('');

  const [steps, setSteps] = useState<number | undefined>(undefined);
  const [workoutDuration, setWorkoutDuration] = useState<number | undefined>(undefined);
  const [studyDuration, setStudyDuration] = useState<number | undefined>(undefined);
  const [readingDuration, setReadingDuration] = useState<number | undefined>(undefined);
  const [entertainmentDuration, setEntertainmentDuration] = useState<number | undefined>(undefined);
  const [activityNotes, setActivityNotes] = useState<string>('');
  const [negativeHabitNotes, setNegativeHabitNotes] = useState<string>('');

  const [studiedTopics, setStudiedTopics] = useState<StudiedTopic[]>([]);
  const [topicName, setTopicName] = useState<string>('');
  const [topicMinutes, setTopicMinutes] = useState<number>(45);
  const [topicRetention, setTopicRetention] = useState<number>(8);
  const [topicMastery, setTopicMastery] = useState<MasteryLevel>('Proficient');
  const [topicNotes, setTopicNotes] = useState<string>('');
  const [mainLearning, setMainLearning] = useState<string>('');
  const [keyTakeaway, setKeyTakeaway] = useState<string>('');

  const [whatWentWell, setWhatWentWell] = useState<string>('');
  const [whatWentPoorly, setWhatWentPoorly] = useState<string>('');
  const [whatDidILearn, setWhatDidILearn] = useState<string>('');
  const [whatShouldIImprove, setWhatShouldIImprove] = useState<string>('');
  const [mostImportantTaskTomorrow, setMostImportantTaskTomorrow] = useState<string>('');

  const autoCalculatedSleepMin = useMemo(() => {
    return calculateSleepDurationMinutes(bedtime, wakeTime);
  }, [bedtime, wakeTime]);

  const totalTopicsStudyMinutes = useMemo(() => {
    return studiedTopics.reduce((sum, t) => sum + (t.durationMinutes || 0), 0);
  }, [studiedTopics]);

  const avgRetentionRating = useMemo(() => {
    if (studiedTopics.length === 0) return 0;
    const rated = studiedTopics.filter((t) => t.retentionRating !== undefined);
    if (rated.length === 0) return 0;
    const total = rated.reduce((sum, t) => sum + (t.retentionRating || 0), 0);
    return Math.round((total / rated.length) * 10) / 10;
  }, [studiedTopics]);

  useEffect(() => {
    if (existingLog) {
      setDayRating(existingLog.dayRating);
      setMood(existingLog.mood || '');
      setEnergyLevel(existingLog.energyLevel);
      setNotesAndReflection(existingLog.notesAndReflection || '');
      setBedtime(existingLog.bedtime || '23:00');
      setWakeTime(existingLog.wakeTime || '07:00');
      setSleepQuality(existingLog.sleepQuality);
      setSleepNotes(existingLog.sleepNotes || '');
      setSteps(existingLog.steps);
      setWorkoutDuration(existingLog.workoutDurationMinutes);
      setStudyDuration(existingLog.studyDurationMinutes);
      setReadingDuration(existingLog.readingDurationMinutes);
      setEntertainmentDuration(existingLog.entertainmentDurationMinutes);
      setActivityNotes(existingLog.activityNotes || '');
      setNegativeHabitNotes(existingLog.negativeHabitNotes || '');

      if (existingLog.studiedTopics && existingLog.studiedTopics.length > 0) {
        setStudiedTopics(existingLog.studiedTopics);
      } else if (existingLog.topicsStudied && existingLog.topicsStudied.length > 0) {
        const legacyTopics = existingLog.topicsStudied;
        setStudiedTopics(
          legacyTopics.map((t, idx) => ({
            id: `legacy-${idx}`,
            name: t,
            durationMinutes: Math.round(
              (existingLog.studyDurationMinutes || 60) / legacyTopics.length
            ),
            retentionRating: 8,
            masteryLevel: 'Proficient',
          }))
        );
      } else {
        setStudiedTopics([]);
      }

      setMainLearning(existingLog.mainLearningCompleted || '');
      setKeyTakeaway(existingLog.keyTakeaway || '');
      setWhatWentWell(existingLog.whatWentWell || '');
      setWhatWentPoorly(existingLog.whatWentPoorly || '');
      setWhatDidILearn(existingLog.whatDidILearn || '');
      setWhatShouldIImprove(existingLog.whatShouldIImproveTomorrow || '');
      setMostImportantTaskTomorrow(existingLog.mostImportantTaskTomorrow || '');
    } else {
      setDayRating(8);
      setMood('');
      setEnergyLevel(8);
      setNotesAndReflection('');
      setBedtime('23:00');
      setWakeTime('07:00');
      setSleepQuality(8);
      setSleepNotes('');
      setSteps(undefined);
      setWorkoutDuration(undefined);
      setStudyDuration(undefined);
      setReadingDuration(undefined);
      setEntertainmentDuration(undefined);
      setActivityNotes('');
      setNegativeHabitNotes('');
      setStudiedTopics([]);
      setTopicName('');
      setTopicMinutes(45);
      setTopicRetention(8);
      setTopicMastery('Proficient');
      setTopicNotes('');
      setMainLearning('');
      setKeyTakeaway('');
      setWhatWentWell('');
      setWhatWentPoorly('');
      setWhatDidILearn('');
      setWhatShouldIImprove('');
      setMostImportantTaskTomorrow('');
    }
    setIsSaved(true);
  }, [selectedDate, existingLog]);

  const handleFieldChange = () => {
    setIsSaved(false);
  };

  const handleSave = () => {
    const log: DailyLog = {
      id: existingLog?.id || `log-${selectedDate}`,
      date: selectedDate,
      dayRating,
      mood: mood.trim() || undefined,
      energyLevel,
      notesAndReflection: notesAndReflection.trim() || undefined,
      bedtime,
      wakeTime,
      sleepDurationMinutes: autoCalculatedSleepMin,
      sleepQuality,
      sleepNotes: sleepNotes.trim() || undefined,
      steps: steps !== undefined && !isNaN(steps) ? Number(steps) : undefined,
      workoutDurationMinutes:
        workoutDuration !== undefined && !isNaN(workoutDuration)
          ? Number(workoutDuration)
          : undefined,
      studyDurationMinutes:
        studyDuration !== undefined && !isNaN(studyDuration)
          ? Number(studyDuration)
          : totalTopicsStudyMinutes > 0
          ? totalTopicsStudyMinutes
          : undefined,
      readingDurationMinutes:
        readingDuration !== undefined && !isNaN(readingDuration)
          ? Number(readingDuration)
          : undefined,
      entertainmentDurationMinutes:
        entertainmentDuration !== undefined && !isNaN(entertainmentDuration)
          ? Number(entertainmentDuration)
          : undefined,
      activityNotes: activityNotes.trim() || undefined,
      negativeHabitNotes: negativeHabitNotes.trim() || undefined,
      topicsStudied: studiedTopics.map((t) => t.name),
      studiedTopics: studiedTopics.length > 0 ? studiedTopics : undefined,
      mainLearningCompleted: mainLearning.trim() || undefined,
      keyTakeaway: keyTakeaway.trim() || undefined,
      whatWentWell: whatWentWell.trim() || undefined,
      whatWentPoorly: whatWentPoorly.trim() || undefined,
      whatDidILearn: whatDidILearn.trim() || undefined,
      whatShouldIImproveTomorrow: whatShouldIImprove.trim() || undefined,
      mostImportantTaskTomorrow: mostImportantTaskTomorrow.trim() || undefined,
      createdAt: existingLog?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSaveLog(log);
    setIsSaved(true);
  };

  const handleAddStudiedTopic = () => {
    if (!topicName.trim()) return;
    const newTopic: StudiedTopic = {
      id: `topic-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: topicName.trim(),
      durationMinutes: topicMinutes > 0 ? Number(topicMinutes) : undefined,
      retentionRating: topicRetention,
      masteryLevel: topicMastery,
      notes: topicNotes.trim() || undefined,
    };
    const updated = [...studiedTopics, newTopic];
    setStudiedTopics(updated);

    const newTotal = updated.reduce((sum, t) => sum + (t.durationMinutes || 0), 0);
    if (newTotal > 0) {
      setStudyDuration(newTotal);
    }

    setTopicName('');
    setTopicNotes('');
    setTopicMinutes(45);
    setTopicRetention(8);
    setTopicMastery('Proficient');
    handleFieldChange();
  };

  const handleRemoveStudiedTopic = (id: string) => {
    const updated = studiedTopics.filter((t) => t.id !== id);
    setStudiedTopics(updated);
    const newTotal = updated.reduce((sum, t) => sum + (t.durationMinutes || 0), 0);
    if (newTotal > 0) {
      setStudyDuration(newTotal);
    }
    handleFieldChange();
  };

  const navigateDate = (deltaDays: number) => {
    const cur = parseISO(selectedDate);
    const next = deltaDays > 0 ? addDays(cur, deltaDays) : subDays(cur, Math.abs(deltaDays));
    setSelectedDate(format(next, 'yyyy-MM-dd'));
  };

  const inputClass =
    'w-full bg-surface-subtle border border-hairline-strong rounded-xl px-3.5 py-2 text-xs text-ink-primary placeholder-ink-faint focus:outline-none focus:border-accent';

  return (
    <div className="space-y-8 animate-kinetic-in">
      <SectionHeader
        index="02"
        eyebrow="Daily Telemetry"
        title="Daily Log & Review"
        subtitle="Capture circadian sleep architecture, daily effort, topic mastery, and structured evening reflection."
        badge={
          <span className="text-xs font-mono flex items-center gap-1.5">
            {isSaved ? (
              <span className="text-status-positive flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" /> Saved
              </span>
            ) : (
              <span className="text-status-warning flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Unsaved
              </span>
            )}
          </span>
        }
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            {existingLog && (
              <Button
                variant="danger"
                size="sm"
                icon={<Trash2 className="w-4 h-4" />}
                onClick={() => setShowDeleteConfirm(true)}
              >
                Delete
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              icon={<Save className="w-4 h-4" />}
              onClick={handleSave}
            >
              Save Record
            </Button>
          </div>
        }
      />

      {/* Date Navigation Strip */}
      <SpotlightSurface className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center rounded-xl bg-surface-subtle border border-hairline-strong p-1">
            <button
              type="button"
              onClick={() => navigateDate(-1)}
              className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-elevated transition-colors"
              title="Previous Day"
              aria-label="Previous Day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-xs sm:text-sm font-mono font-semibold text-ink-primary px-2 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => navigateDate(1)}
              className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-elevated transition-colors"
              title="Next Day"
              aria-label="Next Day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedDate(getTodayDateString())}
          >
            Jump to Today
          </Button>
        </div>

        {!existingLog && (
          <Button
            variant="outline"
            size="sm"
            icon={<Sparkles className="w-3.5 h-3.5 text-accent" />}
            onClick={() => {
              setDayRating(8);
              setMood('Focused & Clear');
              setEnergyLevel(8);
              setBedtime('23:00');
              setWakeTime('07:00');
              setSleepQuality(8);
              setSleepNotes('Woke up rested and energized.');
              setSteps(9500);
              setWorkoutDuration(50);
              setStudyDuration(110);
              setReadingDuration(35);
              setStudiedTopics([
                {
                  id: `topic-${Date.now()}-1`,
                  name: 'Systems Architecture & Performance Optimization',
                  durationMinutes: 65,
                  retentionRating: 9,
                  masteryLevel: 'Proficient',
                  notes: 'Core principles of latency reduction and throughput scaling.',
                },
                {
                  id: `topic-${Date.now()}-2`,
                  name: 'High Leverage Engineering Practices',
                  durationMinutes: 45,
                  retentionRating: 8,
                  masteryLevel: 'Proficient',
                  notes: 'Systemic documentation and shared automation templates.',
                },
              ]);
              setMainLearning('High leverage activities multiply long-term execution speed.');
              setKeyTakeaway('Invest time in tools and systems that compound efficiency.');
              setWhatWentWell('Completed uninterrupted morning deep work block.');
              setWhatWentPoorly('None.');
              setWhatDidILearn('Consistent sleep timing directly correlates with afternoon alertness.');
              setWhatShouldIImprove('Keep hydration consistent.');
              setMostImportantTaskTomorrow('Review technical specs and complete workout routine.');
              setIsSaved(false);
            }}
          >
            Fill Sample for This Day
          </Button>
        )}
      </SpotlightSurface>

      {/* Main Editor Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column */}
        <div className="space-y-6 min-w-0">
          {/* 1. Day Rating & Mindset */}
          <SpotlightSurface className="p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-hairline">
              <span className="text-xs font-semibold text-ink-primary flex items-center gap-2">
                <Sun className="w-4 h-4 text-status-warning" />
                <span>01 / Day Rating &amp; Mindset</span>
              </span>
              <span className="text-xs text-ink-muted font-mono">
                {formatDisplayDate(selectedDate)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-2">
                  Day Rating (1 – 10)
                </label>
                <div className="flex items-center gap-1 flex-wrap">
                  {([1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as DayRating[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setDayRating(r);
                        handleFieldChange();
                      }}
                      className={`w-7 h-7 rounded-lg text-xs font-mono font-semibold transition-all ${
                        dayRating === r
                          ? 'bg-accent text-accent-contrast shadow-glow-sm font-bold'
                          : 'bg-surface-subtle text-ink-muted hover:text-ink-primary border border-hairline'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-2">
                  Energy Level (1 – 10)
                </label>
                <div className="flex items-center gap-1 flex-wrap">
                  {([1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as EnergyLevel[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setEnergyLevel(r);
                        handleFieldChange();
                      }}
                      className={`w-7 h-7 rounded-lg text-xs font-mono font-semibold transition-all ${
                        energyLevel === r
                          ? 'bg-status-positive text-[#09090B] font-bold'
                          : 'bg-surface-subtle text-ink-muted hover:text-ink-primary border border-hairline'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1.5">
                Mood / Mental State
              </label>
              <input
                type="text"
                placeholder="e.g. Focused & Energized, Calm, Fatigued, High Momentum"
                value={mood}
                onChange={(e) => {
                  setMood(e.target.value);
                  handleFieldChange();
                }}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1.5">
                Notes &amp; General Reflection
              </label>
              <textarea
                rows={3}
                placeholder="What was the dominant rhythm of today?"
                value={notesAndReflection}
                onChange={(e) => {
                  setNotesAndReflection(e.target.value);
                  handleFieldChange();
                }}
                className={`${inputClass} resize-y`}
              />
            </div>
          </SpotlightSurface>

          {/* 2. Sleep Architecture */}
          <SpotlightSurface className="p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-hairline">
              <span className="text-xs font-semibold text-ink-primary flex items-center gap-2">
                <Moon className="w-4 h-4 text-accent" />
                <span>02 / Sleep Architecture</span>
              </span>
              {autoCalculatedSleepMin !== undefined && (
                <Badge variant="brand" size="sm">
                  {formatMinutesToHours(autoCalculatedSleepMin)} (
                  {(autoCalculatedSleepMin / 60).toFixed(1)}h)
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Bedtime</label>
                <input
                  type="time"
                  value={bedtime}
                  onChange={(e) => {
                    setBedtime(e.target.value);
                    handleFieldChange();
                  }}
                  className={`${inputClass} font-mono`}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Wake Time</label>
                <input
                  type="time"
                  value={wakeTime}
                  onChange={(e) => {
                    setWakeTime(e.target.value);
                    handleFieldChange();
                  }}
                  className={`${inputClass} font-mono`}
                />
              </div>

              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Quality (1 – 10)
                </label>
                <select
                  value={sleepQuality || ''}
                  onChange={(e) => {
                    setSleepQuality(
                      e.target.value ? (Number(e.target.value) as SleepQuality) : undefined
                    );
                    handleFieldChange();
                  }}
                  className={`${inputClass} font-mono`}
                >
                  <option value="">Select score</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                    <option key={num} value={num}>
                      {num} / 10
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Sleep Notes</label>
              <input
                type="text"
                placeholder="e.g. Woke refreshed, light interruption around 4 AM, dark room"
                value={sleepNotes}
                onChange={(e) => {
                  setSleepNotes(e.target.value);
                  handleFieldChange();
                }}
                className={inputClass}
              />
            </div>
          </SpotlightSurface>

          {/* 3. Daily Activity Durations */}
          <SpotlightSurface className="p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-hairline">
              <span className="text-xs font-semibold text-ink-primary flex items-center gap-2">
                <Activity className="w-4 h-4 text-status-positive" />
                <span>03 / Daily Activity Durations</span>
              </span>
            </div>

            {existingLog?.screenTimeBreakdown && (
              <div className="p-3.5 rounded-xl bg-surface-subtle/50 border border-accent-border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink-primary flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-accent" />
                    <span>Auto-Imported Screen Time</span>
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-accent-soft border border-accent-border text-accent">
                    {Math.floor((existingLog.screenTimeBreakdown.totalMinutes || 0) / 60)}h{' '}
                    {(existingLog.screenTimeBreakdown.totalMinutes || 0) % 60}m Total
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-wrap text-[11px] font-mono text-ink-muted">
                  <span className="text-accent">
                    Focus: {existingLog.screenTimeBreakdown.focusMinutes}m
                  </span>
                  <span>•</span>
                  <span className="text-status-positive">
                    Reading: {existingLog.screenTimeBreakdown.readingMinutes}m
                  </span>
                  <span>•</span>
                  <span className="text-status-negative">
                    Distractions: {existingLog.screenTimeBreakdown.entertainmentMinutes}m
                  </span>
                </div>
                {existingLog.screenTimeBreakdown.topApps.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-1.5 border-t border-hairline">
                    {existingLog.screenTimeBreakdown.topApps.slice(0, 4).map((app, i) => (
                      <span
                        key={i}
                        className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-surface-elevated border border-hairline text-ink-primary"
                      >
                        {app.name}: {app.durationMinutes}m
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Steps</label>
                <input
                  type="number"
                  placeholder="10000"
                  value={steps !== undefined ? steps : ''}
                  onChange={(e) => {
                    setSteps(e.target.value ? Number(e.target.value) : undefined);
                    handleFieldChange();
                  }}
                  className={`${inputClass} font-mono`}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Workout (min)
                </label>
                <input
                  type="number"
                  placeholder="50"
                  value={workoutDuration !== undefined ? workoutDuration : ''}
                  onChange={(e) => {
                    setWorkoutDuration(e.target.value ? Number(e.target.value) : undefined);
                    handleFieldChange();
                  }}
                  className={`${inputClass} font-mono`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-ink-muted">Study (min)</label>
                  {totalTopicsStudyMinutes > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setStudyDuration(totalTopicsStudyMinutes);
                        handleFieldChange();
                      }}
                      className="text-[10px] font-mono text-accent hover:underline"
                    >
                      Sync {totalTopicsStudyMinutes}m
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  placeholder="120"
                  value={studyDuration !== undefined ? studyDuration : ''}
                  onChange={(e) => {
                    setStudyDuration(e.target.value ? Number(e.target.value) : undefined);
                    handleFieldChange();
                  }}
                  className={`${inputClass} font-mono`}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Reading (min)
                </label>
                <input
                  type="number"
                  placeholder="30"
                  value={readingDuration !== undefined ? readingDuration : ''}
                  onChange={(e) => {
                    setReadingDuration(e.target.value ? Number(e.target.value) : undefined);
                    handleFieldChange();
                  }}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            {/* Negative Habit Tracker */}
            <div className="p-3.5 rounded-xl bg-status-negative/5 border border-status-negative/25 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-status-negative">
                  Entertainment &amp; Distractions
                </span>
                <span className="text-[10px] text-status-negative font-mono font-medium">
                  Lowers 7-Day Baseline
                </span>
              </div>
              <p className="text-[11px] text-ink-muted">
                Track gaming, social media doomscrolling, or passive streaming that offsets net output.
              </p>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type="number"
                    placeholder="e.g. 60"
                    value={entertainmentDuration !== undefined ? entertainmentDuration : ''}
                    onChange={(e) => {
                      setEntertainmentDuration(
                        e.target.value ? Number(e.target.value) : undefined
                      );
                      handleFieldChange();
                    }}
                    className="w-full bg-surface-subtle border border-status-negative/30 rounded-xl px-3 py-2 text-xs text-ink-primary focus:outline-none font-mono"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-ink-faint font-mono">
                    min
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEntertainmentDuration((entertainmentDuration || 0) + 30);
                    handleFieldChange();
                  }}
                  className="px-2.5 py-2 text-xs rounded-xl bg-status-negative/10 hover:bg-status-negative/20 text-status-negative border border-status-negative/25 font-mono transition-colors"
                >
                  +30m
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEntertainmentDuration((entertainmentDuration || 0) + 60);
                    handleFieldChange();
                  }}
                  className="px-2.5 py-2 text-xs rounded-xl bg-status-negative/10 hover:bg-status-negative/20 text-status-negative border border-status-negative/25 font-mono transition-colors"
                >
                  +1h
                </button>
              </div>

              <input
                type="text"
                placeholder="Notes on distractions (e.g. 1h late night YouTube)"
                value={negativeHabitNotes}
                onChange={(e) => {
                  setNegativeHabitNotes(e.target.value);
                  handleFieldChange();
                }}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Activity Notes
              </label>
              <input
                type="text"
                placeholder="Walked in evening, stretched hamstrings"
                value={activityNotes}
                onChange={(e) => {
                  setActivityNotes(e.target.value);
                  handleFieldChange();
                }}
                className={inputClass}
              />
            </div>
          </SpotlightSurface>
        </div>

        {/* Right Column */}
        <div className="space-y-6 min-w-0">
          {/* 4. Learning & Topic Mastery */}
          <SpotlightSurface className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-hairline gap-2">
              <span className="text-xs font-semibold text-ink-primary flex items-center gap-2">
                <Brain className="w-4 h-4 text-accent" />
                <span>04 / Learning &amp; Retention Mastery</span>
              </span>
              <div className="flex items-center gap-2 flex-wrap text-[11px] font-mono">
                <span className="px-2 py-0.5 rounded-md bg-accent-soft text-accent border border-accent-border">
                  {formatMinutesToHours(totalTopicsStudyMinutes)} total
                </span>
                {avgRetentionRating > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-status-warning/10 text-status-warning border border-status-warning/25 flex items-center gap-1">
                    <Star className="w-3 h-3 fill-status-warning" />
                    <span>{avgRetentionRating}/10</span>
                  </span>
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-surface-subtle/50 border border-hairline space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-primary flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-accent" />
                  <span>Log Studied Topic</span>
                </span>
                <span className="text-[10px] text-ink-faint font-mono">
                  Syncs to daily study time
                </span>
              </div>

              <input
                type="text"
                placeholder="Topic or concept studied (e.g. Distributed Consensus, Raft Protocol)"
                value={topicName}
                onChange={(e) => setTopicName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddStudiedTopic();
                  }
                }}
                className={inputClass}
              />

              <div className="space-y-1.5">
                <label className="block text-[11px] text-ink-muted font-medium">
                  Study Duration
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type="number"
                      placeholder="45"
                      value={topicMinutes > 0 ? topicMinutes : ''}
                      onChange={(e) => setTopicMinutes(e.target.value ? Number(e.target.value) : 0)}
                      className={`${inputClass} font-mono`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-ink-faint font-mono">
                      min
                    </span>
                  </div>
                  {[15, 30, 45, 60].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setTopicMinutes(mins)}
                      className={`px-2.5 py-2 text-xs rounded-xl border font-mono transition-colors ${
                        topicMinutes === mins
                          ? 'bg-accent-soft text-accent border-accent-border font-semibold'
                          : 'bg-surface-elevated text-ink-muted border-hairline hover:text-ink-primary'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-ink-muted font-medium flex items-center gap-1">
                    <Star className="w-3 h-3 text-status-warning" />
                    <span>Retention / Recall Score</span>
                  </span>
                  <span className="font-mono text-status-warning font-semibold">
                    {topicRetention}/10
                  </span>
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => (
                    <button
                      key={score}
                      type="button"
                      onClick={() => setTopicRetention(score)}
                      className={`w-7 h-7 rounded-lg text-xs font-mono font-medium transition-all ${
                        topicRetention === score
                          ? 'bg-accent text-accent-contrast font-bold'
                          : 'bg-surface-elevated text-ink-muted hover:text-ink-primary border border-hairline'
                      }`}
                    >
                      {score}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] text-ink-muted font-medium">
                  Mastery Level
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(['Beginner', 'Developing', 'Proficient', 'Mastered'] as MasteryLevel[]).map(
                    (level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setTopicMastery(level)}
                        className={`px-2.5 py-1.5 text-xs rounded-xl border text-center font-medium transition-all ${
                          topicMastery === level
                            ? 'bg-accent-soft text-accent border-accent-border font-semibold'
                            : 'bg-surface-elevated text-ink-muted border-hairline hover:text-ink-primary'
                        }`}
                      >
                        {level}
                      </button>
                    )
                  )}
                </div>
              </div>

              <input
                type="text"
                placeholder="Key takeaway, tricky edge cases, or mental model (optional)"
                value={topicNotes}
                onChange={(e) => setTopicNotes(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddStudiedTopic();
                  }
                }}
                className={inputClass}
              />

              <Button
                variant="primary"
                size="sm"
                onClick={handleAddStudiedTopic}
                disabled={!topicName.trim()}
                className="w-full"
                icon={<Plus className="w-3.5 h-3.5" />}
              >
                Add Studied Topic
              </Button>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-2">
                Topics Covered Today ({studiedTopics.length})
              </label>

              {studiedTopics.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-hairline text-center">
                  <p className="text-xs text-ink-muted">
                    No topics logged yet today. Add subjects above to track retention over time.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-hairline border border-hairline rounded-xl overflow-hidden bg-surface-subtle/20">
                  {studiedTopics.map((t) => (
                    <div
                      key={t.id}
                      className="p-3 hover:bg-surface-subtle/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-ink-primary">{t.name}</span>
                          {t.durationMinutes && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-accent-soft text-accent border border-accent-border">
                              {t.durationMinutes}m
                            </span>
                          )}
                          {t.masteryLevel && (
                            <Badge variant="muted" size="sm">
                              {t.masteryLevel}
                            </Badge>
                          )}
                          {t.retentionRating !== undefined && (
                            <span className="text-[10px] font-mono text-status-warning flex items-center gap-1">
                              <Star className="w-2.5 h-2.5 fill-status-warning" />
                              <span>{t.retentionRating}/10</span>
                            </span>
                          )}
                        </div>
                        {t.notes && <p className="text-[11px] text-ink-muted">{t.notes}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveStudiedTopic(t.id)}
                        className="self-end sm:self-center p-1.5 rounded-lg text-ink-muted hover:text-status-negative transition-colors"
                        title="Remove topic"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1.5">
                Main Learning Completed
              </label>
              <textarea
                rows={2}
                placeholder="What core concept, technique, or mechanism did you master?"
                value={mainLearning}
                onChange={(e) => {
                  setMainLearning(e.target.value);
                  handleFieldChange();
                }}
                className={`${inputClass} resize-y`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1.5">
                Key Takeaway / High-Impact Rule
              </label>
              <input
                type="text"
                placeholder="One sentence rule of thumb or mental model"
                value={keyTakeaway}
                onChange={(e) => {
                  setKeyTakeaway(e.target.value);
                  handleFieldChange();
                }}
                className={inputClass}
              />
            </div>
          </SpotlightSurface>

          {/* 5. Daily Structured Review */}
          <SpotlightSurface className="p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-hairline">
              <span className="text-xs font-semibold text-ink-primary flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-status-positive" />
                <span>05 / Daily Structured Review</span>
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-status-positive mb-1">
                What went well?
              </label>
              <textarea
                rows={2}
                placeholder="Wins, focused flow states, executed tasks..."
                value={whatWentWell}
                onChange={(e) => {
                  setWhatWentWell(e.target.value);
                  handleFieldChange();
                }}
                className={`${inputClass} resize-y`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-status-negative mb-1">
                What went poorly / friction points?
              </label>
              <textarea
                rows={2}
                placeholder="Distractions, procrastination, fatigue, delayed start..."
                value={whatWentPoorly}
                onChange={(e) => {
                  setWhatWentPoorly(e.target.value);
                  handleFieldChange();
                }}
                className={`${inputClass} resize-y`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                What should I improve tomorrow?
              </label>
              <input
                type="text"
                placeholder="Targeted tactical adjustment for tomorrow"
                value={whatShouldIImprove}
                onChange={(e) => {
                  setWhatShouldIImprove(e.target.value);
                  handleFieldChange();
                }}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-accent mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Most Important Task for Tomorrow (#1 Priority)</span>
              </label>
              <input
                type="text"
                placeholder="The single highest-leverage task to execute first"
                value={mostImportantTaskTomorrow}
                onChange={(e) => {
                  setMostImportantTaskTomorrow(e.target.value);
                  handleFieldChange();
                }}
                className="w-full bg-surface-subtle border border-accent-border rounded-xl px-3.5 py-2 text-xs text-ink-primary focus:outline-none focus:border-accent font-medium"
              />
            </div>
          </SpotlightSurface>
        </div>
      </div>

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={() => {
          if (existingLog) onDeleteLog(existingLog.id);
        }}
        title="Delete Daily Log"
        message={`Are you sure you want to permanently delete the log for ${selectedDate}? This action cannot be undone.`}
        confirmLabel="Delete Log"
        danger
      />
    </div>
  );
};
