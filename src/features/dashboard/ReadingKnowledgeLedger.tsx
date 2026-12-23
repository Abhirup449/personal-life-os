import React from 'react';
import { Book, KnowledgeEntry } from '../../types';
import { BookOpen, Brain, Star, ArrowUpRight, BookmarkCheck } from 'lucide-react';
import { SpotlightSurface } from '../../components/common/SpotlightSurface';

interface ReadingKnowledgeLedgerProps {
  currentBook?: Book;
  recentKnowledge: KnowledgeEntry[];
  onNavigateReading: (bookId?: string) => void;
  onNavigateKnowledge: (entryId?: string) => void;
}

export const ReadingKnowledgeLedger: React.FC<ReadingKnowledgeLedgerProps> = ({
  currentBook,
  recentKnowledge,
  onNavigateReading,
  onNavigateKnowledge,
}) => {
  const bookProgress =
    currentBook && currentBook.totalPages
      ? Math.min(100, Math.round((currentBook.currentPage / currentBook.totalPages) * 100))
      : 0;

  return (
    <SpotlightSurface
      asRegionLabel="Reading Progress and Knowledge Retention Ledger"
      className="h-full flex flex-col"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-hairline h-full">
        {/* Left: Reading Needle */}
        <div className="p-5 min-w-0 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3.5 border-b border-hairline">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
                Active Volume
              </span>
              <h3 className="text-sm font-semibold text-ink-primary tracking-tight mt-0.5 flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5 text-accent" />
                <span>Reading Needle</span>
              </h3>
            </div>

            <button
              type="button"
              onClick={() => onNavigateReading(currentBook?.id)}
              aria-label="Open reading library"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center text-ink-muted hover:text-accent hover:bg-surface-subtle rounded-xl border border-transparent hover:border-hairline transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          {currentBook ? (
            <div className="py-4 flex-1 flex items-center">
              <div
                role="button"
                tabIndex={0}
                onClick={() => onNavigateReading(currentBook.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onNavigateReading(currentBook.id);
                  }
                }}
                className="w-full flex items-start gap-4 p-2.5 -mx-2 rounded-xl hover:bg-surface-subtle/60 transition-colors cursor-pointer group/book focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {currentBook.coverImageUrl ? (
                  <img
                    src={currentBook.coverImageUrl}
                    alt={currentBook.title}
                    className="w-16 h-24 object-cover rounded-lg border border-hairline-strong shadow-md shrink-0 group-hover/book:scale-[1.03] transition-transform duration-300 ease-expo"
                  />
                ) : (
                  <div className="w-16 h-24 rounded-lg bg-surface-subtle border border-hairline-strong flex items-center justify-center text-ink-muted shrink-0">
                    <BookOpen className="w-6 h-6 text-accent/60" />
                  </div>
                )}

                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <h4 className="text-sm font-bold text-ink-primary group-hover/book:text-accent transition-colors line-clamp-2 leading-snug">
                      {currentBook.title}
                    </h4>
                    <p className="text-xs text-ink-muted truncate mt-0.5">
                      by {currentBook.author || 'Author Unknown'}
                    </p>
                  </div>

                  <div className="pt-1">
                    <div className="flex items-center justify-between text-[11px] text-ink-muted mb-1.5">
                      <span className="font-mono text-ink-primary tabular-nums">
                        p.{currentBook.currentPage} / {currentBook.totalPages || '?'}
                      </span>
                      <span className="font-mono font-semibold text-accent tabular-nums">
                        {bookProgress}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-subtle border border-hairline rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent transition-[width] duration-500 ease-expo rounded-full"
                        style={{ width: `${bookProgress}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-ink-muted">
              No active book in reading progress.
            </div>
          )}

          <div className="pt-3 border-t border-hairline flex items-center justify-between text-[11px] text-ink-muted">
            <span className="flex items-center gap-1.5">
              <BookmarkCheck className="w-3.5 h-3.5 text-accent" />
              <span>Library Shelf</span>
            </span>
            <button
              type="button"
              onClick={() => onNavigateReading()}
              className="text-accent hover:underline font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
            >
              Open Library
            </button>
          </div>
        </div>

        {/* Right: Retention Ledger */}
        <div className="p-5 min-w-0 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3.5 border-b border-hairline">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
                Spaced Repetition
              </span>
              <h3 className="text-sm font-semibold text-ink-primary tracking-tight mt-0.5 flex items-center gap-2">
                <Brain className="w-3.5 h-3.5 text-accent" />
                <span>Retention Ledger</span>
              </h3>
            </div>

            <button
              type="button"
              onClick={() => onNavigateKnowledge()}
              aria-label="Open knowledge journal"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center text-ink-muted hover:text-accent hover:bg-surface-subtle rounded-xl border border-transparent hover:border-hairline transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-hairline flex-1 flex flex-col justify-center">
            {recentKnowledge.length === 0 ? (
              <div className="py-6 text-center text-xs text-ink-muted">
                No knowledge entries recorded yet.
              </div>
            ) : (
              recentKnowledge.slice(0, 3).map((entry) => (
                <div
                  key={entry.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onNavigateKnowledge(entry.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onNavigateKnowledge(entry.id);
                    }
                  }}
                  className="py-3 px-2 -mx-2 rounded-lg hover:bg-surface-subtle/50 transition-colors cursor-pointer group/item focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="text-xs font-semibold text-ink-primary group-hover/item:text-accent transition-colors truncate">
                      {entry.title}
                    </span>
                    <span className="text-[10px] font-mono text-ink-muted shrink-0">
                      {entry.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-ink-muted line-clamp-1">{entry.summary}</p>
                  <div className="flex items-center justify-between text-[10px] text-ink-faint mt-1.5">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-2.5 h-2.5 ${
                            star <= (entry.importance || 3)
                              ? 'text-status-warning fill-status-warning'
                              : 'text-hairline-strong'
                          }`}
                        />
                      ))}
                    </div>
                    <span
                      className={`font-mono ${
                        entry.reviewStatus === 'Mastered'
                          ? 'text-status-positive'
                          : 'text-ink-muted'
                      }`}
                    >
                      {entry.reviewStatus}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="pt-3 border-t border-hairline flex items-center justify-between text-[11px] text-ink-muted">
            <span className="font-mono">{recentKnowledge.length} notes active</span>
            <button
              type="button"
              onClick={() => onNavigateKnowledge()}
              className="text-accent hover:underline font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
            >
              All Notes
            </button>
          </div>
        </div>
      </div>
    </SpotlightSurface>
  );
};
