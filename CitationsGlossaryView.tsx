import React, { useMemo, useState } from 'react';
import { BookMarked, Check, Copy, Download, Plus, Sparkles, Trash2 } from 'lucide-react';
import {
  extractCitedKeys,
  formatBibliographyEntry,
  generateCiteKey,
  parseBibtexSnippet,
  sanitizeCiteKey,
} from '../lib/citations';
import { exportBookBibtex } from '../lib/exporters';
import {
  Book,
  Chapter,
  Citation,
  CitationStyle,
  GlossaryTerm,
  SourceType,
} from '../types/book';

interface CitationsGlossaryViewProps {
  book: Book;
  chapters: Chapter[];
  citations: Citation[];
  glossary: GlossaryTerm[];
  highlightedCiteKey?: string | null;
  onChangeCitationStyle: (style: CitationStyle) => Promise<void>;
  onSaveCitation: (cit: Omit<Citation, 'id' | 'ownerId' | 'bookId'>, existingId?: string) => Promise<void>;
  onDeleteCitation: (citationId: string) => Promise<void>;
  onInsertCitationIntoChapter: (citeKey: string) => void;
  onSaveGlossaryTerm: (term: { term: string; definition: string; chapterRef: string }, existingId?: string) => Promise<void>;
  onDeleteGlossaryTerm: (termId: string) => Promise<void>;
}

const STYLES: CitationStyle[] = ['APA', 'MLA', 'Chicago', 'IEEE', 'Harvard'];

const EMPTY_CITATION_FORM = {
  citeKey: '',
  sourceType: 'book' as SourceType,
  authors: '',
  year: '',
  title: '',
  publication: '',
  volume: '',
  issue: '',
  pages: '',
  publisher: '',
  doiOrUrl: '',
  annotation: '',
};

export const CitationsGlossaryView: React.FC<CitationsGlossaryViewProps> = ({
  book,
  chapters,
  citations,
  glossary,
  highlightedCiteKey,
  onChangeCitationStyle,
  onSaveCitation,
  onDeleteCitation,
  onInsertCitationIntoChapter,
  onSaveGlossaryTerm,
  onDeleteGlossaryTerm,
}) => {
  const [subTab, setSubTab] = useState<'citations' | 'glossary'>('citations');
  const [form, setForm] = useState(EMPTY_CITATION_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [rawImport, setRawImport] = useState('');
  const [parsingBusy, setParsingBusy] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Glossary form
  const [termInput, setTermInput] = useState('');
  const [defInput, setDefInput] = useState('');
  const [refInput, setRefInput] = useState('');
  const [editingGlossaryId, setEditingGlossaryId] = useState<string | null>(null);

  const usageCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    const allText = chapters.map((c) => c.content).join('\n');
    const regex = /\[@([a-zA-Z0-9_:\-.]+)\]/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(allText)) !== null) {
      counts[m[1]] = (counts[m[1]] || 0) + 1;
    }
    return counts;
  }, [chapters]);

  const orderedCitedKeys = useMemo(
    () => extractCitedKeys(chapters.map((c) => c.content).join('\n')),
    [chapters],
  );

  const filteredCitations = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = !q
      ? citations
      : citations.filter(
          (c) =>
            c.citeKey.toLowerCase().includes(q) ||
            c.authors.toLowerCase().includes(q) ||
            c.title.toLowerCase().includes(q),
        );
    if (book.citationStyle === 'IEEE') {
      return [...list].sort((a, b) => {
        const ia = orderedCitedKeys.indexOf(a.citeKey);
        const ib = orderedCitedKeys.indexOf(b.citeKey);
        if (ia === -1 && ib === -1) return a.authors.localeCompare(b.authors);
        if (ia === -1) return 1;
        if (ib === -1) return -1;
        return ia - ib;
      });
    }
    return [...list].sort((a, b) => a.authors.localeCompare(b.authors));
  }, [citations, search, book.citationStyle, orderedCitedKeys]);

  const handleSmartImport = async () => {
    if (!rawImport.trim() || parsingBusy) return;
    setParseError(null);

    // First attempt instant local BibTeX parsing
    const localBib = parseBibtexSnippet(rawImport);
    if (localBib) {
      setForm({
        citeKey: localBib.citeKey || '',
        sourceType: localBib.sourceType || 'book',
        authors: localBib.authors || '',
        year: localBib.year || '',
        title: localBib.title || '',
        publication: localBib.publication || '',
        volume: localBib.volume || '',
        issue: localBib.issue || '',
        pages: localBib.pages || '',
        publisher: localBib.publisher || '',
        doiOrUrl: localBib.doiOrUrl || '',
        annotation: '',
      });
      setRawImport('');
      return;
    }

    // Otherwise use Gemini citation parser
    setParsingBusy(true);
    try {
      const res = await fetch('/api/ai/parse-citation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText: rawImport }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not parse citation.');
      const validType: SourceType = ['book', 'article', 'conference', 'web', 'archive', 'dataset'].includes(
        data.sourceType,
      )
        ? data.sourceType
        : 'article';
      setForm({
        citeKey: sanitizeCiteKey(data.citeKey || generateCiteKey(data.authors || '', data.year || '', data.title || '')),
        sourceType: validType,
        authors: data.authors || '',
        year: data.year || '',
        title: data.title || '',
        publication: data.publication || '',
        volume: data.volume || '',
        issue: data.issue || '',
        pages: data.pages || '',
        publisher: data.publisher || '',
        doiOrUrl: data.doiOrUrl || '',
        annotation: '',
      });
      setRawImport('');
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse reference.');
    } finally {
      setParsingBusy(false);
    }
  };

  const handleCitationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.authors.trim() || !form.title.trim()) return;
    const finalKey = sanitizeCiteKey(
      form.citeKey.trim() || generateCiteKey(form.authors, form.year, form.title),
    );
    await onSaveCitation({ ...form, citeKey: finalKey }, editingId || undefined);
    setForm(EMPTY_CITATION_FORM);
    setEditingId(null);
  };

  const handleGlossarySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termInput.trim() || !defInput.trim()) return;
    await onSaveGlossaryTerm(
      {
        term: termInput.trim(),
        definition: defInput.trim(),
        chapterRef: refInput.trim(),
      },
      editingGlossaryId || undefined,
    );
    setTermInput('');
    setDefInput('');
    setRefInput('');
    setEditingGlossaryId(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-slate-900">
            Citations & Book Glossary
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage references for <span className="font-medium text-slate-900">{book.title}</span>, switch formatting styles globally, or compile key glossary terms.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setSubTab('citations')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                subTab === 'citations'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              References ({citations.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('glossary')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                subTab === 'glossary'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Glossary ({glossary.length})
            </button>
          </div>
        </div>
      </div>

      {subTab === 'citations' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Add / Import Source */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Smart BibTeX & Reference Importer
                </h2>
                <Sparkles className="w-4 h-4 text-blue-700" />
              </div>
              <p className="text-xs text-slate-500">
                Paste a BibTeX entry (<code className="font-code">@article&#123;...&#125;</code>) or any raw citation string to auto-fill the form.
              </p>
              <textarea
                rows={3}
                value={rawImport}
                onChange={(e) => setRawImport(e.target.value)}
                placeholder="Paste BibTeX or raw reference text..."
                className="w-full p-2.5 text-xs font-code border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
              {parseError && <p className="text-xs text-red-600">{parseError}</p>}
              <button
                type="button"
                disabled={parsingBusy || !rawImport.trim()}
                onClick={handleSmartImport}
                className="w-full py-2 px-3 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 disabled:opacity-50 rounded-md transition-colors"
              >
                {parsingBusy ? 'Parsing Reference...' : 'Parse into Fields'}
              </button>
            </div>

            <form
              onSubmit={handleCitationSubmit}
              className="bg-white border border-slate-200 rounded-lg p-5 space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  {editingId ? 'Edit Source' : 'Add New Citation'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setForm(EMPTY_CITATION_FORM);
                    }}
                    className="text-xs text-slate-500 hover:text-slate-900"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Source Type
                  </label>
                  <select
                    value={form.sourceType}
                    onChange={(e) =>
                      setForm({ ...form, sourceType: e.target.value as SourceType })
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="book">Book / Monograph</option>
                    <option value="article">Journal Article</option>
                    <option value="conference">Conference Paper</option>
                    <option value="web">Web / Technical Report</option>
                    <option value="archive">Primary Archive</option>
                    <option value="dataset">Dataset</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Cite Key (auto if blank)
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={form.citeKey}
                    onChange={(e) => setForm({ ...form, citeKey: e.target.value })}
                    placeholder="smith2024methods"
                    className="w-full px-2.5 py-1.5 text-xs font-code border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Author(s) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={500}
                    value={form.authors}
                    onChange={(e) => setForm({ ...form, authors: e.target.value })}
                    placeholder="Knuth, Donald E."
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Year</label>
                  <input
                    type="text"
                    maxLength={20}
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: e.target.value })}
                    placeholder="2024"
                    className="w-full px-2.5 py-1.5 text-xs tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  maxLength={400}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Title of paper, book, or archival record"
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Journal / Proceedings
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={form.publication}
                    onChange={(e) => setForm({ ...form, publication: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Publisher
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    value={form.publisher}
                    onChange={(e) => setForm({ ...form, publisher: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Volume</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={form.volume}
                    onChange={(e) => setForm({ ...form, volume: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Issue</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={form.issue}
                    onChange={(e) => setForm({ ...form, issue: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Pages</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={form.pages}
                    onChange={(e) => setForm({ ...form, pages: e.target.value })}
                    placeholder="12-28"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">DOI / URL</label>
                <input
                  type="text"
                  maxLength={500}
                  value={form.doiOrUrl}
                  onChange={(e) => setForm({ ...form, doiOrUrl: e.target.value })}
                  placeholder="https://doi.org/..."
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Research Annotation
                </label>
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={form.annotation}
                  onChange={(e) => setForm({ ...form, annotation: e.target.value })}
                  placeholder="Optional note on why this source supports your chapter..."
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                {editingId ? 'Save Changes' : 'Add to Book Bibliography'}
              </button>
            </form>
          </div>

          {/* Right Column: Live Formatted Bibliography */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {STYLES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onChangeCitationStyle(st)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      book.citationStyle === st
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search sources..."
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-md w-44"
                />
                <button
                  type="button"
                  onClick={() => exportBookBibtex(book, citations)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export .bib
                </button>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {filteredCitations.map((cit, idx) => {
                const formatted = formatBibliographyEntry(cit, book.citationStyle, idx);
                const count = usageCounts[cit.citeKey] || 0;
                const isHighlighted = highlightedCiteKey === cit.citeKey;
                return (
                  <div
                    key={cit.id}
                    className={`p-4 transition-colors ${
                      isHighlighted ? 'bg-blue-50/60' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-code font-medium text-blue-800">@{cit.citeKey}</span>
                        <span aria-hidden="true">·</span>
                        <span>{cit.sourceType}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {count === 0 ? 'Uncited in chapters' : `Cited ${count}×`}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onInsertCitationIntoChapter(cit.citeKey)}
                          className="px-2.5 py-1 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded"
                        >
                          Cite in Chapter
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(formatted);
                            setCopiedId(cit.id);
                            setTimeout(() => setCopiedId(null), 1500);
                          }}
                          className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100"
                          title="Copy formatted reference"
                        >
                          {copiedId === cit.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(cit.id);
                            setForm({
                              citeKey: cit.citeKey,
                              sourceType: cit.sourceType,
                              authors: cit.authors,
                              year: cit.year,
                              title: cit.title,
                              publication: cit.publication,
                              volume: cit.volume,
                              issue: cit.issue,
                              pages: cit.pages,
                              publisher: cit.publisher,
                              doiOrUrl: cit.doiOrUrl,
                              annotation: cit.annotation,
                            });
                          }}
                          className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCitation(cit.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600"
                          title="Delete source"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-slate-800 leading-relaxed">{formatted}</p>
                    {cit.annotation && (
                      <p className="text-xs text-slate-500 mt-1.5 italic">{cit.annotation}</p>
                    )}
                  </div>
                );
              })}

              {filteredCitations.length === 0 && (
                <div className="p-10 text-center text-sm text-slate-500">
                  No citations match your search. Add a source on the left or import BibTeX.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleGlossarySubmit}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-3.5"
          >
            <div className="flex items-center gap-2">
              <BookMarked className="w-4 h-4 text-blue-700" />
              <h2 className="text-sm font-semibold text-slate-900">
                {editingGlossaryId ? 'Edit Glossary Entry' : 'Add Glossary Term'}
              </h2>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Term *</label>
              <input
                type="text"
                required
                maxLength={150}
                value={termInput}
                onChange={(e) => setTermInput(e.target.value)}
                placeholder="e.g., Loop Invariant"
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Definition *</label>
              <textarea
                rows={4}
                required
                maxLength={2000}
                value={defInput}
                onChange={(e) => setDefInput(e.target.value)}
                placeholder="Clear, concise student-facing definition..."
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Chapter Reference
              </label>
              <input
                type="text"
                maxLength={150}
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
                placeholder="Chapter 2"
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2 px-4 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
              >
                {editingGlossaryId ? 'Update Term' : 'Save to Glossary'}
              </button>
              {editingGlossaryId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingGlossaryId(null);
                    setTermInput('');
                    setDefInput('');
                    setRefInput('');
                  }}
                  className="px-3 py-2 text-xs text-slate-600 bg-slate-100 rounded-md"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {glossary.map((entry) => (
              <div key={entry.id} className="p-4 flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-baseline gap-2">
                    <h3 className="font-editorial text-base font-semibold text-slate-900">
                      {entry.term}
                    </h3>
                    {entry.chapterRef && (
                      <span className="text-xs text-slate-500">· {entry.chapterRef}</span>
                    )}
                  </div>
                  <p className="text-sm text-slate-700 mt-1 leading-relaxed">{entry.definition}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingGlossaryId(entry.id);
                      setTermInput(entry.term);
                      setDefInput(entry.definition);
                      setRefInput(entry.chapterRef);
                    }}
                    className="text-xs text-slate-600 hover:text-slate-900"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteGlossaryTerm(entry.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {glossary.length === 0 && (
              <div className="p-10 text-center text-sm text-slate-500">
                Your textbook glossary is empty. Add terms manually or extract them with AI from any chapter.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
