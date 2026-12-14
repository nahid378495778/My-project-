import React, { useState } from 'react';
import { BookOpen, Check, Plus, Trash2, X } from 'lucide-react';
import { BOOK_BLUEPRINTS, COVER_IMAGES } from '../data/templates';
import { Book, BookBlueprint, CitationStyle } from '../types/book';

interface BookLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  books: Book[];
  activeBook: Book;
  onSelectBook: (bookId: string) => void;
  onCreateFromBlueprint: (
    blueprint: BookBlueprint,
    customTitle: string,
    customAuthor: string,
    customSubtitle: string,
  ) => Promise<void>;
  onUpdateBook: (updated: Book) => Promise<void>;
  onDeleteBook: (bookId: string) => Promise<void>;
  defaultAuthorName: string;
}

const CITATION_STYLES: CitationStyle[] = ['APA', 'MLA', 'Chicago', 'IEEE', 'Harvard'];

export const BookLibraryModal: React.FC<BookLibraryModalProps> = ({
  isOpen,
  onClose,
  books,
  activeBook,
  onSelectBook,
  onCreateFromBlueprint,
  onUpdateBook,
  onDeleteBook,
  defaultAuthorName,
}) => {
  const [tab, setTab] = useState<'library' | 'new' | 'metadata'>('library');
  const [selectedBlueprint, setSelectedBlueprint] = useState<BookBlueprint>(BOOK_BLUEPRINTS[0]);
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newAuthor, setNewAuthor] = useState(defaultAuthorName || 'Author');
  const [busy, setBusy] = useState(false);

  const [editForm, setEditForm] = useState<Book>(activeBook);

  React.useEffect(() => {
    setEditForm(activeBook);
  }, [activeBook, isOpen]);

  if (!isOpen) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || busy) return;
    setBusy(true);
    try {
      await onCreateFromBlueprint(
        selectedBlueprint,
        newTitle.trim(),
        newAuthor.trim() || 'Author',
        newSubtitle.trim(),
      );
      setNewTitle('');
      setNewSubtitle('');
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await onUpdateBook(editForm);
      setTab('library');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-6">
            <h2 className="font-editorial text-xl font-semibold text-slate-900 whitespace-nowrap">
              Textbook Library & Settings
            </h2>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setTab('library')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  tab === 'library'
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                My Books ({books.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('new')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  tab === 'new'
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                New Textbook
              </button>
              <button
                type="button"
                onClick={() => setTab('metadata')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  tab === 'metadata'
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Current Book Details
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-6">
          {tab === 'library' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-600">
                  Select a manuscript to open in the studio, or start a new textbook from a discipline blueprint.
                </p>
                <button
                  type="button"
                  onClick={() => setTab('new')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create Book
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {books.map((book) => {
                  const isActive = book.id === activeBook.id;
                  return (
                    <div
                      key={book.id}
                      className={`flex gap-4 p-4 rounded-lg border transition-colors ${
                        isActive
                          ? 'border-blue-600 bg-blue-50/30'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="w-20 h-28 rounded overflow-hidden border border-slate-200 bg-slate-100 shrink-0 flex items-center justify-center">
                        {book.coverImage ? (
                          <img
                            src={book.coverImage}
                            alt={book.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <BookOpen className="w-6 h-6 text-slate-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="text-xs text-slate-500 mb-1 truncate">
                            {book.discipline || 'General'} · {book.citationStyle} · {book.edition}
                          </div>
                          <h3 className="font-editorial text-base font-semibold text-slate-900 leading-snug line-clamp-2">
                            {book.title}
                          </h3>
                          <p className="text-xs text-slate-600 mt-1 truncate">{book.authorName}</p>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-3">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectBook(book.id);
                              onClose();
                            }}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                              isActive
                                ? 'bg-blue-700 text-white'
                                : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                            }`}
                          >
                            {isActive ? 'Currently Open' : 'Open Manuscript'}
                          </button>
                          {books.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onDeleteBook(book.id)}
                              title="Delete book"
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'new' && (
            <form onSubmit={handleCreate} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Textbook Title *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={200}
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g., Principles of Modern Thermodynamics"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Author / Editorial Team *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={newAuthor}
                    onChange={(e) => setNewAuthor(e.target.value)}
                    placeholder="e.g., Prof. Jordan Lin"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Subtitle
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={newSubtitle}
                    onChange={(e) => setNewSubtitle(e.target.value)}
                    placeholder="e.g., Theory, Laboratory Practice, and Statistical Foundations"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-800 mb-3">
                  Choose a Starting Textbook Blueprint ({BOOK_BLUEPRINTS.length} available)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {BOOK_BLUEPRINTS.map((bp) => {
                    const active = selectedBlueprint.id === bp.id;
                    return (
                      <button
                        key={bp.id}
                        type="button"
                        onClick={() => setSelectedBlueprint(bp)}
                        className={`text-left p-3.5 rounded-lg border transition-colors flex gap-3 ${
                          active
                            ? 'border-blue-600 bg-blue-50/40'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <img
                          src={bp.coverImage}
                          alt={bp.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-16 object-cover rounded border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-slate-900 truncate">
                              {bp.name}
                            </span>
                            {active && <Check className="w-4 h-4 text-blue-700 shrink-0" />}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {bp.citationStyle} · {bp.chapters.length} starter sections
                          </div>
                          <p className="text-xs text-slate-600 mt-1 line-clamp-2">{bp.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setTab('library')}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy || !newTitle.trim()}
                  className="px-5 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md transition-colors"
                >
                  {busy ? 'Creating Book...' : 'Create Textbook'}
                </button>
              </div>
            </form>
          )}

          {tab === 'metadata' && (
            <form onSubmit={handleSaveMetadata} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Book Title</label>
                  <input
                    type="text"
                    required
                    maxLength={200}
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Subtitle</label>
                  <input
                    type="text"
                    maxLength={300}
                    value={editForm.subtitle}
                    onChange={(e) => setEditForm({ ...editForm, subtitle: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Author(s)</label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={editForm.authorName}
                    onChange={(e) => setEditForm({ ...editForm, authorName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Publisher / Imprint</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={editForm.publisher}
                    onChange={(e) => setEditForm({ ...editForm, publisher: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Discipline</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={editForm.discipline}
                    onChange={(e) => setEditForm({ ...editForm, discipline: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Audience Level</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={editForm.audienceLevel}
                    onChange={(e) => setEditForm({ ...editForm, audienceLevel: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Edition</label>
                  <input
                    type="text"
                    maxLength={60}
                    value={editForm.edition}
                    onChange={(e) => setEditForm({ ...editForm, edition: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ISBN</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={editForm.isbn}
                    onChange={(e) => setEditForm({ ...editForm, isbn: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-code border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Citation Style</label>
                  <select
                    value={editForm.citationStyle}
                    onChange={(e) =>
                      setEditForm({ ...editForm, citationStyle: e.target.value as CitationStyle })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    {CITATION_STYLES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Target Word Count
                  </label>
                  <input
                    type="number"
                    min={1000}
                    max={500000}
                    value={editForm.targetWordCount}
                    onChange={(e) =>
                      setEditForm({ ...editForm, targetWordCount: Number(e.target.value) || 40000 })
                    }
                    className="w-full px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Catalog Description / Synopsis
                  </label>
                  <textarea
                    rows={3}
                    maxLength={2000}
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-2">
                    Cover Artwork Edition
                  </label>
                  <div className="flex flex-wrap gap-3">
                    {COVER_IMAGES.map((cov) => {
                      const active = editForm.coverImage === cov.url;
                      return (
                        <button
                          key={cov.id}
                          type="button"
                          onClick={() => setEditForm({ ...editForm, coverImage: cov.url })}
                          className={`flex items-center gap-3 p-2 rounded-lg border transition-colors ${
                            active ? 'border-blue-600 bg-blue-50/40' : 'border-slate-200 bg-white'
                          }`}
                        >
                          <img
                            src={cov.url}
                            alt={cov.label}
                            referrerPolicy="no-referrer"
                            className="w-10 h-14 object-cover rounded border border-slate-200"
                          />
                          <span className="text-xs font-medium text-slate-800">{cov.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
                >
                  {busy ? 'Saving...' : 'Save Book Details'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
