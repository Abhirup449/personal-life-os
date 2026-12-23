import React from 'react';
import { Modal } from '../common/Modal';
import {
  CalendarCheck,
  Dumbbell,
  BookOpen,
  Library,
  Target,
  Flame,
  Smartphone,
  GraduationCap,
  ArrowUpRight,
} from 'lucide-react';
import { usePointerSpotlight } from '../../lib/motion/transitions';

interface QuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectAction: (
    action: 'log' | 'study' | 'workout' | 'knowledge' | 'book' | 'goal' | 'habit' | 'screentime'
  ) => void;
}

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  isOpen,
  onClose,
  onSelectAction,
}) => {
  const spotlight = usePointerSpotlight<HTMLButtonElement>();

  const actions = [
    {
      id: 'study' as const,
      index: '01',
      title: 'NDT Study Tracker',
      description: 'Focus timer, study hours, and ASNT SNT-TC-1A / CP-189 mastery',
      icon: <GraduationCap className="w-4 h-4 text-accent" />,
    },
    {
      id: 'screentime' as const,
      index: '02',
      title: 'Screen Time Telemetry',
      description: 'Inspect auto-synced device usage, focus minutes, and deductions',
      icon: <Smartphone className="w-4 h-4 text-accent" />,
    },
    {
      id: 'log' as const,
      index: '03',
      title: 'Daily Log Entry',
      description: 'Record reflection, circadian sleep, energy, steps, and key learning',
      icon: <CalendarCheck className="w-4 h-4 text-accent" />,
    },
    {
      id: 'workout' as const,
      index: '04',
      title: 'Log Workout Session',
      description: 'Record exercises, sets, weights, reps, or conditioning distance',
      icon: <Dumbbell className="w-4 h-4 text-accent" />,
    },
    {
      id: 'knowledge' as const,
      index: '05',
      title: 'Capture Knowledge',
      description: 'Document an insight, mental model, takeaway, or lesson',
      icon: <BookOpen className="w-4 h-4 text-accent" />,
    },
    {
      id: 'book' as const,
      index: '06',
      title: 'Add Book to Library',
      description: 'Track a new volume, page count, and daily reading progress',
      icon: <Library className="w-4 h-4 text-accent" />,
    },
    {
      id: 'goal' as const,
      index: '07',
      title: 'Create Goal & Milestones',
      description: 'Define an objective with target horizon and measurable checkpoints',
      icon: <Target className="w-4 h-4 text-status-positive" />,
    },
    {
      id: 'habit' as const,
      index: '08',
      title: 'Create New Habit',
      description: 'Establish a recurring daily or weekly protocol with streaks',
      icon: <Flame className="w-4 h-4 text-status-warning" />,
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Quick Entry Dispatch"
      subtitle="Jump directly to any telemetry input or active studio"
      maxWidth="lg"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            onPointerMove={spotlight.onPointerMove}
            onClick={() => {
              onSelectAction(action.id);
              onClose();
            }}
            className="tactile-card flex items-start gap-3.5 p-4 text-left hover:border-accent/45 hover:-translate-y-0.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <div className="p-2.5 rounded-xl bg-surface-subtle border border-hairline shrink-0 group-hover:border-accent/40 transition-colors">
              {action.icon}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] text-ink-faint">{action.index}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-ink-faint group-hover:text-accent transition-colors" />
              </div>
              <div className="text-sm font-semibold text-ink-primary group-hover:text-accent transition-colors mt-0.5">
                {action.title}
              </div>
              <p className="text-xs text-ink-muted mt-1 leading-relaxed">{action.description}</p>
            </div>
          </button>
        ))}
      </div>
    </Modal>
  );
};
