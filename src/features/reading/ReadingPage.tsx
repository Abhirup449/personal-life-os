import React, { useState, useMemo } from 'react';
import {
  Library,
  BookOpen,
  Plus,
  Search,
  Star,
  Edit2,
  Trash2,
  LayoutGrid,
  List,
} from 'lucide-react';
import { AppData, Book, ReadingStatus } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { SectionHeader } from '../../components/common/SectionHeader';
import { SpotlightSurface } from '../../components/common/SpotlightSurface';
import { getTodayDateString } from '../../lib/dates/dateUtils';

interface ReadingPageProps {
  data: AppData;
  onSaveBook: (book: Book) => void;
  onDeleteBook: (id: string) => void;
  selectedBookId?: string;
}

export const ReadingPage: React.FC<ReadingPageProps> = ({
  data,
  onSaveBook,
  onDeleteBook,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [pageUpdateBook, setPageUpdateBook] = useState<Book | null>(null);
  const [pageUpdateInput, setPageUpdateInput] = useState<number>(0);
  const [deleteBookId, setDeleteBookId] = useState<string | null>(null);

  const genres = useMemo(() => {
    const set = new Set<string>();
    data.books.forEach((b) => {
      if (b.genre) set.add(b.genre);
    });
    return Array.from(set).sort();
  }, [data.books]);

  const totalBooks = data.books.length;
  const currentlyReading = data.books.filter((b) => b.status === 'Reading');
  const completedBooks = data.books.filter((b) => b.status === 'Completed');
  const wantToRead = data.books.filter((b) => b.status === 'Want to Read');

  const filteredBooks = useMemo(() => {
    return data.books.filter((b) => {
      if (selectedStatus !== 'all' && b.status !== selectedStatus) return false;
      if (selectedGenre !== 'all' && b.genre !== selectedGenre) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.genre.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data.books, selectedStatus, selectedGenre, searchQuery]);

  const handleOpenNewBook = () => {
    const newBook: Book = {
      id: `book-${Date.now()}`,
      title: '',
      author: '',
      genre: genres[0] || 'Non-Fiction',
      status: 'Reading',
      currentPage: 0,
      totalPages: 300,
      startDate: getTodayDateString(),
      rating: 5,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setEditingBook(newBook);
    setBookModalOpen(true);
  };

  const handleOpenEdit = (b: Book) => {
    setEditingBook({ ...b });
    setBookModalOpen(true);
  };

  const handleSaveBookForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBook || !editingBook.title.trim()) return;

    let curPage = Math.max(0, editingBook.currentPage || 0);
    if (editingBook.totalPages && curPage > editingBook.totalPages) {
      curPage = editingBook.totalPages;
    }

    const updated: Book = {
      ...editingBook,
      currentPage: curPage,
      status:
        editingBook.totalPages && curPage >= editingBook.totalPages
          ? 'Completed'
          : editingBook.status,
      completionDate:
        editingBook.totalPages && curPage >= editingBook.totalPages && !editingBook.completionDate
          ? getTodayDateString()
          : editingBook.completionDate,
      updatedAt: new Date().toISOString(),
    };

    onSaveBook(updated);
    setBookModalOpen(false);
  };

  const handleOpenPageUpdate = (b: Book, e: React.MouseEvent) => {
    e.stopPropagation();
    setPageUpdateBook(b);
    setPageUpdateInput(b.currentPage);
  };

  const handleSavePageUpdate = () => {
    if (!pageUpdateBook) return;
    const today = getTodayDateString();
    let newPage = Number(pageUpdateInput);
    if (isNaN(newPage) || newPage < 0) newPage = 0;
    if (pageUpdateBook.totalPages && newPage > pageUpdateBook.totalPages) {
      newPage = pageUpdateBook.totalPages;
    }

    const delta = Math.max(0, newPage - pageUpdateBook.currentPage);
    const existingLogs = pageUpdateBook.progressLogs || [];
    const newLog = {
      date: today,
      pageNumber: newPage,
      pagesReadDelta: delta,
    };

    const isCompleted = pageUpdateBook.totalPages ? newPage >= pageUpdateBook.totalPages : false;

    const updatedBook: Book = {
      ...pageUpdateBook,
      currentPage: newPage,
      status: isCompleted ? 'Completed' : pageUpdateBook.status,
      completionDate:
        isCompleted && !pageUpdateBook.completionDate ? today : pageUpdateBook.completionDate,
      progressLogs: [...existingLogs, newLog],
      updatedAt: new Date().toISOString(),
    };

    onSaveBook(updatedBook);
    setPageUpdateBook(null);
  };

  const inputClass =
    'w-full bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary placeholder-ink-faint focus:outline-none focus:border-accent';

  return (
    <div className="space-y-8 animate-kinetic-in">
      <SectionHeader
        index="08"
        eyebrow="Intellectual Diet"
        title="Reading Library"
        subtitle="Track active volume velocity, page telemetry, and personal literary archives."
        actions={
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={handleOpenNewBook}
          >
            Add Book
          </Button>
        }
      />

      {/* Hairline Reading Telemetry Bar */}
      <SpotlightSurface className="overflow-hidden">
        <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-hairline">
          <div className="p-4 sm:p-5">
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-ink-muted">
              Total Library
            </div>
            <div className="text-2xl font-bold text-ink-primary mt-1 font-mono tabular-nums">
              {totalBooks}
            </div>
            <div className="text-xs text-ink-faint mt-0.5">Tracked volumes</div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-accent">
              In Progress
            </div>
            <div className="text-2xl font-bold text-accent mt-1 font-mono tabular-nums">
              {currentlyReading.length}
            </div>
            <div className="text-xs text-ink-faint mt-0.5">Active reading</div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-status-positive">
              Completed
            </div>
            <div className="text-2xl font-bold text-status-positive mt-1 font-mono tabular-nums">
              {completedBooks.length}
            </div>
            <div className="text-xs text-ink-faint mt-0.5">Read to finish</div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-ink-muted">
              Queue
            </div>
            <div className="text-2xl font-bold text-ink-primary mt-1 font-mono tabular-nums">
              {wantToRead.length}
            </div>
            <div className="text-xs text-ink-faint mt-0.5">Want to read</div>
          </div>
        </div>
      </SpotlightSurface>

      {/* Filter & View Mode Bar */}
      <SpotlightSurface className="p-3.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1 min-w-[200px] px-2">
          <Search className="w-4 h-4 text-ink-muted shrink-0" />
          <input
            type="text"
            placeholder="Search by title, author, or genre..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-transparent text-xs text-ink-primary placeholder-ink-faint focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary focus:outline-none focus:border-accent"
          >
            <option value="all">All Statuses</option>
            <option value="Reading">Reading</option>
            <option value="Completed">Completed</option>
            <option value="Want to Read">Want to Read</option>
            <option value="On Hold">On Hold</option>
            <option value="Abandoned">Abandoned</option>
          </select>

          {genres.length > 0 && (
            <select
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              className="bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary focus:outline-none focus:border-accent"
            >
              <option value="all">All Genres</option>
              {genres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center rounded-xl bg-surface-subtle border border-hairline p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'grid'
                  ? 'bg-surface-elevated text-accent shadow-sm'
                  : 'text-ink-muted hover:text-ink-primary'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'list'
                  ? 'bg-surface-elevated text-accent shadow-sm'
                  : 'text-ink-muted hover:text-ink-primary'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </SpotlightSurface>

      {/* Book Catalog */}
      {filteredBooks.length === 0 ? (
        <EmptyState
          icon={<Library className="w-7 h-7" />}
          title="No books found in this view"
          description="Add books you are currently reading or planning to read."
          actionLabel="Add Book"
          onAction={handleOpenNewBook}
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBooks.map((book) => {
            const progress =
              book.totalPages && book.totalPages > 0
                ? Math.round((book.currentPage / book.totalPages) * 100)
                : 0;

            return (
              <Card key={book.id} className="flex flex-col justify-between space-y-4 group">
                <div>
                  <div className="flex items-start gap-3.5">
                    {book.coverImageUrl ? (
                      <img
                        src={book.coverImageUrl}
                        alt={book.title}
                        className="w-16 h-24 object-cover rounded-xl border border-hairline-strong shadow-md shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-24 rounded-xl bg-surface-subtle border border-hairline-strong flex items-center justify-center text-ink-muted shrink-0">
                        <BookOpen className="w-6 h-6" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-1">
                        <Badge
                          variant={
                            book.status === 'Completed'
                              ? 'emerald'
                              : book.status === 'Reading'
                              ? 'brand'
                              : 'muted'
                          }
                          size="sm"
                        >
                          {book.status}
                        </Badge>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(book)}
                            className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                            aria-label={`Edit ${book.title}`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteBookId(book.id)}
                            className="p-1.5 rounded-lg text-ink-muted hover:text-status-negative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-negative transition-colors"
                            aria-label={`Delete ${book.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h4 className="text-sm font-bold text-ink-primary tracking-tight mt-1.5 line-clamp-2">
                        {book.title}
                      </h4>
                      <p className="text-xs text-ink-muted mt-0.5 truncate">by {book.author}</p>
                      <p className="text-[11px] font-mono text-ink-faint mt-1 truncate">
                        {book.genre}
                      </p>
                    </div>
                  </div>

                  {book.totalPages && (
                    <div className="mt-4 space-y-1.5">
                      <div className="flex justify-between items-center text-xs font-mono tabular-nums">
                        <span className="text-ink-muted">
                          {book.currentPage} / {book.totalPages} p
                        </span>
                        <span className="text-ink-primary font-semibold">{progress}%</span>
                      </div>
                      <ProgressBar
                        value={progress}
                        size="sm"
                        color={book.status === 'Completed' ? 'bg-status-positive' : 'bg-accent'}
                      />
                    </div>
                  )}

                  {book.personalNotes && (
                    <p className="text-[11px] text-ink-muted italic mt-3 line-clamp-2">
                      &ldquo;{book.personalNotes}&rdquo;
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-hairline flex items-center justify-between">
                  <div className="flex items-center gap-0.5 text-status-warning">
                    {book.rating &&
                      Array.from({ length: book.rating }).map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-status-warning" />
                      ))}
                  </div>

                  {book.status === 'Reading' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={(e) => handleOpenPageUpdate(book, e)}
                    >
                      Update Page
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <SpotlightSurface className="overflow-hidden">
          <div className="divide-y divide-hairline">
            {filteredBooks.map((book) => {
              const progress =
                book.totalPages && book.totalPages > 0
                  ? Math.round((book.currentPage / book.totalPages) * 100)
                  : 0;

              return (
                <div
                  key={book.id}
                  className="p-4 hover:bg-surface-subtle/40 transition-colors flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-12 rounded-lg bg-surface-subtle border border-hairline flex items-center justify-center text-accent shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-ink-primary truncate">
                        {book.title}
                      </div>
                      <div className="text-xs text-ink-muted truncate">
                        by {book.author} • {book.genre}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="hidden sm:block w-36 text-right">
                      <div className="text-xs font-mono text-ink-primary font-medium tabular-nums mb-1">
                        {book.currentPage} / {book.totalPages || '?'} p ({progress}%)
                      </div>
                      <ProgressBar
                        value={progress}
                        size="sm"
                        color={book.status === 'Completed' ? 'bg-status-positive' : 'bg-accent'}
                      />
                    </div>

                    <Badge
                      variant={
                        book.status === 'Completed'
                          ? 'emerald'
                          : book.status === 'Reading'
                          ? 'brand'
                          : 'muted'
                      }
                      size="sm"
                    >
                      {book.status}
                    </Badge>

                    {book.status === 'Reading' && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={(e) => handleOpenPageUpdate(book, e)}
                      >
                        Update
                      </Button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleOpenEdit(book)}
                      className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      aria-label={`Edit ${book.title}`}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteBookId(book.id)}
                      className="p-1.5 rounded-lg text-ink-muted hover:text-status-negative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-negative"
                      aria-label={`Delete ${book.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </SpotlightSurface>
      )}

      {/* Quick Page Update Modal */}
      <Modal
        isOpen={!!pageUpdateBook}
        onClose={() => setPageUpdateBook(null)}
        title="Update Reading Progress"
        subtitle={pageUpdateBook ? `${pageUpdateBook.title} by ${pageUpdateBook.author}` : ''}
        maxWidth="sm"
      >
        {pageUpdateBook && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1.5">
                Current Page (out of {pageUpdateBook.totalPages || '?'})
              </label>
              <input
                type="number"
                value={pageUpdateInput}
                onChange={(e) => setPageUpdateInput(Number(e.target.value))}
                min={0}
                max={pageUpdateBook.totalPages}
                className="w-full bg-surface-subtle border border-hairline-strong rounded-xl px-3.5 py-2.5 text-base font-bold text-ink-primary font-mono focus:outline-none focus:border-accent"
                autoFocus
              />
              <div className="text-[11px] text-ink-muted font-mono mt-2 flex justify-between tabular-nums">
                <span>Previous: {pageUpdateBook.currentPage}p</span>
                <span>
                  Read today: {Math.max(0, pageUpdateInput - pageUpdateBook.currentPage)}p
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-hairline">
              <Button variant="secondary" size="sm" onClick={() => setPageUpdateBook(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleSavePageUpdate}>
                Save Progress
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Create / Edit Book Modal */}
      <Modal
        isOpen={bookModalOpen}
        onClose={() => setBookModalOpen(false)}
        title={editingBook?.title ? 'Edit Book Record' : 'Add Book to Library'}
        maxWidth="md"
      >
        {editingBook && (
          <form onSubmit={handleSaveBookForm} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Book Title</label>
              <input
                type="text"
                placeholder="e.g. Designing Data-Intensive Applications"
                value={editingBook.title}
                onChange={(e) => setEditingBook({ ...editingBook, title: e.target.value })}
                className={inputClass}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Author</label>
                <input
                  type="text"
                  placeholder="e.g. Martin Kleppmann"
                  value={editingBook.author}
                  onChange={(e) => setEditingBook({ ...editingBook, author: e.target.value })}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Genre / Category
                </label>
                <input
                  type="text"
                  placeholder="e.g. Computer Science"
                  value={editingBook.genre}
                  onChange={(e) => setEditingBook({ ...editingBook, genre: e.target.value })}
                  className={inputClass}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Status</label>
                <select
                  value={editingBook.status}
                  onChange={(e) =>
                    setEditingBook({ ...editingBook, status: e.target.value as ReadingStatus })
                  }
                  className={inputClass}
                >
                  <option value="Reading">Reading</option>
                  <option value="Want to Read">Want to Read</option>
                  <option value="Completed">Completed</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Abandoned">Abandoned</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Current Page
                </label>
                <input
                  type="number"
                  value={editingBook.currentPage}
                  onChange={(e) =>
                    setEditingBook({ ...editingBook, currentPage: Number(e.target.value) })
                  }
                  className={`${inputClass} font-mono`}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">
                  Total Pages
                </label>
                <input
                  type="number"
                  value={editingBook.totalPages || ''}
                  onChange={(e) =>
                    setEditingBook({
                      ...editingBook,
                      totalPages: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Cover Image URL (optional)
              </label>
              <input
                type="url"
                placeholder="https://..."
                value={editingBook.coverImageUrl || ''}
                onChange={(e) =>
                  setEditingBook({ ...editingBook, coverImageUrl: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Rating</label>
              <select
                value={editingBook.rating || 5}
                onChange={(e) =>
                  setEditingBook({ ...editingBook, rating: Number(e.target.value) as any })
                }
                className={inputClass}
              >
                <option value={5}>★★★★★ (Exceptional)</option>
                <option value={4}>★★★★☆ (Great)</option>
                <option value={3}>★★★☆☆ (Good)</option>
                <option value={2}>★★☆☆☆ (Fair)</option>
                <option value={1}>★☆☆☆☆ (Poor)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Personal Notes
              </label>
              <textarea
                rows={2}
                placeholder="High-level evaluation and impressions"
                value={editingBook.personalNotes || ''}
                onChange={(e) =>
                  setEditingBook({ ...editingBook, personalNotes: e.target.value })
                }
                className={`${inputClass} resize-y`}
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-hairline">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setBookModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Book
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteBookId}
        onClose={() => setDeleteBookId(null)}
        onConfirm={() => {
          if (deleteBookId) onDeleteBook(deleteBookId);
        }}
        title="Delete Book Record"
        message="Are you sure you want to remove this book from your reading library?"
        confirmLabel="Delete Book"
        danger
      />
    </div>
  );
};
