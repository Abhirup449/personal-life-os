import React, { useState, useMemo, useEffect } from 'react';
import {
  Star,
  CheckCircle2,
  Clock,
  BookOpen,
  Plus,
  Play,
  Pause,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Search,
  BookMarked,
  TrendingUp,
  Layers,
  Award,
  Check,
  Edit2,
  Trash2,
  Calendar,
  Zap,
} from 'lucide-react';
import { AppData, StudyTopicItem, StudySettings, StudySectionId } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { ProgressBar } from '../../components/common/ProgressBar';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { StatCard } from '../../components/common/StatCard';
import { SectionHeader } from '../../components/common/SectionHeader';
import { SpotlightSurface } from '../../components/common/SpotlightSurface';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { getDefaultStudyTopics, getDefaultStudySettings } from '../../lib/storage/studyData';

interface StudyPageProps {
  data: AppData;
  onSaveTopic: (topic: StudyTopicItem) => void;
  onDeleteTopic: (id: string) => void;
  onUpdateProgress: (id: string, percentage: number, isCompleted?: boolean) => void;
  onToggleStarred: (id: string) => void;
  onToggleSubtopic: (topicId: string, subtopicId: string) => void;
  onLogSession: (topicId: string, durationMinutes: number, sessionNotes?: string) => void;
  onSaveSettings: (settings: StudySettings) => void;
  onResetBaseline: () => void;
}

export const StudyPage: React.FC<StudyPageProps> = ({
  data,
  onSaveTopic,
  onDeleteTopic,
  onUpdateProgress,
  onToggleStarred,
  onToggleSubtopic,
  onLogSession,
  onSaveSettings,
  onResetBaseline,
}) => {
  const topics = useMemo(() => data.studyTopics || getDefaultStudyTopics(), [data.studyTopics]);
  const settings = useMemo(
    () => data.studySettings || getDefaultStudySettings(),
    [data.studySettings]
  );

  const [selectedSection, setSelectedSection] = useState<
    'all' | 'A' | 'B' | 'C' | 'starred' | 'completed' | 'in-progress'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedTopicId, setExpandedTopicId] = useState<string | null>(null);

  const [referenceOpen, setReferenceOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<StudyTopicItem | null>(null);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  const [timerTopicId, setTimerTopicId] = useState<string>(() => {
    const defaultTopic = topics.find((t) => t.isStarred && !t.isCompleted) || topics[0];
    return defaultTopic?.id || '';
  });
  const [timerMode, setTimerMode] = useState<'pomodoro' | 'deep' | 'stopwatch'>('pomodoro');
  const [timerSecondsLeft, setTimerSecondsLeft] = useState(25 * 60);
  const [stopwatchSeconds, setStopwatchSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [sessionNotes, setSessionNotes] = useState('');
  const [sessionLoggedAlert, setSessionLoggedAlert] = useState<string | null>(null);

  const activeTopic = topics.find((t) => t.id === timerTopicId) || topics[0];

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        if (timerMode === 'stopwatch') {
          setStopwatchSeconds((prev) => prev + 1);
        } else {
          setTimerSecondsLeft((prev) => {
            if (prev <= 1) {
              setIsTimerRunning(false);
              return 0;
            }
            return prev - 1;
          });
        }
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, timerMode]);

  const handleSetTimerMode = (mode: 'pomodoro' | 'deep' | 'stopwatch') => {
    setTimerMode(mode);
    setIsTimerRunning(false);
    if (mode === 'pomodoro') setTimerSecondsLeft(25 * 60);
    if (mode === 'deep') setTimerSecondsLeft(50 * 60);
    if (mode === 'stopwatch') setStopwatchSeconds(0);
  };

  const handleResetTimer = () => {
    setIsTimerRunning(false);
    if (timerMode === 'pomodoro') setTimerSecondsLeft(25 * 60);
    if (timerMode === 'deep') setTimerSecondsLeft(50 * 60);
    if (timerMode === 'stopwatch') setStopwatchSeconds(0);
  };

  const handleSaveTimerSession = () => {
    let minutes = 0;
    if (timerMode === 'stopwatch') {
      minutes = Math.max(1, Math.round(stopwatchSeconds / 60));
    } else {
      const totalExpected = timerMode === 'pomodoro' ? 25 * 60 : 50 * 60;
      const elapsed = totalExpected - timerSecondsLeft;
      minutes = Math.max(1, Math.round(elapsed / 60));
    }

    if (timerTopicId) {
      onLogSession(timerTopicId, minutes, sessionNotes);
      const topicName = activeTopic?.shortName || activeTopic?.code || 'Topic';
      setSessionLoggedAlert(
        `Logged ${minutes}m of study for ${topicName}. Automatically synced to Today's Daily Log.`
      );
      setTimeout(() => setSessionLoggedAlert(null), 4000);
      handleResetTimer();
      setSessionNotes('');
    }
  };

  const formatTimerTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const totalTopics = topics.length;
  const completedTopics = topics.filter(
    (t) => t.isCompleted || t.completionPercentage >= 100
  ).length;
  const inProgressTopics = topics.filter(
    (t) => !t.isCompleted && t.completionPercentage > 0 && t.completionPercentage < 100
  ).length;

  const overallProgress = useMemo(() => {
    if (topics.length === 0) return 0;
    const sum = topics.reduce((acc, t) => acc + (t.completionPercentage || 0), 0);
    return Math.round(sum / topics.length);
  }, [topics]);

  const starredTopics = useMemo(() => topics.filter((t) => t.isStarred), [topics]);
  const starredProgress = useMemo(() => {
    if (starredTopics.length === 0) return 0;
    const sum = starredTopics.reduce((acc, t) => acc + (t.completionPercentage || 0), 0);
    return Math.round(sum / starredTopics.length);
  }, [starredTopics]);

  const sectionAProgress = useMemo(() => {
    const items = topics.filter((t) => t.section === 'A');
    if (items.length === 0) return 0;
    return Math.round(items.reduce((acc, t) => acc + t.completionPercentage, 0) / items.length);
  }, [topics]);

  const sectionBProgress = useMemo(() => {
    const items = topics.filter((t) => t.section === 'B');
    if (items.length === 0) return 0;
    return Math.round(items.reduce((acc, t) => acc + t.completionPercentage, 0) / items.length);
  }, [topics]);

  const sectionCProgress = useMemo(() => {
    const items = topics.filter((t) => t.section === 'C');
    if (items.length === 0) return 0;
    return Math.round(items.reduce((acc, t) => acc + t.completionPercentage, 0) / items.length);
  }, [topics]);

  const totalStudyHours = useMemo(() => {
    return Math.round(topics.reduce((acc, t) => acc + (t.studyHoursTotal || 0), 0) * 10) / 10;
  }, [topics]);

  const filteredTopics = useMemo(() => {
    return topics.filter((t) => {
      if (selectedSection === 'A' && t.section !== 'A') return false;
      if (selectedSection === 'B' && t.section !== 'B') return false;
      if (selectedSection === 'C' && t.section !== 'C') return false;
      if (selectedSection === 'starred' && !t.isStarred) return false;
      if (selectedSection === 'completed' && !t.isCompleted && t.completionPercentage < 100)
        return false;
      if (
        selectedSection === 'in-progress' &&
        (t.isCompleted || t.completionPercentage === 0 || t.completionPercentage >= 100)
      )
        return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesCode = t.code.toLowerCase().includes(q);
        const matchesTitle = t.title.toLowerCase().includes(q);
        const matchesShort = t.shortName.toLowerCase().includes(q);
        const matchesDesc = t.description.toLowerCase().includes(q);
        const matchesSubtopics = t.subtopics.some((s) => s.title.toLowerCase().includes(q));
        const matchesFormulas = t.keyFormulasAndConcepts.some((f) =>
          f.toLowerCase().includes(q)
        );
        return (
          matchesCode ||
          matchesTitle ||
          matchesShort ||
          matchesDesc ||
          matchesSubtopics ||
          matchesFormulas
        );
      }
      return true;
    });
  }, [topics, selectedSection, searchQuery]);

  const examDaysRemaining = useMemo(() => {
    if (!settings.targetExamDate) return null;
    const target = new Date(settings.targetExamDate);
    const now = new Date();
    const diff = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  }, [settings.targetExamDate]);

  // SVG Ring Progress for Timer
  const totalDurationSec =
    timerMode === 'pomodoro' ? 25 * 60 : timerMode === 'deep' ? 50 * 60 : 60 * 60;
  const timerProgressRatio =
    timerMode === 'stopwatch'
      ? (stopwatchSeconds % 3600) / 3600
      : (totalDurationSec - timerSecondsLeft) / totalDurationSec;

  const inputClass =
    'w-full px-3 py-2 bg-surface-subtle border border-hairline-strong rounded-xl text-xs text-ink-primary placeholder-ink-faint focus:outline-none focus:border-accent';

  return (
    <div className="space-y-8 pb-16 animate-kinetic-in min-w-0">
      <SectionHeader
        index="03"
        eyebrow="Curriculum Active"
        title="NDT Certification &amp; Study"
        subtitle="Mapped directly to your notebook: Section A (Standards), Section B (Methods VT–MFL), and Section C (Materials & Processes)."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={<BookMarked className="w-4 h-4 text-accent" />}
              onClick={() => setReferenceOpen(true)}
            >
              Quick Reference
            </Button>

            <Button
              variant="outline"
              size="sm"
              icon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={() => setConfirmResetOpen(true)}
              title="Restore exact percentages and checkmarks from notebook"
            >
              Reset Baseline
            </Button>

            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setEditingTopic(null);
                setTopicModalOpen(true);
              }}
            >
              Add Topic
            </Button>
          </div>
        }
      />

      {sessionLoggedAlert && (
        <div className="bg-status-positive/10 border border-status-positive/30 text-status-positive px-4 py-3 rounded-xl text-xs flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{sessionLoggedAlert}</span>
          </div>
          <button
            type="button"
            onClick={() => setSessionLoggedAlert(null)}
            className="text-xs font-mono underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* High-Level Overview KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          hero
          label="Curriculum Progress"
          value={`${overallProgress}%`}
          sublabel={`${completedTopics}/${totalTopics} done`}
          icon={<TrendingUp className="w-4 h-4 text-accent" />}
          progress={overallProgress}
        />

        <StatCard
          label="Core Priority (*)"
          value={`${starredProgress}%`}
          sublabel={`${starredTopics.length} starred`}
          icon={<Star className="w-4 h-4 text-status-warning fill-status-warning" />}
          iconBg="bg-status-warning/10 text-status-warning border-status-warning/25"
          progress={starredProgress}
        />

        <StatCard
          label="Study Investment"
          value={`${totalStudyHours}h`}
          sublabel={`${settings.dailyStudyGoalMinutes}m/d goal`}
          icon={<Clock className="w-4 h-4 text-accent" />}
          onClick={() => setSettingsModalOpen(true)}
        />

        <StatCard
          label="Exam Countdown"
          value={examDaysRemaining !== null ? `${examDaysRemaining}d` : 'TBD'}
          sublabel={settings.targetExamDate || 'Set date'}
          icon={<Calendar className="w-4 h-4 text-accent" />}
          onClick={() => setSettingsModalOpen(true)}
        />
      </div>

      {/* Integrated Live Focus Instrument Panel */}
      <SpotlightSurface className="p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
          {/* Left: Topic Selector */}
          <div className="w-full lg:w-1/3 min-w-0 space-y-2.5">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-accent" />
              <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-accent">
                Active Focus Instrument
              </span>
            </div>
            <label className="text-xs text-ink-muted block">Target Curriculum Topic</label>
            <select
              value={timerTopicId}
              onChange={(e) => setTimerTopicId(e.target.value)}
              className={`${inputClass} font-mono text-xs py-2.5`}
            >
              <optgroup label="[A] Qualification Standards">
                {topics
                  .filter((t) => t.section === 'A')
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.isStarred ? '★ ' : ''}
                      {t.code} - {t.shortName} ({t.completionPercentage}%)
                    </option>
                  ))}
              </optgroup>
              <optgroup label="[B] NDT Methods">
                {topics
                  .filter((t) => t.section === 'B')
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.isStarred ? '★ ' : ''}
                      {t.code} - {t.shortName} ({t.completionPercentage}%)
                      {t.isCompleted ? ' ✓' : ''}
                    </option>
                  ))}
              </optgroup>
              <optgroup label="[C] Engineering Fundamentals">
                {topics
                  .filter((t) => t.section === 'C')
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code} ({t.completionPercentage}%)
                    </option>
                  ))}
              </optgroup>
            </select>

            {activeTopic && (
              <div className="text-xs text-ink-muted flex items-center gap-2 font-mono">
                <span>
                  Progress:{' '}
                  <strong className="text-ink-primary">{activeTopic.completionPercentage}%</strong>
                </span>
                <span>•</span>
                <span>{activeTopic.studyHoursTotal || 0}h logged</span>
              </div>
            )}
          </div>

          {/* Center: Timer Display & Controls */}
          <div className="flex flex-col items-center gap-3 w-full lg:w-auto min-w-0">
            <SegmentedControl
              ariaLabel="Focus Timer Mode"
              size="sm"
              value={timerMode}
              onChange={handleSetTimerMode}
              options={[
                { id: 'pomodoro', label: '25m Pomodoro' },
                { id: 'deep', label: '50m Deep' },
                { id: 'stopwatch', label: 'Stopwatch' },
              ]}
            />

            <div className="flex items-center gap-4 my-1">
              <div className="relative w-12 h-12 hidden sm:flex items-center justify-center">
                <svg width="48" height="48" className="-rotate-90">
                  <circle
                    cx="24"
                    cy="24"
                    r="20"
                    fill="transparent"
                    stroke="var(--border-strong)"
                    strokeWidth="3"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r="20"
                    fill="transparent"
                    stroke="var(--accent-primary)"
                    strokeWidth="3"
                    strokeDasharray={2 * Math.PI * 20}
                    strokeDashoffset={2 * Math.PI * 20 * (1 - timerProgressRatio)}
                    strokeLinecap="round"
                    className="transition-[stroke-dashoffset] duration-300"
                  />
                </svg>
              </div>
              <div className="font-mono text-4xl sm:text-5xl font-extrabold text-ink-primary tracking-wider tabular-nums">
                {timerMode === 'stopwatch'
                  ? formatTimerTime(stopwatchSeconds)
                  : formatTimerTime(timerSecondsLeft)}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Button
                variant={isTimerRunning ? 'outline' : 'primary'}
                size="sm"
                onClick={() => setIsTimerRunning(!isTimerRunning)}
                icon={
                  isTimerRunning ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current" />
                  )
                }
              >
                {isTimerRunning ? 'Pause' : 'Start Focus'}
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={handleResetTimer}
                title="Reset timer"
                aria-label="Reset timer"
                icon={<RotateCcw className="w-3.5 h-3.5" />}
              >
                Reset
              </Button>
            </div>
          </div>

          {/* Right: Session Notes & Sync */}
          <div className="w-full lg:w-1/3 min-w-0 flex flex-col gap-2.5">
            <label className="text-xs text-ink-muted">Session Quick Notes / Takeaway</label>
            <textarea
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              placeholder="e.g. Reviewed CP-189 Section 6 Level III exam rules; calculated HVL for Ir-192..."
              rows={2}
              className={`${inputClass} resize-none`}
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={handleSaveTimerSession}
              disabled={
                timerMode === 'stopwatch'
                  ? stopwatchSeconds < 10
                  : timerSecondsLeft === (timerMode === 'pomodoro' ? 25 * 60 : 50 * 60)
              }
              icon={<Check className="w-3.5 h-3.5 text-accent" />}
            >
              Log Session &amp; Sync to Daily Log
            </Button>
          </div>
        </div>
      </SpotlightSurface>

      {/* Group Progress Hairline Comparison Bar */}
      <SpotlightSurface className="overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-hairline">
          <div
            role="button"
            tabIndex={0}
            onClick={() => setSelectedSection(selectedSection === 'A' ? 'all' : 'A')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedSection(selectedSection === 'A' ? 'all' : 'A');
              }
            }}
            className={`p-5 cursor-pointer transition-colors ${
              selectedSection === 'A' ? 'bg-accent-soft' : 'hover:bg-surface-subtle/40'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono font-bold text-accent">
                [A] Standards &amp; Qualification
              </span>
              <span className="text-xs font-mono font-bold text-ink-primary tabular-nums">
                {sectionAProgress}%
              </span>
            </div>
            <ProgressBar value={sectionAProgress} color="bg-accent" size="sm" />
            <div className="flex justify-between items-center text-[11px] text-ink-muted mt-2 font-mono">
              <span>SNT-TC-1A • CP-189</span>
              <span>2 topics</span>
            </div>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => setSelectedSection(selectedSection === 'B' ? 'all' : 'B')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedSection(selectedSection === 'B' ? 'all' : 'B');
              }
            }}
            className={`p-5 cursor-pointer transition-colors ${
              selectedSection === 'B' ? 'bg-accent-soft' : 'hover:bg-surface-subtle/40'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono font-bold text-status-positive">
                [B] NDT Methods (VT–MFL)
              </span>
              <span className="text-xs font-mono font-bold text-ink-primary tabular-nums">
                {sectionBProgress}%
              </span>
            </div>
            <ProgressBar value={sectionBProgress} color="bg-status-positive" size="sm" />
            <div className="flex justify-between items-center text-[11px] text-ink-muted mt-2 font-mono">
              <span>MT • PT • UT • RT + 6</span>
              <span>10 methods</span>
            </div>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => setSelectedSection(selectedSection === 'C' ? 'all' : 'C')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedSection(selectedSection === 'C' ? 'all' : 'C');
              }
            }}
            className={`p-5 cursor-pointer transition-colors ${
              selectedSection === 'C' ? 'bg-accent-soft' : 'hover:bg-surface-subtle/40'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono font-bold text-status-warning">
                [C] Engineering Fundamentals
              </span>
              <span className="text-xs font-mono font-bold text-ink-primary tabular-nums">
                {sectionCProgress}%
              </span>
            </div>
            <ProgressBar value={sectionCProgress} color="bg-status-warning" size="sm" />
            <div className="flex justify-between items-center text-[11px] text-ink-muted mt-2 font-mono">
              <span>Materials • Processes • Defects</span>
              <span>3 topics</span>
            </div>
          </div>
        </div>
      </SpotlightSurface>

      {/* Filter Pills & Search */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All (${topics.length})` },
            { id: 'starred', label: `★ Core (${starredTopics.length})` },
            { id: 'A', label: '[A] Standards' },
            { id: 'B', label: '[B] Methods' },
            { id: 'C', label: '[C] Fundamentals' },
            { id: 'completed', label: `Mastered (${completedTopics})` },
            { id: 'in-progress', label: `Active (${inProgressTopics})` },
          ].map((pill) => {
            const active = selectedSection === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setSelectedSection(pill.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                  active
                    ? 'bg-accent text-accent-contrast border-accent shadow-glow-sm'
                    : 'bg-surface-elevated text-ink-muted hover:text-ink-primary border-hairline'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search code, method, formula..."
            className="w-full pl-9 pr-3 py-2 bg-surface-elevated border border-hairline-strong rounded-xl text-xs text-ink-primary placeholder-ink-faint focus:outline-none focus:border-accent"
          />
        </div>
      </div>

      {/* Topic Cards List */}
      <div className="space-y-4">
        {filteredTopics.length === 0 ? (
          <EmptyState
            title="No topics match your filter"
            description="Try switching the section filter or clear your search query."
            icon={<BookOpen className="w-7 h-7" />}
            actionLabel="Clear Filters"
            onAction={() => {
              setSelectedSection('all');
              setSearchQuery('');
            }}
          />
        ) : (
          filteredTopics.map((topic) => {
            const isExpanded = expandedTopicId === topic.id;
            const isCompleted = topic.isCompleted || topic.completionPercentage >= 100;

            return (
              <Card
                key={topic.id}
                glow={topic.isStarred}
                className={isCompleted ? 'border-status-positive/35' : ''}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: Star, Code, Title */}
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => onToggleStarred(topic.id)}
                      className={`p-1.5 rounded-lg transition-colors shrink-0 mt-0.5 ${
                        topic.isStarred
                          ? 'text-status-warning bg-status-warning/10'
                          : 'text-ink-muted hover:text-status-warning hover:bg-surface-subtle'
                      }`}
                      title={
                        topic.isStarred ? 'Core priority topic' : 'Click to star / set priority'
                      }
                    >
                      <Star className={`w-4 h-4 ${topic.isStarred ? 'fill-status-warning' : ''}`} />
                    </button>

                    <div className="shrink-0 mt-1">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-accent-soft text-accent border border-accent-border">
                        [{topic.section}] {topic.code}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-ink-primary tracking-tight">
                          {topic.title}
                        </h3>
                        {isCompleted && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-status-positive bg-status-positive/10 border border-status-positive/30 px-2 py-0.5 rounded-full font-mono">
                            <Check className="w-3 h-3" /> Mastered
                          </span>
                        )}
                        {topic.isStarred && (
                          <span className="text-[10px] font-semibold text-status-warning bg-status-warning/10 border border-status-warning/25 px-1.5 py-0.5 rounded font-mono">
                            CORE
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-ink-muted mt-1 line-clamp-2">
                        {topic.description}
                      </p>
                    </div>
                  </div>

                  {/* Right: Progress Slider & Actions */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 lg:w-96 shrink-0">
                    <div className="flex-1">
                      <div className="flex justify-between items-center text-xs font-mono mb-1.5">
                        <span className="text-ink-muted">Completion</span>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-ink-primary text-sm tabular-nums">
                            {topic.completionPercentage}%
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateProgress(
                                topic.id,
                                topic.isCompleted ? 0 : 100,
                                !topic.isCompleted
                              )
                            }
                            className={`p-1 rounded-md transition-all ${
                              isCompleted
                                ? 'bg-status-positive text-[#09090B] font-bold'
                                : 'bg-surface-subtle border border-hairline text-ink-muted hover:text-status-positive'
                            }`}
                            title={isCompleted ? 'Mark incomplete' : 'Mark 100% complete'}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={topic.completionPercentage}
                        onChange={(e) => onUpdateProgress(topic.id, Number(e.target.value))}
                        className="w-full accent-accent bg-surface-subtle h-1.5 rounded-lg cursor-pointer"
                      />

                      <div className="flex items-center justify-between text-[10px] text-ink-muted font-mono mt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateProgress(
                              topic.id,
                              Math.min(100, topic.completionPercentage + 10)
                            )
                          }
                          className="hover:text-accent"
                        >
                          +10%
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateProgress(
                              topic.id,
                              Math.min(100, topic.completionPercentage + 25)
                            )
                          }
                          className="hover:text-accent"
                        >
                          +25%
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateProgress(topic.id, 90)}
                          className="hover:text-accent"
                        >
                          90%
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateProgress(topic.id, 100, true)}
                          className="hover:text-status-positive"
                        >
                          100% ✓
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setTimerTopicId(topic.id);
                          window.scrollTo({ top: 180, behavior: 'smooth' });
                        }}
                        icon={<Play className="w-3 h-3 fill-current text-accent" />}
                      >
                        Study
                      </Button>

                      <button
                        type="button"
                        onClick={() => setExpandedTopicId(isExpanded ? null : topic.id)}
                        aria-label={isExpanded ? 'Collapse syllabus' : 'Expand syllabus'}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-surface-subtle border border-hairline text-ink-muted hover:text-ink-primary transition-colors"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded Syllabus & Formulas */}
                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-hairline space-y-4">
                    {topic.subtopics && topic.subtopics.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-xs font-semibold text-ink-primary uppercase tracking-wider flex items-center gap-1.5 font-mono">
                            <Layers className="w-3.5 h-3.5 text-accent" />
                            Syllabus Milestones (
                            {topic.subtopics.filter((s) => s.completed).length}/
                            {topic.subtopics.length})
                          </h4>
                          <span className="text-[11px] text-ink-muted font-mono">
                            Checking items updates progress
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {topic.subtopics.map((sub) => (
                            <label
                              key={sub.id}
                              className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                                sub.completed
                                  ? 'bg-status-positive/10 border-status-positive/30 text-ink-primary'
                                  : 'bg-surface-subtle/50 border-hairline text-ink-muted hover:text-ink-primary'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={sub.completed}
                                onChange={() => onToggleSubtopic(topic.id, sub.id)}
                                className="mt-0.5 rounded accent-accent cursor-pointer"
                              />
                              <span
                                className={sub.completed ? 'line-through text-ink-muted' : ''}
                              >
                                {sub.title}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}

                    {topic.keyFormulasAndConcepts && topic.keyFormulasAndConcepts.length > 0 && (
                      <div className="bg-surface-subtle/60 rounded-xl p-3.5 border border-hairline">
                        <h4 className="text-xs font-bold text-status-warning uppercase tracking-wider flex items-center gap-1.5 mb-2 font-mono">
                          <Zap className="w-3.5 h-3.5" />
                          Key Formulas &amp; Examination Rules
                        </h4>
                        <ul className="space-y-1.5 text-xs text-ink-body">
                          {topic.keyFormulasAndConcepts.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="text-status-warning font-mono select-none">•</span>
                              <span className="font-mono">{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs text-ink-muted pt-2 border-t border-hairline font-mono">
                      <div className="flex items-center gap-4 flex-wrap">
                        <span>
                          Total Study:{' '}
                          <strong className="text-ink-primary">
                            {topic.studyHoursTotal || 0}h
                          </strong>
                        </span>
                        <span>
                          Revisions:{' '}
                          <strong className="text-ink-primary">{topic.revisionCount || 0}</strong>
                        </span>
                        {topic.lastStudiedDate && (
                          <span>
                            Last revised:{' '}
                            <strong className="text-ink-primary">{topic.lastStudiedDate}</strong>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setEditingTopic(topic);
                            setTopicModalOpen(true);
                          }}
                          icon={<Edit2 className="w-3 h-3" />}
                        >
                          Edit Topic
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => onDeleteTopic(topic.id)}
                          icon={<Trash2 className="w-3 h-3" />}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>

      {/* Quick Reference Modal */}
      <Modal
        isOpen={referenceOpen}
        onClose={() => setReferenceOpen(false)}
        title="NDT Certification & Method Reference Sheet"
        maxWidth="xl"
      >
        <div className="space-y-6 text-xs text-ink-body">
          <div>
            <h3 className="text-sm font-bold text-ink-primary mb-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-accent" />
              SNT-TC-1A vs ASNT CP-189 Comparison Matrix
            </h3>
            <div className="overflow-x-auto rounded-xl border border-hairline">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-subtle text-ink-muted border-b border-hairline font-mono text-[11px]">
                    <th className="p-2.5">Feature</th>
                    <th className="p-2.5 text-accent">SNT-TC-1A</th>
                    <th className="p-2.5 text-status-warning">ASNT CP-189</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline font-mono">
                  <tr>
                    <td className="p-2.5 font-bold text-ink-primary">Document Type</td>
                    <td className="p-2.5 text-accent">Recommended Practice (Employer modifies)</td>
                    <td className="p-2.5 text-status-warning">Mandatory Minimum Standard</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold text-ink-primary">Certification</td>
                    <td className="p-2.5">Employer certifies Levels I, II, III</td>
                    <td className="p-2.5">Level III MUST hold ASNT Certificate</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold text-ink-primary">Level III Practical</td>
                    <td className="p-2.5">Optional per Written Practice</td>
                    <td className="p-2.5">Mandatory practical on employer parts</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold text-ink-primary">Near Vision</td>
                    <td className="p-2.5">Jaeger J-1 or J-2 ≥ 12 in (30 cm)</td>
                    <td className="p-2.5">Snellen 20/25 or J-1 ≥ 16 in (40 cm)</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold text-ink-primary">Passing Score</td>
                    <td className="p-2.5">70% individual; 80% composite</td>
                    <td className="p-2.5">70% individual; 80% composite</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-ink-primary mb-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-status-positive" />
              Primary NDT Methods Capabilities
            </h3>
            <div className="overflow-x-auto rounded-xl border border-hairline">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-subtle text-ink-muted border-b border-hairline font-mono text-[11px]">
                    <th className="p-2.5">Method</th>
                    <th className="p-2.5">Flaws</th>
                    <th className="p-2.5">Materials</th>
                    <th className="p-2.5">Limitation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline font-mono">
                  <tr>
                    <td className="p-2.5 font-bold text-accent">VT (Visual)</td>
                    <td className="p-2.5">Surface defects, weld profile</td>
                    <td className="p-2.5">All solids</td>
                    <td className="p-2.5 text-ink-muted">Surface only; line of sight</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold text-accent">PT (Penetrant)</td>
                    <td className="p-2.5">Surface cracks, porosity</td>
                    <td className="p-2.5">Non-porous metals/ceramics</td>
                    <td className="p-2.5 text-ink-muted">Must be open to surface</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold text-accent">MT (Magnetic)</td>
                    <td className="p-2.5">Surface &amp; near-surface</td>
                    <td className="p-2.5 text-status-positive font-bold">Ferromagnetic only</td>
                    <td className="p-2.5 text-ink-muted">No austenitic SS / Al</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold text-accent">RT (Radiographic)</td>
                    <td className="p-2.5">Internal volumetric voids</td>
                    <td className="p-2.5">Most metals &amp; composites</td>
                    <td className="p-2.5 text-ink-muted">Radiation, 2-side access</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold text-accent">UT (Ultrasonic)</td>
                    <td className="p-2.5">Internal planar/volumetric</td>
                    <td className="p-2.5">Sound-transmitting solids</td>
                    <td className="p-2.5 text-ink-muted">Couplant &amp; grain attenuation</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-ink-primary mb-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-status-warning" />
              Essential Examination Formulas
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                {
                  title: 'Inverse Square Law (RT)',
                  formula: 'I₁ / I₂ = (D₂ / D₁)²',
                  desc: 'Intensity is inversely proportional to square of distance.',
                },
                {
                  title: 'Geometric Unsharpness (RT)',
                  formula: 'Ug = (F × t) / d_so',
                  desc: 'F = focal spot, t = thickness, d_so = source distance.',
                },
                {
                  title: "Snell's Law of Refraction (UT)",
                  formula: 'sin(θ₁) / V₁ = sin(θ₂) / V₂',
                  desc: 'Governs wave angle conversion at wedge boundary.',
                },
                {
                  title: 'Acoustic Impedance & Reflection (UT)',
                  formula: 'Z = ρ × V ; R = ((Z₂ - Z₁) / (Z₂ + Z₁))²',
                  desc: 'Steel/Air boundary has R ≈ 99.9% total reflection.',
                },
                {
                  title: 'Near Field Length (UT)',
                  formula: 'N = (D² × f) / (4 × V) = D² / (4λ)',
                  desc: 'Zone of acoustic interference in front of transducer.',
                },
                {
                  title: 'Yoke Lifting Power (MT)',
                  formula: 'AC: 10 lbs (4.5 kg) | DC: 40 lbs (18.1 kg)',
                  desc: 'At maximum pole spacing before daily inspection.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="bg-surface-subtle p-3 rounded-xl border border-hairline"
                >
                  <span className="text-status-warning font-bold font-mono block mb-1">
                    {item.title}
                  </span>
                  <p className="font-mono text-ink-primary text-[11px] mb-1">{item.formula}</p>
                  <p className="text-[11px] text-ink-muted">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          onResetBaseline();
          setConfirmResetOpen(false);
        }}
        title="Reset to Study Notebook Baseline?"
        message="This will reset all topics to the exact completion percentages recorded in your handwritten notebook (SNT-TC-1A at 90%, CP 189 at 45%, MT 100%, and core starred methods)."
        confirmLabel="Reset Baseline"
        danger
      />

      {topicModalOpen && (
        <TopicFormModal
          isOpen={topicModalOpen}
          onClose={() => {
            setTopicModalOpen(false);
            setEditingTopic(null);
          }}
          onSave={(saved) => {
            onSaveTopic(saved);
            setTopicModalOpen(false);
            setEditingTopic(null);
          }}
          initialTopic={editingTopic}
        />
      )}

      {settingsModalOpen && (
        <SettingsModal
          isOpen={settingsModalOpen}
          onClose={() => setSettingsModalOpen(false)}
          settings={settings}
          onSave={(newSettings) => {
            onSaveSettings(newSettings);
            setSettingsModalOpen(false);
          }}
        />
      )}
    </div>
  );
};

interface TopicFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (topic: StudyTopicItem) => void;
  initialTopic: StudyTopicItem | null;
}

const TopicFormModal: React.FC<TopicFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialTopic,
}) => {
  const [section, setSection] = useState<StudySectionId>(initialTopic?.section || 'B');
  const [code, setCode] = useState(initialTopic?.code || '');
  const [title, setTitle] = useState(initialTopic?.title || '');
  const [shortName, setShortName] = useState(initialTopic?.shortName || '');
  const [description, setDescription] = useState(initialTopic?.description || '');
  const [isStarred, setIsStarred] = useState(initialTopic?.isStarred ?? false);
  const [completionPercentage, setCompletionPercentage] = useState(
    initialTopic?.completionPercentage || 0
  );
  const [subtopicsText, setSubtopicsText] = useState(
    initialTopic?.subtopics?.map((s) => s.title).join('\n') || ''
  );
  const [formulasText, setFormulasText] = useState(
    initialTopic?.keyFormulasAndConcepts?.join('\n') || ''
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !code.trim()) return;

    const subtopics = subtopicsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, idx) => ({
        id: `sub-${Date.now()}-${idx}`,
        title: line,
        completed: false,
      }));

    const formulas = formulasText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const sectionName =
      section === 'A'
        ? 'Standards & Qualification'
        : section === 'B'
        ? 'NDT Methods'
        : 'Engineering Fundamentals';

    const now = new Date().toISOString();

    const getConfidence = (pct: number): 'Low' | 'Medium' | 'High' | 'Mastered' => {
      if (pct >= 100) return 'Mastered';
      if (pct >= 75) return 'High';
      if (pct >= 40) return 'Medium';
      return 'Low';
    };

    const topicItem: StudyTopicItem = {
      id: initialTopic?.id || `topic-${Date.now()}`,
      section,
      sectionName,
      code,
      title,
      shortName: shortName || code,
      description,
      isStarred,
      completionPercentage,
      isCompleted: completionPercentage >= 100,
      confidenceLevel: getConfidence(completionPercentage),
      studyHoursTotal: initialTopic?.studyHoursTotal || 0,
      subtopics: subtopics.length > 0 ? subtopics : initialTopic?.subtopics || [],
      keyFormulasAndConcepts:
        formulas.length > 0 ? formulas : initialTopic?.keyFormulasAndConcepts || [],
      notes: initialTopic?.notes || '',
      revisionCount: initialTopic?.revisionCount || 0,
      createdAt: initialTopic?.createdAt || now,
      updatedAt: now,
    };

    onSave(topicItem);
  };

  const inputClass =
    'w-full px-3 py-2 bg-surface-subtle border border-hairline-strong rounded-xl text-xs text-ink-primary placeholder-ink-faint focus:outline-none focus:border-accent';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialTopic ? `Edit Topic: ${initialTopic.code}` : 'Add Study Topic'}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-ink-muted mb-1 font-semibold">Section</label>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value as StudySectionId)}
              className={`${inputClass} font-mono`}
            >
              <option value="A">[A] Standards</option>
              <option value="B">[B] NDT Methods</option>
              <option value="C">[C] Fundamentals</option>
            </select>
          </div>

          <div>
            <label className="block text-ink-muted mb-1 font-semibold">Code / Abbr</label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. UT, RT, SNT-TC-1A"
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label className="block text-ink-muted mb-1 font-semibold">Short Name</label>
            <input
              type="text"
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              placeholder="e.g. Ultrasonic Testing"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-ink-muted mb-1 font-semibold">Full Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Ultrasonic Testing (UT)"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-ink-muted mb-1 font-semibold">Description / Scope</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="Summary of topics covered..."
            className={`${inputClass} resize-none`}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
          <div>
            <label className="block text-ink-muted mb-1 font-semibold">
              Current Completion:{' '}
              <strong className="text-accent font-mono">{completionPercentage}%</strong>
            </label>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={completionPercentage}
              onChange={(e) => setCompletionPercentage(Number(e.target.value))}
              className="w-full accent-accent cursor-pointer"
            />
          </div>

          <div className="pt-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isStarred}
                onChange={(e) => setIsStarred(e.target.checked)}
                className="rounded accent-status-warning"
              />
              <span className="font-semibold text-status-warning">
                ★ Star as Core Priority Topic
              </span>
            </label>
          </div>
        </div>

        <div>
          <label className="block text-ink-muted mb-1 font-semibold">
            Subtopics / Milestones (one per line)
          </label>
          <textarea
            value={subtopicsText}
            onChange={(e) => setSubtopicsText(e.target.value)}
            rows={3}
            placeholder="Wave modes&#10;Snell's Law&#10;Near Field Length"
            className={`${inputClass} font-mono text-[11px]`}
          />
        </div>

        <div>
          <label className="block text-ink-muted mb-1 font-semibold">
            Key Formulas &amp; Rules (one per line)
          </label>
          <textarea
            value={formulasText}
            onChange={(e) => setFormulasText(e.target.value)}
            rows={2}
            placeholder="Inverse Square Law: I1/I2 = (D2/D1)^2"
            className={`${inputClass} font-mono text-[11px]`}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-hairline">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm">
            Save Topic
          </Button>
        </div>
      </form>
    </Modal>
  );
};

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: StudySettings;
  onSave: (settings: StudySettings) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSave,
}) => {
  const [examName, setExamName] = useState(settings.examName || '');
  const [targetExamDate, setTargetExamDate] = useState(settings.targetExamDate || '');
  const [dailyGoal, setDailyGoal] = useState(settings.dailyStudyGoalMinutes || 60);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...settings,
      examName,
      targetExamDate,
      dailyStudyGoalMinutes: dailyGoal,
    });
  };

  const inputClass =
    'w-full px-3 py-2 bg-surface-subtle border border-hairline-strong rounded-xl text-xs text-ink-primary focus:outline-none focus:border-accent';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Configure Study & Exam Targets" maxWidth="md">
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div>
          <label className="block text-ink-muted mb-1 font-semibold">Examination Name</label>
          <input
            type="text"
            required
            value={examName}
            onChange={(e) => setExamName(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-ink-muted mb-1 font-semibold">
            Target Examination Date
          </label>
          <input
            type="date"
            value={targetExamDate}
            onChange={(e) => setTargetExamDate(e.target.value)}
            className={`${inputClass} font-mono`}
          />
        </div>

        <div>
          <label className="block text-ink-muted mb-1 font-semibold">
            Daily Study Goal (Minutes)
          </label>
          <input
            type="number"
            min="10"
            max="480"
            step="10"
            value={dailyGoal}
            onChange={(e) => setDailyGoal(Number(e.target.value))}
            className={`${inputClass} font-mono`}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-hairline">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm">
            Save Settings
          </Button>
        </div>
      </form>
    </Modal>
  );
};
