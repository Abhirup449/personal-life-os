import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Calendar,
  Dumbbell,
  BookOpen,
  Library,
  Target,
  ArrowRight,
  X,
  GraduationCap,
} from 'lucide-react';
import { AppData } from '../../types';
import { NavTab } from './Sidebar';
import { Badge } from '../common/Badge';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  data: AppData;
  onNavigate: (tab: NavTab, targetId?: string) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  data,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const results: {
      id: string;
      title: string;
      subtitle: string;
      category: string;
      tab: NavTab;
      icon: React.ReactNode;
    }[] = [];

    if (data.studyTopics) {
      for (const st of data.studyTopics) {
        if (
          st.title.toLowerCase().includes(q) ||
          st.code.toLowerCase().includes(q) ||
          st.shortName.toLowerCase().includes(q) ||
          st.description.toLowerCase().includes(q) ||
          st.keyFormulasAndConcepts.some((f) => f.toLowerCase().includes(q))
        ) {
          results.push({
            id: st.id,
            title: `[${st.section}] ${st.code} - ${st.shortName}`,
            subtitle: `${st.completionPercentage}% complete • ${st.title}`,
            category: 'Study',
            tab: 'study',
            icon: <GraduationCap className="w-4 h-4 text-accent" />,
          });
        }
      }
    }

    for (const k of data.knowledgeEntries) {
      if (
        k.title.toLowerCase().includes(q) ||
        k.summary.toLowerCase().includes(q) ||
        k.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        results.push({
          id: k.id,
          title: k.title,
          subtitle: k.summary || k.category,
          category: 'Knowledge',
          tab: 'knowledge',
          icon: <BookOpen className="w-4 h-4 text-accent" />,
        });
      }
    }

    for (const b of data.books) {
      if (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.genre.toLowerCase().includes(q)
      ) {
        results.push({
          id: b.id,
          title: b.title,
          subtitle: `by ${b.author} • ${b.status} (${b.currentPage}/${b.totalPages || '?'}p)`,
          category: 'Reading',
          tab: 'reading',
          icon: <Library className="w-4 h-4 text-accent" />,
        });
      }
    }

    for (const g of data.goals) {
      if (g.title.toLowerCase().includes(q) || g.description.toLowerCase().includes(q)) {
        results.push({
          id: g.id,
          title: g.title,
          subtitle: `${g.category} • ${g.progressPercentage}% complete`,
          category: 'Goal',
          tab: 'goals-habits',
          icon: <Target className="w-4 h-4 text-status-positive" />,
        });
      }
    }

    for (const w of data.workouts) {
      if (
        w.name.toLowerCase().includes(q) ||
        w.exercises.some((e) => e.name.toLowerCase().includes(q))
      ) {
        results.push({
          id: w.id,
          title: w.name,
          subtitle: `${w.date} • ${w.type} • ${w.durationMinutes} min`,
          category: 'Workout',
          tab: 'fitness',
          icon: <Dumbbell className="w-4 h-4 text-accent" />,
        });
      }
    }

    for (const l of data.dailyLogs) {
      if (
        (l.notesAndReflection && l.notesAndReflection.toLowerCase().includes(q)) ||
        (l.mainLearningCompleted && l.mainLearningCompleted.toLowerCase().includes(q)) ||
        l.date.includes(q)
      ) {
        results.push({
          id: l.id,
          title: `Daily Log: ${l.date}`,
          subtitle: l.notesAndReflection || l.mainLearningCompleted || 'Daily journal entry',
          category: 'Daily Log',
          tab: 'daily-log',
          icon: <Calendar className="w-4 h-4 text-accent" />,
        });
      }
    }

    return results.slice(0, 12);
  }, [query, data]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-md animate-spring-fade"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Global Command Search"
        className="relative w-full max-w-2xl tactile-card bg-surface-elevated border border-hairline-strong rounded-2xl shadow-2xl overflow-hidden z-10 animate-spring-modal"
      >
        <div className="flex items-center px-4 py-3.5 border-b border-hairline bg-surface-subtle/40">
          <Search className="w-4 h-4 text-accent shrink-0 mr-3" />
          <input
            type="text"
            placeholder="Search knowledge, NDT topics, books, workouts, goals, logs..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            className="w-full bg-transparent text-sm text-ink-primary placeholder-ink-faint focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search query"
              className="p-1 rounded-lg text-ink-muted hover:text-ink-primary mr-1.5"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="text-[10px] bg-surface-subtle px-1.5 py-0.5 rounded border border-hairline text-ink-muted font-mono">
            ESC
          </kbd>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {query.trim() === '' ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-xs text-ink-muted">
                Type keywords to jump directly to any private life record.
              </p>
              <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
                {(['SNT-TC-1A', 'Squat', 'Reading', 'Sleep'] as const).map((hint) => (
                  <button
                    key={hint}
                    type="button"
                    onClick={() => setQuery(hint)}
                    className="px-2.5 py-1 rounded-lg bg-surface-subtle border border-hairline hover:border-accent/40 text-[11px] font-mono text-ink-muted hover:text-ink-primary transition-colors"
                  >
                    {hint}
                  </button>
                ))}
              </div>
            </div>
          ) : searchResults.length === 0 ? (
            <div className="py-10 text-center text-xs text-ink-muted">
              No matching records found for "{query}".
            </div>
          ) : (
            <div className="divide-y divide-hairline">
              {searchResults.map((item) => (
                <button
                  key={`${item.tab}-${item.id}`}
                  type="button"
                  onClick={() => {
                    onNavigate(item.tab, item.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between p-3 hover:bg-surface-subtle/60 transition-colors text-left group first:rounded-t-xl last:rounded-b-xl"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-lg bg-surface-subtle border border-hairline shrink-0">
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-ink-primary group-hover:text-accent transition-colors truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-ink-muted truncate">{item.subtitle}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    <Badge variant="muted" size="sm">
                      {item.category}
                    </Badge>
                    <ArrowRight className="w-3.5 h-3.5 text-ink-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
