import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ChevronRight,
  Columns2,
  Eye,
  FilePlus2,
  Maximize2,
  Minimize2,
  PenLine,
  Plus,
  Quote,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  BLOOMS_TAXONOMY,
  FRONT_BACK_MATTER_TEMPLATES,
  PEDAGOGICAL_BLOCKS,
} from '../data/templates';
import {
  extractCitedKeys,
  formatBibliographyEntry,
} from '../lib/citations';
import { renderTextbookMarkdown } from '../lib/markdownRenderer';
import {
  AiChapterOutline,
  Book,
  Chapter,
  ChapterStatus,
  Citation,
  GlossaryTerm,
  MatterType,
} from '../types/book';

interface ManuscriptWorkspaceProps {
  book: Book;
  chapters: Chapter[];
  activeChapterId: string;
  onSelectChapter: (id: string) => void;
  onUpdateChapter: (chapter: Chapter) => void;
  onCreateChapter: (
    matterType: MatterType,
    title: string,
    subtitle: string,
    content?: string,
    learningObjectives?: string[],
    targetWords?: number,
  ) => Promise<Chapter | null>;
  onDeleteChapter: (chapterId: string) => Promise<void>;
  onMoveChapter: (chapterId: string, direction: 'up' | 'down') => Promise<void>;
  citations: Citation[];
  onOpenBookModal: () => void;
  onJumpToCitations: (highlightCiteKey?: string) => void;
  onAddGlossaryTerms: (terms: Array<{ term: string; definition: string; chapterRef: string }>) => Promise<void>;
  pendingInsertSnippet: string | null;
  onConsumeInsertSnippet: () => void;
}

type ViewMode = 'write' | 'split' | 'preview';
type DrawerTab = 'materials' | 'cite' | 'ai' | 'notes';

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

const STATUS_LABELS: Record<ChapterStatus, string> = {
  outline: 'Outline',
  drafting: 'Drafting',
  review: 'Review',
  final: 'Final',
};

export const ManuscriptWorkspace: React.FC<ManuscriptWorkspaceProps> = ({
  book,
  chapters,
  activeChapterId,
  onSelectChapter,
  onUpdateChapter,
  onCreateChapter,
  onDeleteChapter,
  onMoveChapter,
  citations,
  onOpenBookModal,
  onJumpToCitations,
  onAddGlossaryTerms,
  pendingInsertSnippet,
  onConsumeInsertSnippet,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('materials');
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [focusMode, setFocusMode] = useState(false);
  const [showBlockMenu, setShowBlockMenu] = useState(false);
  const [showMatterMenu, setShowMatterMenu] = useState(false);
  const [citeSearch, setCiteSearch] = useState('');
  const [newObjective, setNewObjective] = useState('');

  // In-context AI state
  const [aiTopicHint, setAiTopicHint] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiChapterOutline, setAiChapterOutline] = useState<AiChapterOutline | null>(null);
  const [aiGlossaryDrafts, setAiGlossaryDrafts] = useState<Array<{ term: string; definition: string }>>([]);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeChapter =
    chapters.find((c) => c.id === activeChapterId) || chapters[0] || null;

  React.useEffect(() => {
    if (pendingInsertSnippet && activeChapter) {
      insertAtCursor(pendingInsertSnippet);
      onConsumeInsertSnippet();
    }
  }, [pendingInsertSnippet]);

  const totalBookWords = useMemo(
    () => chapters.reduce((acc, ch) => acc + countWords(ch.content), 0),
    [chapters],
  );

  const chapterWords = activeChapter ? countWords(activeChapter.content) : 0;
  const readingMinutes = Math.max(1, Math.ceil(chapterWords / 220));

  const chapterCitedKeys = useMemo(
    () => (activeChapter ? extractCitedKeys(activeChapter.content) : []),
    [activeChapter?.content],
  );

  const chapterCitations = useMemo(() => {
    if (book.citationStyle === 'IEEE') {
      return chapterCitedKeys
        .map((k) => citations.find((c) => c.citeKey === k))
        .filter((c): c is Citation => Boolean(c));
    }
    return citations
      .filter((c) => chapterCitedKeys.includes(c.citeKey))
      .sort((a, b) => a.authors.localeCompare(b.authors));
  }, [citations, chapterCitedKeys, book.citationStyle]);

  const insertAtCursor = (snippet: string) => {
    if (!activeChapter) return;
    const el = textareaRef.current;
    const current = activeChapter.content;
    if (!el) {
      const next = current ? `${current}\n\n${snippet}` : snippet;
      onUpdateChapter({ ...activeChapter, content: next });
      return;
    }
    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const needsLeadingNewline = start > 0 && current[start - 1] !== '\n' && snippet.startsWith(':::');
    const pad = needsLeadingNewline ? '\n\n' : '';
    const next = current.slice(0, start) + pad + snippet + current.slice(end);
    onUpdateChapter({ ...activeChapter, content: next });
    setTimeout(() => {
      el.focus();
      const pos = start + pad.length + snippet.length;
      el.setSelectionRange(pos, pos);
    }, 10);
  };

  const wrapSelection = (before: string, after: string, placeholder: string) => {
    if (!activeChapter) return;
    const el = textareaRef.current;
    const current = activeChapter.content;
    if (!el) {
      insertAtCursor(`${before}${placeholder}${after}`);
      return;
    }
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const selected = current.slice(start, end) || placeholder;
    const next = current.slice(0, start) + before + selected + after + current.slice(end);
    onUpdateChapter({ ...activeChapter, content: next });
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    }, 10);
  };

  const handleGenerateChapterOutline = async () => {
    if (!activeChapter || aiBusy) return;
    setAiBusy(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/outline-chapter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookTitle: book.title,
          discipline: book.discipline,
          audienceLevel: book.audienceLevel,
          chapterTitle: activeChapter.title,
          chapterTopic: aiTopicHint || activeChapter.subtitle,
          depth: 'Standard Academic',
          includeExamples: true,
          includeExercises: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Outline generation failed.');
      setAiChapterOutline(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI service.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleApplyOutlineToChapter = () => {
    if (!activeChapter || !aiChapterOutline) return;
    const objBlock =
      aiChapterOutline.learningObjectives?.length > 0
        ? `:::objectives[Learning Objectives]\nBy the end of this chapter, you will be able to:\n${aiChapterOutline.learningObjectives
            .map((o) => `- ${o}`)
            .join('\n')}\n:::\n\n`
        : '';

    const sectionBlocks = (aiChapterOutline.sections || [])
      .map((sec, idx) => {
        const blockTag =
          sec.pedagogicalBlock && sec.pedagogicalBlock !== 'none'
            ? `\n\n:::${sec.pedagogicalBlock}[${sec.heading} — Highlight]\nDraft this ${sec.pedagogicalBlock} element here.\n:::`
            : '';
        const bullets = (sec.keyPoints || []).map((kp) => `- ${kp}`).join('\n');
        return `## ${idx + 1}. ${sec.heading}\n\n${sec.summary}\n\n${bullets}${blockTag}`;
      })
      .join('\n\n');

    const figBlock =
      aiChapterOutline.suggestedFigures?.length > 0
        ? `\n\n:::figure[Planned Chapter Figures]\n${aiChapterOutline.suggestedFigures
            .map((f, idx) => `- **Figure ${idx + 1}:** ${f}`)
            .join('\n')}\n:::`
        : '';

    const quizBlock =
      aiChapterOutline.reviewQuestions?.length > 0
        ? `\n\n:::quiz[Chapter Review Questions]\n${aiChapterOutline.reviewQuestions
            .map((q, idx) => `${idx + 1}. ${q}`)
            .join('\n')}\n:::`
        : '';

    const scaffold = `${objBlock}${sectionBlocks}${figBlock}${quizBlock}`;
    const updatedContent = activeChapter.content.trim()
      ? `${activeChapter.content}\n\n${scaffold}`
      : scaffold;

    onUpdateChapter({
      ...activeChapter,
      subtitle: activeChapter.subtitle || aiChapterOutline.subtitle || '',
      learningObjectives:
        aiChapterOutline.learningObjectives?.slice(0, 12) || activeChapter.learningObjectives,
      content: updatedContent,
    });
  };

  const handleGenerateMaterial = async (
    materialType: 'worked-example' | 'quiz-bank' | 'case-study' | 'expand-section' | 'summary' | 'glossary-terms',
  ) => {
    if (!activeChapter || aiBusy) return;
    setAiBusy(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/generate-material', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          materialType,
          bookTitle: book.title,
          discipline: book.discipline,
          audienceLevel: book.audienceLevel,
          chapterTitle: activeChapter.title,
          contextText: activeChapter.content.slice(0, 3500),
          promptHint: aiTopicHint,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Material generation failed.');
      if (materialType === 'glossary-terms') {
        setAiGlossaryDrafts(data.glossarySuggestions || []);
      } else if (data.markdown) {
        insertAtCursor(data.markdown);
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate material.');
    } finally {
      setAiBusy(false);
    }
  };

  const filteredCitations = useMemo(() => {
    const q = citeSearch.trim().toLowerCase();
    if (!q) return citations;
    return citations.filter(
      (c) =>
        c.citeKey.toLowerCase().includes(q) ||
        c.authors.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q),
    );
  }, [citations, citeSearch]);

  const frontChapters = chapters.filter((c) => c.matterType === 'front');
  const bodyChapters = chapters.filter((c) => c.matterType === 'body');
  const backChapters = chapters.filter((c) => c.matterType === 'back');

  const renderChapterGroup = (label: string, list: Chapter[]) => {
    if (list.length === 0) return null;
    return (
      <div className="mb-4">
        <div className="px-3 mb-1.5 text-xs font-semibold text-slate-500">{label}</div>
        <div className="space-y-0.5">
          {list.map((ch) => {
            const isSelected = activeChapter?.id === ch.id;
            const words = countWords(ch.content);
            return (
              <div
                key={ch.id}
                className={`group flex items-center justify-between gap-1 px-2.5 py-2 rounded-md text-left transition-colors ${
                  isSelected
                    ? 'bg-blue-50 text-blue-950 border border-blue-200'
                    : 'hover:bg-slate-100 text-slate-700 border border-transparent'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectChapter(ch.id)}
                  className="flex-1 min-w-0 text-left"
                >
                  <div className="text-xs font-medium truncate">{ch.title}</div>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    <span>{words.toLocaleString()} words</span>
                    <span aria-hidden="true">·</span>
                    <span>{STATUS_LABELS[ch.status]}</span>
                  </div>
                </button>
                <div className="hidden group-hover:flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => onMoveChapter(ch.id, 'up')}
                    title="Move up"
                    className="p-1 text-slate-400 hover:text-slate-700"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMoveChapter(ch.id, 'down')}
                    title="Move down"
                    className="p-1 text-slate-400 hover:text-slate-700"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  {chapters.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteChapter(ch.id)}
                      title="Delete section"
                      className="p-1 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-[calc(100vh-57px)] overflow-hidden bg-slate-50">
      {/* Left Rail: Book Structure Navigator */}
      {!focusMode && (
        <aside className="w-64 lg:w-72 shrink-0 bg-white border-r border-slate-200 flex flex-col">
          <div className="p-4 border-b border-slate-200">
            <button
              type="button"
              onClick={onOpenBookModal}
              className="w-full text-left group flex items-start justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-medium text-blue-700 truncate">
                  {book.discipline || 'Textbook Manuscript'}
                </div>
                <h2 className="font-editorial text-sm font-semibold text-slate-900 leading-snug line-clamp-2 group-hover:text-blue-700 transition-colors mt-0.5">
                  {book.title}
                </h2>
              </div>
              <BookOpen className="w-4 h-4 text-slate-400 group-hover:text-blue-700 shrink-0 mt-0.5" />
            </button>

            <div className="mt-3">
              <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums mb-1">
                <span>{totalBookWords.toLocaleString()} words written</span>
                <span>{Math.min(100, Math.round((totalBookWords / Math.max(1, book.targetWordCount)) * 100))}%</span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-700 rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, Math.round((totalBookWords / Math.max(1, book.targetWordCount)) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto studio-scroll p-2.5">
            {renderChapterGroup('Front Matter', frontChapters)}
            {renderChapterGroup('Chapters', bodyChapters)}
            {renderChapterGroup('Back Matter', backChapters)}
          </div>

          <div className="p-3 border-t border-slate-200 space-y-2 relative">
            <button
              type="button"
              onClick={() =>
                onCreateChapter(
                  'body',
                  `Chapter ${bodyChapters.length + 1}: Untitled Chapter`,
                  'Chapter focus and core questions',
                  `:::objectives[Learning Objectives]\n- **Define** key terms for this chapter.\n- **Apply** the core framework to an illustrative case.\n:::\n\n## ${bodyChapters.length + 1}.1 Introduction\n\nBegin drafting here.`,
                  ['Define key terms for this chapter'],
                  3500,
                )
              }
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Chapter
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowMatterMenu((v) => !v)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                Add Front / Back Matter
              </button>
              {showMatterMenu && (
                <div className="absolute bottom-full left-0 right-0 mb-1.5 bg-white border border-slate-200 rounded-lg shadow-lg p-1.5 z-30">
                  {FRONT_BACK_MATTER_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        setShowMatterMenu(false);
                        onCreateChapter(tpl.matterType, tpl.title, tpl.subtitle, tpl.content, [], 1200);
                      }}
                      className="w-full text-left px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-100 rounded flex items-center justify-between"
                    >
                      <span className="truncate">{tpl.title}</span>
                      <span className="text-[11px] text-slate-400 shrink-0 ml-2">
                        {tpl.matterType === 'front' ? 'Front' : 'Back'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>
      )}

      {/* Center Manuscript Area */}
      <main className="flex-1 min-w-0 flex flex-col bg-slate-50">
        {activeChapter ? (
          <>
            {/* Chapter Header & Mode Bar */}
            <div className="bg-white border-b border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-4">
              <div className="flex-1 min-w-[240px]">
                <input
                  type="text"
                  maxLength={200}
                  value={activeChapter.title}
                  onChange={(e) => onUpdateChapter({ ...activeChapter, title: e.target.value })}
                  className="w-full font-editorial text-lg font-semibold text-slate-900 bg-transparent focus:outline-none focus:bg-slate-50 rounded px-1 -ml-1"
                  aria-label="Chapter Title"
                />
                <input
                  type="text"
                  maxLength={300}
                  value={activeChapter.subtitle}
                  onChange={(e) => onUpdateChapter({ ...activeChapter, subtitle: e.target.value })}
                  placeholder="Add chapter subtitle or focus..."
                  className="w-full text-xs text-slate-500 bg-transparent focus:outline-none focus:bg-slate-50 rounded px-1 -ml-1 mt-0.5"
                  aria-label="Chapter Subtitle"
                />
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs text-slate-500 tabular-nums hidden sm:inline">
                  {chapterWords.toLocaleString()} words · {readingMinutes} min read
                </span>

                <select
                  value={activeChapter.status}
                  onChange={(e) =>
                    onUpdateChapter({ ...activeChapter, status: e.target.value as ChapterStatus })
                  }
                  aria-label="Chapter Status"
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md focus:outline-none"
                >
                  <option value="outline">Outline</option>
                  <option value="drafting">Drafting</option>
                  <option value="review">Review</option>
                  <option value="final">Final</option>
                </select>

                <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-md border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setViewMode('write')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      viewMode === 'write'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <PenLine className="w-3 h-3" />
                    Write
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('split')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      viewMode === 'split'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Columns2 className="w-3 h-3" />
                    Split
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('preview')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      viewMode === 'preview'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    Typeset
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setFocusMode((f) => !f)}
                  title={focusMode ? 'Exit focus mode' : 'Focus mode'}
                  className="p-1.5 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-md bg-white"
                >
                  {focusMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Formatting & Material Toolbar */}
            {viewMode !== 'preview' && (
              <div className="bg-white border-b border-slate-200 px-5 py-2 flex flex-wrap items-center gap-1.5 relative">
                <button
                  type="button"
                  onClick={() => insertAtCursor('\n## Section Heading\n')}
                  className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded"
                >
                  H2
                </button>
                <button
                  type="button"
                  onClick={() => insertAtCursor('\n### Subsection\n')}
                  className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded"
                >
                  H3
                </button>
                <button
                  type="button"
                  onClick={() => wrapSelection('**', '**', 'bold term')}
                  className="px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded"
                >
                  Bold
                </button>
                <button
                  type="button"
                  onClick={() => wrapSelection('*', '*', 'emphasis')}
                  className="px-2.5 py-1 text-xs italic text-slate-700 hover:bg-slate-100 rounded"
                >
                  Italic
                </button>
                <button
                  type="button"
                  onClick={() => insertAtCursor('\n> Quoted primary source or epigraph.\n')}
                  className="px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100 rounded"
                >
                  Quote
                </button>
                <button
                  type="button"
                  onClick={() => wrapSelection('$', '$', 'x_0 + \\Delta x')}
                  className="px-2.5 py-1 text-xs font-code text-slate-700 hover:bg-slate-100 rounded"
                >
                  $Math$
                </button>

                <span className="h-4 w-px bg-slate-200 mx-1" aria-hidden="true" />

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowBlockMenu((b) => !b)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Insert Textbook Block
                  </button>

                  {showBlockMenu && (
                    <div className="absolute left-0 top-full mt-1.5 w-80 bg-white border border-slate-200 rounded-lg shadow-xl p-2 z-40 max-h-96 overflow-y-auto studio-scroll">
                      {PEDAGOGICAL_BLOCKS.map((blk) => (
                        <button
                          key={blk.id}
                          type="button"
                          onClick={() => {
                            setShowBlockMenu(false);
                            insertAtCursor(blk.snippet);
                          }}
                          className="w-full text-left px-3 py-2 rounded-md hover:bg-slate-100 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900">{blk.label}</span>
                            <span className="text-[11px] text-slate-400">{blk.category}</span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5">{blk.description}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(true);
                    setDrawerTab('cite');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 rounded whitespace-nowrap"
                >
                  <Quote className="w-3 h-3" />
                  Insert Citation ({book.citationStyle})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(true);
                    setDrawerTab('ai');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 rounded whitespace-nowrap"
                >
                  <Sparkles className="w-3 h-3 text-blue-700" />
                  AI Outline & Assist
                </button>

                {!drawerOpen && !focusMode && (
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 text-xs text-slate-600 hover:text-slate-900"
                  >
                    Open Tools
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* Split / Editor / Typeset Panes */}
            <div className="flex-1 min-h-0 flex">
              {viewMode !== 'preview' && (
                <div
                  className={`${
                    viewMode === 'split' ? 'w-1/2 border-r border-slate-200' : 'w-full'
                  } h-full bg-white flex flex-col`}
                >
                  <textarea
                    ref={textareaRef}
                    value={activeChapter.content}
                    onChange={(e) =>
                      onUpdateChapter({ ...activeChapter, content: e.target.value })
                    }
                    placeholder="Write your chapter prose here, or insert textbook blocks, formulas, and [@citations] from the toolbar..."
                    className="flex-1 w-full p-6 lg:p-8 text-[15px] leading-[1.75] text-slate-800 font-ui resize-none focus:outline-none studio-scroll"
                  />
                </div>
              )}

              {viewMode !== 'write' && (
                <div
                  className={`${
                    viewMode === 'split' ? 'w-1/2' : 'w-full'
                  } h-full overflow-y-auto studio-scroll bg-slate-100/70 p-6 lg:p-10`}
                >
                  <article className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-lg px-8 py-10 lg:px-12 lg:py-14">
                    <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-200 pb-3 mb-8">
                      <span className="truncate">{book.title}</span>
                      <span className="shrink-0 ml-4">{book.edition}</span>
                    </div>

                    <header className="mb-8">
                      <div className="text-xs font-medium text-blue-700 mb-2">
                        {activeChapter.matterType === 'front'
                          ? 'Front Matter'
                          : activeChapter.matterType === 'back'
                            ? 'Back Matter'
                            : 'Textbook Chapter'}
                      </div>
                      <h1 className="font-editorial text-3xl font-semibold text-slate-900 leading-tight text-balance">
                        {activeChapter.title}
                      </h1>
                      {activeChapter.subtitle && (
                        <p className="font-editorial text-base text-slate-600 italic mt-2">
                          {activeChapter.subtitle}
                        </p>
                      )}
                    </header>

                    <div>
                      {renderTextbookMarkdown(activeChapter.content, {
                        citations,
                        citationStyle: book.citationStyle,
                        orderedCiteKeys: chapterCitedKeys,
                        onCitationClick: (key) => onJumpToCitations(key),
                      })}
                    </div>

                    {chapterCitations.length > 0 && (
                      <section className="mt-12 pt-6 border-t border-slate-200">
                        <h3 className="font-editorial text-lg font-semibold text-slate-900 mb-3">
                          Chapter References ({book.citationStyle})
                        </h3>
                        <ol className="space-y-2 text-xs leading-relaxed text-slate-700">
                          {chapterCitations.map((cit, idx) => (
                            <li key={cit.id}>
                              {formatBibliographyEntry(cit, book.citationStyle, idx)}
                            </li>
                          ))}
                        </ol>
                      </section>
                    )}
                  </article>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center p-8 text-center">
            <div>
              <p className="text-sm text-slate-600 mb-3">This textbook has no chapters yet.</p>
              <button
                type="button"
                onClick={() =>
                  onCreateChapter('body', 'Chapter 1: Introduction', 'Opening concepts')
                }
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md"
              >
                Create Chapter 1
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Right Context Drawer */}
      {drawerOpen && !focusMode && activeChapter && (
        <aside className="w-80 lg:w-[340px] shrink-0 bg-white border-l border-slate-200 flex flex-col">
          <div className="px-3 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-md">
              {(
                [
                  ['materials', 'Materials'],
                  ['cite', 'Cite'],
                  ['ai', 'AI'],
                  ['notes', 'Notes'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDrawerTab(id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    drawerTab === id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              title="Collapse drawer"
              className="text-xs text-slate-400 hover:text-slate-700 px-1.5 py-1"
            >
              Hide
            </button>
          </div>

          <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-5">
            {drawerTab === 'materials' && (
              <>
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">
                    Chapter Learning Objectives
                  </h3>
                  <div className="space-y-1.5 mb-2">
                    {activeChapter.learningObjectives.map((obj, idx) => (
                      <div
                        key={idx}
                        className="flex items-start justify-between gap-2 p-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700"
                      >
                        <span className="leading-snug">{obj}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = activeChapter.learningObjectives.filter(
                              (_, i) => i !== idx,
                            );
                            onUpdateChapter({ ...activeChapter, learningObjectives: next });
                          }}
                          className="text-slate-400 hover:text-red-600 shrink-0"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      maxLength={400}
                      value={newObjective}
                      onChange={(e) => setNewObjective(e.target.value)}
                      placeholder="Add objective..."
                      className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newObjective.trim()) return;
                        onUpdateChapter({
                          ...activeChapter,
                          learningObjectives: [
                            ...activeChapter.learningObjectives.slice(0, 11),
                            newObjective.trim(),
                          ],
                        });
                        setNewObjective('');
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium text-white bg-blue-700 rounded hover:bg-blue-800"
                    >
                      Add
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200">
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">
                    Quick Pedagogical Blocks
                  </h3>
                  <div className="grid grid-cols-1 gap-1.5">
                    {PEDAGOGICAL_BLOCKS.slice(0, 8).map((blk) => (
                      <button
                        key={blk.id}
                        type="button"
                        onClick={() => insertAtCursor(blk.snippet)}
                        className="text-left px-3 py-2 rounded border border-slate-200 hover:border-blue-400 hover:bg-blue-50/30 transition-colors"
                      >
                        <div className="text-xs font-medium text-slate-900">{blk.label}</div>
                        <div className="text-[11px] text-slate-500 truncate">{blk.description}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200">
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">
                    Bloom’s Taxonomy Action Verbs
                  </h3>
                  <div className="space-y-2.5">
                    {BLOOMS_TAXONOMY.map((tier) => (
                      <div key={tier.level} className="text-xs">
                        <div className="font-medium text-slate-800">{tier.level}</div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {tier.verbs.map((verb) => (
                            <button
                              key={verb}
                              type="button"
                              onClick={() => insertAtCursor(`**${verb}** `)}
                              className="px-2 py-0.5 text-[11px] bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-900 rounded transition-colors"
                            >
                              {verb}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {drawerTab === 'cite' && (
              <>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-900">
                    Book Sources ({citations.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => onJumpToCitations()}
                    className="text-xs font-medium text-blue-700 hover:underline"
                  >
                    Manage All
                  </button>
                </div>
                <input
                  type="text"
                  value={citeSearch}
                  onChange={(e) => setCiteSearch(e.target.value)}
                  placeholder="Filter by author, title, or key..."
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
                <div className="space-y-2">
                  {filteredCitations.map((cit) => (
                    <div
                      key={cit.id}
                      className="p-3 rounded-md border border-slate-200 bg-slate-50/70 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-code text-[11px] text-blue-800 font-medium truncate">
                          @{cit.citeKey}
                        </span>
                        <button
                          type="button"
                          onClick={() => insertAtCursor(`[@${cit.citeKey}]`)}
                          className="px-2.5 py-1 text-[11px] font-medium text-white bg-blue-700 hover:bg-blue-800 rounded shrink-0"
                        >
                          Insert
                        </button>
                      </div>
                      <div className="text-xs font-medium text-slate-900 line-clamp-2">
                        {cit.title}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {cit.authors} · {cit.year}
                      </div>
                    </div>
                  ))}
                  {filteredCitations.length === 0 && (
                    <p className="text-xs text-slate-500 py-4 text-center">
                      No matching citations. Add sources in the Citations tab.
                    </p>
                  )}
                </div>
              </>
            )}

            {drawerTab === 'ai' && (
              <>
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-1">
                    AI Chapter Outliner & Writing Partner
                  </h3>
                  <p className="text-xs text-slate-500 mb-3">
                    Generate a structured outline or drop ready-to-edit pedagogical materials into this chapter.
                  </p>
                  <textarea
                    rows={2}
                    value={aiTopicHint}
                    onChange={(e) => setAiTopicHint(e.target.value)}
                    placeholder="Optional focus (e.g., Emphasize dimensional analysis and real civil engineering bridges)..."
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>

                {aiError && (
                  <div className="p-2.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
                    {aiError}
                  </div>
                )}

                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={aiBusy}
                    onClick={handleGenerateChapterOutline}
                    className="w-full px-3 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md transition-colors"
                  >
                    {aiBusy ? 'Generating...' : 'Outline This Chapter with AI'}
                  </button>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={aiBusy}
                      onClick={() => handleGenerateMaterial('expand-section')}
                      className="px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-md text-left"
                    >
                      + Draft Section
                    </button>
                    <button
                      type="button"
                      disabled={aiBusy}
                      onClick={() => handleGenerateMaterial('worked-example')}
                      className="px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-md text-left"
                    >
                      + Worked Example
                    </button>
                    <button
                      type="button"
                      disabled={aiBusy}
                      onClick={() => handleGenerateMaterial('case-study')}
                      className="px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-md text-left"
                    >
                      + Case Study
                    </button>
                    <button
                      type="button"
                      disabled={aiBusy}
                      onClick={() => handleGenerateMaterial('quiz-bank')}
                      className="px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-md text-left"
                    >
                      + Review Quiz
                    </button>
                    <button
                      type="button"
                      disabled={aiBusy}
                      onClick={() => handleGenerateMaterial('summary')}
                      className="px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-md text-left"
                    >
                      + Chapter Recap
                    </button>
                    <button
                      type="button"
                      disabled={aiBusy}
                      onClick={() => handleGenerateMaterial('glossary-terms')}
                      className="px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-md text-left"
                    >
                      + Glossary Terms
                    </button>
                  </div>
                </div>

                {aiChapterOutline && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        Generated Outline ({aiChapterOutline.sections?.length || 0} sections)
                      </span>
                      <button
                        type="button"
                        onClick={handleApplyOutlineToChapter}
                        className="px-2.5 py-1 text-[11px] font-medium text-white bg-blue-700 hover:bg-blue-800 rounded"
                      >
                        Insert into Chapter
                      </button>
                    </div>
                    <div className="space-y-2 max-h-60 overflow-y-auto studio-scroll">
                      {(aiChapterOutline.sections || []).map((sec, idx) => (
                        <div key={idx} className="text-xs border-b border-slate-200 pb-2 last:border-0">
                          <div className="font-medium text-slate-900">
                            {idx + 1}. {sec.heading}
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5">{sec.summary}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {aiGlossaryDrafts.length > 0 && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        Suggested Glossary Terms ({aiGlossaryDrafts.length})
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await onAddGlossaryTerms(
                            aiGlossaryDrafts.map((g) => ({
                              ...g,
                              chapterRef: activeChapter.title,
                            })),
                          );
                          setAiGlossaryDrafts([]);
                        }}
                        className="px-2.5 py-1 text-[11px] font-medium text-white bg-blue-700 rounded"
                      >
                        Save All to Glossary
                      </button>
                    </div>
                    {aiGlossaryDrafts.map((item, idx) => (
                      <div key={idx} className="text-[11px] text-slate-700">
                        <strong>{item.term}:</strong> {item.definition}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {drawerTab === 'notes' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-1">
                    Author Research Notes
                  </h3>
                  <p className="text-[11px] text-slate-500 mb-2">
                    Private chapter notes and editorial reminders (excluded from final book export).
                  </p>
                  <textarea
                    rows={10}
                    maxLength={20000}
                    value={activeChapter.notes}
                    onChange={(e) =>
                      onUpdateChapter({ ...activeChapter, notes: e.target.value })
                    }
                    placeholder="Track missing figures, peer-reviewer comments, or citations to verify..."
                    className="w-full p-2.5 text-xs leading-relaxed border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Chapter Word Target
                  </label>
                  <input
                    type="number"
                    min={200}
                    max={50000}
                    value={activeChapter.targetWords}
                    onChange={(e) =>
                      onUpdateChapter({
                        ...activeChapter,
                        targetWords: Number(e.target.value) || 3000,
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
};
