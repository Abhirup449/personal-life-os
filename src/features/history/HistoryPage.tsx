import React, { useState, useMemo } from 'react';
import {
  History as HistoryIcon,
  Search,
  Calendar,
  Dumbbell,
  BookOpen,
  Library,
  Target,
  ArrowRight,
} from 'lucide-react';
import { AppData } from '../../types';
import { NavTab } from '../../components/layout/Sidebar';
import { EmptyState } from '../../components/common/EmptyState';
import { SectionHeader } from '../../components/common/SectionHeader';
import { SpotlightSurface } from '../../components/common/SpotlightSurface';
import { formatDisplayDate } from '../../lib/dates/dateUtils';

interface HistoryPageProps {
  data: AppData;
  onNavigate: (tab: NavTab, targetId?: string) => void;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({ data, onNavigate }) => {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<
    'all' | 'log' | 'workout' | 'knowledge' | 'book' | 'goal'
  >('all');
  const [dateFilter, setDateFilter] = useState<string>('');

  const timelineItems = useMemo(() => {
    const list: {
      id: string;
      date: string;
      type: 'log' | 'workout' | 'knowledge' | 'book' | 'goal';
      title: string;
      description: string;
      meta?: string;
      tab: NavTab;
      icon: React.ReactNode;
      isSample?: boolean;
    }[] = [];

    data.dailyLogs.forEach((l) => {
      list.push({
        id: l.id,
        date: l.date,
        type: 'log',
        title: `Daily Journal • Rating ${l.dayRating || 8}/10`,
        description:
          l.notesAndReflection ||
          l.mainLearningCompleted ||
          'Daily reflection and metrics recorded',
        meta: `Sleep ${l.sleepDurationMinutes ? Math.round(l.sleepDurationMinutes / 60) + 'h' : '—'} • Study ${l.studyDurationMinutes || 0}m • Workout ${l.workoutDurationMinutes || 0}m${l.totalScreenTimeMinutes ? ` • Screen ${Math.floor(l.totalScreenTimeMinutes / 60)}h ${l.totalScreenTimeMinutes % 60}m` : ''}`,
        tab: 'daily-log',
        icon: <Calendar className="w-4 h-4 text-accent" />,
        isSample: l.isSample,
      });
    });

    data.workouts.forEach((w) => {
      list.push({
        id: w.id,
        date: w.date,
        type: 'workout',
        title: `${w.name} (${w.type})`,
        description: w.notes || `${w.exercises.length} exercises completed`,
        meta: `${w.durationMinutes} min${w.totalVolume ? ` • Volume ${w.totalVolume}kg` : ''}${w.distance ? ` • ${w.distance}km` : ''}`,
        tab: 'fitness',
        icon: <Dumbbell className="w-4 h-4 text-status-positive" />,
        isSample: w.isSample,
      });
    });

    data.knowledgeEntries.forEach((k) => {
      list.push({
        id: k.id,
        date: k.updatedAt.slice(0, 10),
        type: 'knowledge',
        title: k.title,
        description: k.summary || k.content.slice(0, 120),
        meta: `${k.category} • Importance ${k.importance}/5`,
        tab: 'knowledge',
        icon: <BookOpen className="w-4 h-4 text-accent" />,
        isSample: k.isSample,
      });
    });

    data.books.forEach((b) => {
      list.push({
        id: b.id,
        date: b.completionDate || b.startDate || b.updatedAt.slice(0, 10),
        type: 'book',
        title: `${b.title} by ${b.author}`,
        description:
          b.personalNotes ||
          `${b.status}: currently at page ${b.currentPage} of ${b.totalPages || '?'}`,
        meta: `${b.genre} • ${b.status}`,
        tab: 'reading',
        icon: <Library className="w-4 h-4 text-ink-body" />,
        isSample: b.isSample,
      });
    });

    data.goals.forEach((g) => {
      list.push({
        id: g.id,
        date: g.creationDate,
        type: 'goal',
        title: `Goal: ${g.title}`,
        description: g.description,
        meta: `Target ${g.targetDate} • ${g.progressPercentage}% done • ${g.priority}`,
        tab: 'goals-habits',
        icon: <Target className="w-4 h-4 text-status-warning" />,
        isSample: g.isSample,
      });
    });

    return list
      .filter((item) => {
        if (typeFilter !== 'all' && item.type !== typeFilter) return false;
        if (dateFilter && item.date !== dateFilter) return false;
        if (query.trim()) {
          const q = query.toLowerCase();
          const matchTitle = item.title.toLowerCase().includes(q);
          const matchDesc = item.description.toLowerCase().includes(q);
          const matchMeta = item.meta ? item.meta.toLowerCase().includes(q) : false;
          if (!matchTitle && !matchDesc && !matchMeta) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data, typeFilter, dateFilter, query]);

  return (
    <div className="space-y-8 animate-kinetic-in">
      <SectionHeader
        index="09"
        eyebrow="Chronological Archive"
        title="Unified Activity History"
        subtitle="Cross-module journal of every daily log, workout, reading milestone, and knowledge capture."
        badge={
          <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-surface-subtle border border-hairline text-ink-muted tabular-nums">
            {timelineItems.length} records
          </span>
        }
      />

      {/* Filter and Search Bar */}
      <SpotlightSurface className="p-3.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1 min-w-[200px] px-2">
          <Search className="w-4 h-4 text-ink-muted shrink-0" />
          <input
            type="text"
            placeholder="Search all historical records..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-xs text-ink-primary placeholder-ink-faint focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary focus:outline-none focus:border-accent"
          >
            <option value="all">All Modules</option>
            <option value="log">Daily Logs</option>
            <option value="workout">Workouts</option>
            <option value="knowledge">Knowledge Notes</option>
            <option value="book">Books</option>
            <option value="goal">Goals</option>
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary font-mono focus:outline-none focus:border-accent"
          />

          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="text-xs text-ink-muted hover:text-ink-primary px-2"
            >
              Clear date
            </button>
          )}
        </div>
      </SpotlightSurface>

      {/* Hairline Spine Timeline */}
      {timelineItems.length === 0 ? (
        <EmptyState
          icon={<HistoryIcon className="w-7 h-7" />}
          title="No history records found"
          description="Try broadening your search query or removing the date filter."
        />
      ) : (
        <SpotlightSurface className="overflow-hidden">
          <div className="divide-y divide-hairline">
            {timelineItems.map((item) => (
              <div
                key={`${item.type}-${item.id}`}
                role="button"
                tabIndex={0}
                onClick={() => onNavigate(item.tab, item.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onNavigate(item.tab, item.id);
                  }
                }}
                aria-label={`${item.title}, ${formatDisplayDate(item.date)}`}
                className="p-4 sm:p-5 hover:bg-surface-subtle/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="p-2.5 rounded-xl bg-surface-subtle border border-hairline shrink-0 mt-0.5">
                    {item.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-ink-primary group-hover:text-accent transition-colors">
                        {item.title}
                      </span>
                      {item.isSample && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-subtle text-ink-muted border border-hairline">
                          Sample
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-muted mt-1 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                    {item.meta && (
                      <div className="text-[11px] text-ink-faint font-mono mt-1.5">
                        {item.meta}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 sm:self-center pt-2 sm:pt-0 border-t sm:border-t-0 border-hairline">
                  <span className="text-xs font-mono text-ink-muted tabular-nums">
                    {formatDisplayDate(item.date)}
                  </span>
                  <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            ))}
          </div>
        </SpotlightSurface>
      )}
    </div>
  );
};
