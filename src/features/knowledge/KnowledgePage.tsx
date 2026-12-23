import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  Pin,
  ExternalLink,
  Edit2,
  Trash2,
  Star,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import { AppData, KnowledgeEntry } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { SectionHeader } from '../../components/common/SectionHeader';
import { SpotlightSurface } from '../../components/common/SpotlightSurface';
import { formatDisplayDate } from '../../lib/dates/dateUtils';

interface KnowledgePageProps {
  data: AppData;
  onSaveEntry: (entry: KnowledgeEntry) => void;
  onDeleteEntry: (id: string) => void;
  selectedEntryId?: string;
}

export const KnowledgePage: React.FC<KnowledgePageProps> = ({
  data,
  onSaveEntry,
  onDeleteEntry,
  selectedEntryId,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'modified' | 'created' | 'importance'>('modified');

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<KnowledgeEntry | null>(null);
  const [detailEntry, setDetailEntry] = useState<KnowledgeEntry | null>(
    selectedEntryId ? data.knowledgeEntries.find((k) => k.id === selectedEntryId) || null : null
  );
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const [tagInput, setTagInput] = useState('');
  const [takeawayInput, setTakeawayInput] = useState('');

  const categories = useMemo(() => {
    const set = new Set<string>();
    data.knowledgeEntries.forEach((k) => {
      if (k.category) set.add(k.category);
    });
    return Array.from(set).sort();
  }, [data.knowledgeEntries]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    data.knowledgeEntries.forEach((k) => {
      k.tags.forEach((t) => set.add(t));
    });
    return Array.from(set).sort();
  }, [data.knowledgeEntries]);

  const filteredEntries = useMemo(() => {
    return data.knowledgeEntries
      .filter((k) => !k.isArchived)
      .filter((k) => {
        if (selectedCategory !== 'all' && k.category !== selectedCategory) return false;
        if (selectedTag !== 'all' && !k.tags.includes(selectedTag)) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = k.title.toLowerCase().includes(q);
          const matchSummary = k.summary.toLowerCase().includes(q);
          const matchContent = k.content.toLowerCase().includes(q);
          const matchTag = k.tags.some((t) => t.toLowerCase().includes(q));
          if (!matchTitle && !matchSummary && !matchContent && !matchTag) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;

        if (sortBy === 'importance') return b.importance - a.importance;
        if (sortBy === 'created') return b.createdAt.localeCompare(a.createdAt);
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [data.knowledgeEntries, selectedCategory, selectedTag, searchQuery, sortBy]);

  const handleOpenNewEntry = (quick = false) => {
    const newEntry: KnowledgeEntry = {
      id: `know-${Date.now()}`,
      title: quick ? 'Quick Concept Capture' : '',
      summary: '',
      content: '',
      category: categories[0] || 'Engineering',
      tags: [],
      importance: 4,
      keyTakeaways: [],
      reviewStatus: 'Needs Review',
      isPinned: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setEditingEntry(newEntry);
    setEditModalOpen(true);
  };

  const handleOpenEdit = (entry: KnowledgeEntry) => {
    setEditingEntry({ ...entry });
    setEditModalOpen(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntry || !editingEntry.title.trim()) return;

    onSaveEntry({
      ...editingEntry,
      updatedAt: new Date().toISOString(),
    });
    setEditModalOpen(false);
  };

  const handleTogglePin = (entry: KnowledgeEntry, e: React.MouseEvent) => {
    e.stopPropagation();
    onSaveEntry({
      ...entry,
      isPinned: !entry.isPinned,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddTag = () => {
    if (tagInput.trim() && editingEntry && !editingEntry.tags.includes(tagInput.trim())) {
      setEditingEntry({
        ...editingEntry,
        tags: [...editingEntry.tags, tagInput.trim()],
      });
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    if (editingEntry) {
      setEditingEntry({
        ...editingEntry,
        tags: editingEntry.tags.filter((t) => t !== tag),
      });
    }
  };

  const handleAddTakeaway = () => {
    if (takeawayInput.trim() && editingEntry) {
      setEditingEntry({
        ...editingEntry,
        keyTakeaways: [...editingEntry.keyTakeaways, takeawayInput.trim()],
      });
      setTakeawayInput('');
    }
  };

  const handleRemoveTakeaway = (idx: number) => {
    if (editingEntry) {
      setEditingEntry({
        ...editingEntry,
        keyTakeaways: editingEntry.keyTakeaways.filter((_, i) => i !== idx),
      });
    }
  };

  const inputClass =
    'w-full bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary placeholder-ink-faint focus:outline-none focus:border-accent';

  return (
    <div className="space-y-8 animate-kinetic-in">
      <SectionHeader
        index="07"
        eyebrow="Mental Models"
        title="Knowledge Journal"
        subtitle="Searchable vault of insights, architectural patterns, and distilled rules of thumb."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={<Zap className="w-4 h-4 text-status-warning" />}
              onClick={() => handleOpenNewEntry(true)}
            >
              Quick Capture
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => handleOpenNewEntry(false)}
            >
              New Entry
            </Button>
          </div>
        }
      />

      {/* Filter & Search Bar */}
      <SpotlightSurface className="p-3.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1 min-w-[200px] px-2">
          <Search className="w-4 h-4 text-ink-muted shrink-0" />
          <input
            type="text"
            placeholder="Search concepts, summaries, tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-transparent text-xs text-ink-primary placeholder-ink-faint focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary focus:outline-none focus:border-accent"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {allTags.length > 0 && (
            <select
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              className="bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary focus:outline-none focus:border-accent"
            >
              <option value="all">All Tags</option>
              {allTags.map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>
          )}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary focus:outline-none focus:border-accent"
          >
            <option value="modified">Sort by Recent</option>
            <option value="created">Sort by Created</option>
            <option value="importance">Sort by Importance</option>
          </select>
        </div>
      </SpotlightSurface>

      {/* Entries Grid */}
      {filteredEntries.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-7 h-7" />}
          title="No knowledge entries found"
          description="Capture distilled principles, research notes, and architectural patterns to build your compound knowledge."
          actionLabel="Create Knowledge Entry"
          onAction={() => handleOpenNewEntry(false)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEntries.map((entry) => (
            <Card
              key={entry.id}
              onClick={() => setDetailEntry(entry)}
              className="space-y-3 flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge variant="brand" size="sm">
                      {entry.category}
                    </Badge>
                    {entry.reviewStatus === 'Mastered' && (
                      <Badge variant="emerald" size="sm">
                        Mastered
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => handleTogglePin(entry, e)}
                      className={`p-1.5 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        entry.isPinned
                          ? 'text-status-warning'
                          : 'text-ink-muted hover:text-ink-primary'
                      }`}
                      aria-label={entry.isPinned ? 'Unpin note' : 'Pin note to top'}
                    >
                      <Pin
                        className={`w-3.5 h-3.5 ${entry.isPinned ? 'fill-status-warning' : ''}`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenEdit(entry);
                      }}
                      className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                      aria-label={`Edit ${entry.title}`}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteConfirmId(entry.id);
                      }}
                      className="p-1.5 rounded-lg text-ink-muted hover:text-status-negative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-negative transition-colors"
                      aria-label={`Delete ${entry.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h4 className="text-sm font-bold text-ink-primary tracking-tight mt-2.5 group-hover:text-accent transition-colors line-clamp-2">
                  {entry.title}
                </h4>

                <p className="text-xs text-ink-muted mt-1.5 line-clamp-3 leading-relaxed">
                  {entry.summary || entry.content.slice(0, 150)}
                </p>
              </div>

              <div className="pt-2.5 border-t border-hairline space-y-2">
                {entry.tags.length > 0 && (
                  <div className="flex items-center gap-1 flex-wrap">
                    {entry.tags.slice(0, 3).map((t) => (
                      <span
                        key={t}
                        className="text-[10px] font-mono text-ink-muted px-1.5 py-0.5 rounded bg-surface-subtle border border-hairline"
                      >
                        #{t}
                      </span>
                    ))}
                    {entry.tags.length > 3 && (
                      <span className="text-[10px] text-ink-faint font-mono">
                        +{entry.tags.length - 3}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between text-[11px] text-ink-muted pt-1">
                  <div className="flex items-center gap-0.5 text-status-warning">
                    {Array.from({ length: entry.importance }).map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-status-warning" />
                    ))}
                  </div>
                  <span className="font-mono">{formatDisplayDate(entry.updatedAt)}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Detail View Modal */}
      <Modal
        isOpen={!!detailEntry}
        onClose={() => setDetailEntry(null)}
        title={detailEntry?.title || 'Knowledge Detail'}
        subtitle={
          detailEntry ? `${detailEntry.category} • Importance ${detailEntry.importance}/5` : ''
        }
        maxWidth="2xl"
      >
        {detailEntry && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-hairline">
              <div className="flex items-center gap-2">
                <Badge variant="brand">{detailEntry.category}</Badge>
                <Badge variant={detailEntry.reviewStatus === 'Mastered' ? 'emerald' : 'amber'}>
                  {detailEntry.reviewStatus}
                </Badge>
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={<Edit2 className="w-3.5 h-3.5" />}
                onClick={() => {
                  const e = detailEntry;
                  setDetailEntry(null);
                  handleOpenEdit(e);
                }}
              >
                Edit Entry
              </Button>
            </div>

            {detailEntry.summary && (
              <div className="p-3.5 rounded-xl bg-surface-subtle/50 border border-hairline">
                <div className="text-[10px] font-mono font-semibold text-accent uppercase tracking-wider mb-1">
                  Executive Summary
                </div>
                <p className="text-xs text-ink-primary leading-relaxed">{detailEntry.summary}</p>
              </div>
            )}

            <div>
              <div className="text-xs font-semibold text-ink-primary mb-2">Detailed Notes</div>
              <div className="p-4 rounded-xl bg-surface-subtle/30 border border-hairline text-xs text-ink-body whitespace-pre-line leading-relaxed">
                {detailEntry.content}
              </div>
            </div>

            {detailEntry.keyTakeaways.length > 0 && (
              <div>
                <div className="text-xs font-semibold text-status-positive mb-2">
                  Key Takeaways
                </div>
                <div className="space-y-1.5">
                  {detailEntry.keyTakeaways.map((takeaway, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2 text-xs p-2.5 rounded-xl bg-status-positive/10 border border-status-positive/25 text-ink-primary"
                    >
                      <CheckCircle2 className="w-4 h-4 text-status-positive shrink-0 mt-0.5" />
                      <span>{takeaway}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {detailEntry.practicalApplication && (
              <div className="p-3.5 rounded-xl bg-accent-soft border border-accent-border">
                <div className="text-[10px] font-mono font-semibold text-accent uppercase tracking-wider mb-1">
                  Practical Application
                </div>
                <p className="text-xs text-ink-primary">{detailEntry.practicalApplication}</p>
              </div>
            )}

            {detailEntry.sourceUrl && (
              <div className="pt-2">
                <a
                  href={detailEntry.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-accent hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Reference Source Link</span>
                </a>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title={editingEntry?.title ? 'Edit Knowledge Entry' : 'Create Knowledge Entry'}
        maxWidth="2xl"
      >
        {editingEntry && (
          <form onSubmit={handleSaveForm} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Title</label>
              <input
                type="text"
                placeholder="e.g. LSM-Trees vs B-Trees, Seven Ideals of Local-First"
                value={editingEntry.title}
                onChange={(e) => setEditingEntry({ ...editingEntry, title: e.target.value })}
                className={`${inputClass} font-semibold`}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Category</label>
                <input
                  type="text"
                  placeholder="e.g. System Architecture"
                  value={editingEntry.category}
                  onChange={(e) => setEditingEntry({ ...editingEntry, category: e.target.value })}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Importance (1 - 5)
                </label>
                <select
                  value={editingEntry.importance}
                  onChange={(e) =>
                    setEditingEntry({ ...editingEntry, importance: Number(e.target.value) as any })
                  }
                  className={inputClass}
                >
                  <option value={5}>★★★★★ (Critical)</option>
                  <option value={4}>★★★★☆ (High)</option>
                  <option value={3}>★★★☆☆ (Medium)</option>
                  <option value={2}>★★☆☆☆ (Low)</option>
                  <option value={1}>★☆☆☆☆ (Reference)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Review Status
                </label>
                <select
                  value={editingEntry.reviewStatus}
                  onChange={(e) =>
                    setEditingEntry({ ...editingEntry, reviewStatus: e.target.value as any })
                  }
                  className={inputClass}
                >
                  <option value="Needs Review">Needs Review</option>
                  <option value="Reviewed">Reviewed</option>
                  <option value="Mastered">Mastered</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Summary (1-2 sentences)
              </label>
              <input
                type="text"
                placeholder="High-level essence of this mental model or architecture"
                value={editingEntry.summary}
                onChange={(e) => setEditingEntry({ ...editingEntry, summary: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Content &amp; Notes
              </label>
              <textarea
                rows={5}
                placeholder="Detailed explanations, comparisons, code patterns or markdown notes..."
                value={editingEntry.content}
                onChange={(e) => setEditingEntry({ ...editingEntry, content: e.target.value })}
                className={`${inputClass} resize-y`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Key Takeaways
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add high-leverage rule of thumb"
                  value={takeawayInput}
                  onChange={(e) => setTakeawayInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTakeaway();
                    }
                  }}
                  className={inputClass}
                />
                <Button type="button" variant="secondary" size="sm" onClick={handleAddTakeaway}>
                  Add
                </Button>
              </div>

              {editingEntry.keyTakeaways.length > 0 && (
                <div className="space-y-1.5 mt-2">
                  {editingEntry.keyTakeaways.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-xs p-2 rounded-lg bg-surface-subtle border border-hairline"
                    >
                      <span className="text-ink-primary">{item}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTakeaway(idx)}
                        className="text-ink-muted hover:text-status-negative px-1"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Tags</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Distributed, Caching, Leadership"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  className={inputClass}
                />
                <Button type="button" variant="secondary" size="sm" onClick={handleAddTag}>
                  Add Tag
                </Button>
              </div>

              {editingEntry.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {editingEntry.tags.map((t) => (
                    <span
                      key={t}
                      onClick={() => handleRemoveTag(t)}
                      className="inline-flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded-md bg-surface-subtle text-accent border border-hairline cursor-pointer hover:bg-status-negative/15 hover:text-status-negative"
                    >
                      <span>#{t}</span>
                      <span>×</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Practical Application
                </label>
                <input
                  type="text"
                  placeholder="How will you apply this in real work?"
                  value={editingEntry.practicalApplication || ''}
                  onChange={(e) =>
                    setEditingEntry({ ...editingEntry, practicalApplication: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Reference URL
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={editingEntry.sourceUrl || ''}
                  onChange={(e) =>
                    setEditingEntry({ ...editingEntry, sourceUrl: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-hairline">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setEditModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Entry
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteConfirmId}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={() => {
          if (deleteConfirmId) {
            onDeleteEntry(deleteConfirmId);
            if (detailEntry?.id === deleteConfirmId) setDetailEntry(null);
          }
        }}
        title="Delete Knowledge Entry"
        message="Are you sure you want to delete this knowledge entry? This action cannot be undone."
        confirmLabel="Delete Entry"
        danger
      />
    </div>
  );
};
