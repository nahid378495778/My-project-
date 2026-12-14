import React, { useState } from 'react';
import { BookPlus, Check, Layers, Plus, Sparkles } from 'lucide-react';
import {
  AiBookOutline,
  AiChapterOutline,
  Book,
  Chapter,
} from '../types/book';

interface AiOutlinerViewProps {
  book: Book;
  chapters: Chapter[];
  activeChapterId: string;
  onApplyBookSyllabusToCurrent: (
    syllabus: AiBookOutline,
    replaceBody: boolean,
  ) => Promise<void>;
  onCreateNewBookFromSyllabus: (
    title: string,
    discipline: string,
    audienceLevel: string,
    syllabus: AiBookOutline,
  ) => Promise<void>;
  onCreateChapterFromOutline: (
    title: string,
    outline: AiChapterOutline,
  ) => Promise<void>;
  onInsertOutlineIntoActive: (outline: AiChapterOutline) => void;
}

function buildMarkdownFromChapterOutline(outline: AiChapterOutline): string {
  const objBlock =
    outline.learningObjectives?.length > 0
      ? `:::objectives[Learning Objectives]\nBy the end of this chapter, you will be able to:\n${outline.learningObjectives
          .map((o) => `- ${o}`)
          .join('\n')}\n:::\n\n`
      : '';

  const sections = (outline.sections || [])
    .map((sec, idx) => {
      const blockTag =
        sec.pedagogicalBlock && sec.pedagogicalBlock !== 'none'
          ? `\n\n:::${sec.pedagogicalBlock}[${sec.heading}]\nDraft the ${sec.pedagogicalBlock} material here.\n:::`
          : '';
      const pts = (sec.keyPoints || []).map((k) => `- ${k}`).join('\n');
      return `## ${idx + 1}. ${sec.heading}\n\n${sec.summary}\n\n${pts}${blockTag}`;
    })
    .join('\n\n');

  const figures =
    outline.suggestedFigures?.length > 0
      ? `\n\n:::figure[Planned Figures & Diagrams]\n${outline.suggestedFigures
          .map((f, idx) => `- **Figure ${idx + 1}:** ${f}`)
          .join('\n')}\n:::`
      : '';

  const review =
    outline.reviewQuestions?.length > 0
      ? `\n\n:::quiz[End-of-Chapter Review Questions]\n${outline.reviewQuestions
          .map((q, idx) => `${idx + 1}. ${q}`)
          .join('\n')}\n:::`
      : '';

  return `${objBlock}${sections}${figures}${review}`;
}

export const AiOutlinerView: React.FC<AiOutlinerViewProps> = ({
  book,
  chapters,
  activeChapterId,
  onApplyBookSyllabusToCurrent,
  onCreateNewBookFromSyllabus,
  onCreateChapterFromOutline,
  onInsertOutlineIntoActive,
}) => {
  const [mode, setMode] = useState<'book' | 'chapter'>('book');

  // Book Syllabus State
  const [bookTitleInput, setBookTitleInput] = useState(book.title);
  const [subjectInput, setSubjectInput] = useState(book.discipline || '');
  const [audienceInput, setAudienceInput] = useState(book.audienceLevel || 'Undergraduate');
  const [chapterCount, setChapterCount] = useState(8);
  const [approach, setApproach] = useState('Concept-first with worked examples and case studies');
  const [bookNotes, setBookNotes] = useState(book.description || '');
  const [bookOutline, setBookOutline] = useState<AiBookOutline | null>(null);
  const [bookBusy, setBookBusy] = useState(false);
  const [bookError, setBookError] = useState<string | null>(null);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

  // Chapter Outliner State
  const activeChapter = chapters.find((c) => c.id === activeChapterId) || chapters[0];
  const [chTitleInput, setChTitleInput] = useState(activeChapter?.title || 'Chapter 1: Foundations');
  const [chTopicInput, setChTopicInput] = useState('');
  const [chDepth, setChDepth] = useState('Rigorous University Press');
  const [includeExamples, setIncludeExamples] = useState(true);
  const [includeExercises, setIncludeExercises] = useState(true);
  const [chOutline, setChOutline] = useState<AiChapterOutline | null>(null);
  const [chBusy, setChBusy] = useState(false);
  const [chError, setChError] = useState<string | null>(null);

  const handleGenerateSyllabus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bookBusy) return;
    setBookBusy(true);
    setBookError(null);
    setAppliedBanner(null);
    try {
      const res = await fetch('/api/ai/outline-book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: bookTitleInput,
          subject: subjectInput,
          audienceLevel: audienceInput,
          chapterCount,
          approach,
          existingDescription: bookNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate book syllabus.');
      setBookOutline(data);
    } catch (err) {
      setBookError(err instanceof Error ? err.message : 'Unable to generate syllabus.');
    } finally {
      setBookBusy(false);
    }
  };

  const handleGenerateChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (chBusy) return;
    setChBusy(true);
    setChError(null);
    setAppliedBanner(null);
    try {
      const res = await fetch('/api/ai/outline-chapter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookTitle: book.title,
          discipline: book.discipline,
          audienceLevel: audienceInput,
          chapterTitle: chTitleInput,
          chapterTopic: chTopicInput,
          depth: chDepth,
          includeExamples,
          includeExercises,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate chapter outline.');
      setChOutline(data);
    } catch (err) {
      setChError(err instanceof Error ? err.message : 'Unable to generate chapter outline.');
    } finally {
      setChBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-slate-900 text-balance">
            AI Textbook Syllabus & Chapter Outliner
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Architect an entire book’s table of contents or scaffold an individual chapter with learning objectives, pedagogical blocks, and review sets.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
          <button
            type="button"
            onClick={() => setMode('book')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'book'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Full Book Syllabus
          </button>
          <button
            type="button"
            onClick={() => setMode('chapter')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              mode === 'chapter'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Single Chapter Outline
          </button>
        </div>
      </div>

      {appliedBanner && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-xs font-medium text-emerald-900">
          <Check className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{appliedBanner}</span>
        </div>
      )}

      {mode === 'book' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleGenerateSyllabus}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-4"
          >
            <h2 className="font-editorial text-lg font-semibold text-slate-900">
              Book Parameters
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Book Title
              </label>
              <input
                type="text"
                required
                maxLength={200}
                value={bookTitleInput}
                onChange={(e) => setBookTitleInput(e.target.value)}
                placeholder="e.g., Principles of Environmental Fluid Mechanics"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Subject & Discipline
              </label>
              <input
                type="text"
                required
                maxLength={300}
                value={subjectInput}
                onChange={(e) => setSubjectInput(e.target.value)}
                placeholder="e.g., Civil Engineering, Atmospheric Transport"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Target Audience
                </label>
                <select
                  value={audienceInput}
                  onChange={(e) => setAudienceInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="High School / AP">High School / AP</option>
                  <option value="First-Year Undergraduate">First-Year Undergraduate</option>
                  <option value="Undergraduate (2nd–3rd Year)">Undergraduate (2nd–3rd Year)</option>
                  <option value="Senior / Graduate Seminar">Senior / Graduate Seminar</option>
                  <option value="Medical / Clinical Track">Medical / Clinical Track</option>
                  <option value="Practitioner Reference">Practitioner Reference</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Body Chapters ({chapterCount})
                </label>
                <input
                  type="range"
                  min={3}
                  max={14}
                  value={chapterCount}
                  onChange={(e) => setChapterCount(Number(e.target.value))}
                  className="w-full mt-2 accent-blue-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Pedagogical Approach
              </label>
              <input
                type="text"
                maxLength={200}
                value={approach}
                onChange={(e) => setApproach(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Scope Notes / Prerequisites
              </label>
              <textarea
                rows={3}
                maxLength={1500}
                value={bookNotes}
                onChange={(e) => setBookNotes(e.target.value)}
                placeholder="Describe prerequisites, special topics, or capstone labs you want covered..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
            </div>

            {bookError && (
              <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
                {bookError}
              </div>
            )}

            <button
              type="submit"
              disabled={bookBusy}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              {bookBusy ? 'Architecting Syllabus...' : 'Generate Complete Book Syllabus'}
            </button>
          </form>

          <div className="lg:col-span-7">
            {bookOutline ? (
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                  <div className="max-w-xl">
                    <div className="text-xs font-medium text-blue-700">
                      Proposed Syllabus · {bookOutline.chapters?.length || 0} Chapters
                    </div>
                    <h2 className="font-editorial text-xl font-semibold text-slate-900 mt-0.5">
                      {bookTitleInput}
                    </h2>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      {bookOutline.synopsis}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await onApplyBookSyllabusToCurrent(bookOutline, false);
                        setAppliedBanner('Added generated chapters to your current textbook.');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Append to Current Book
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onCreateNewBookFromSyllabus(
                          bookTitleInput,
                          subjectInput,
                          audienceInput,
                          bookOutline,
                        );
                        setAppliedBanner(`Created new textbook "${bookTitleInput}" from this syllabus.`);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
                    >
                      <BookPlus className="w-3.5 h-3.5" />
                      Create New Book
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {(bookOutline.chapters || []).map((ch, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-editorial text-base font-semibold text-slate-900">
                          {ch.title}
                        </h3>
                        <span className="text-xs text-slate-500 tabular-nums shrink-0">
                          ~{(ch.targetWords || 3500).toLocaleString()} words
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 italic">{ch.subtitle}</p>
                      {ch.learningObjectives?.length > 0 && (
                        <ul className="text-xs text-slate-700 list-disc pl-4 space-y-0.5 pt-1">
                          {ch.learningObjectives.map((obj, oi) => (
                            <li key={oi}>{obj}</li>
                          ))}
                        </ul>
                      )}
                      {ch.suggestedCaseStudy && (
                        <div className="text-xs text-slate-600 pt-1">
                          <span className="font-medium text-slate-800">Case Study:</span>{' '}
                          {ch.suggestedCaseStudy}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
                <Layers className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                <h3 className="font-editorial text-lg font-semibold text-slate-900">
                  Ready to design your book architecture
                </h3>
                <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                  Enter your subject, audience level, and desired chapter count to generate a scaffolded syllabus with learning objectives and case studies.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleGenerateChapter}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-4"
          >
            <h2 className="font-editorial text-lg font-semibold text-slate-900">
              Chapter Blueprint Inputs
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Chapter Title
              </label>
              <input
                type="text"
                required
                maxLength={200}
                value={chTitleInput}
                onChange={(e) => setChTitleInput(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Core Topics, Theorems, or Historical Debates
              </label>
              <textarea
                rows={4}
                maxLength={1000}
                value={chTopicInput}
                onChange={(e) => setChTopicInput(e.target.value)}
                placeholder="List specific concepts, prerequisites, or examples this chapter must teach..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Editorial Depth
              </label>
              <select
                value={chDepth}
                onChange={(e) => setChDepth(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value="Introductory / Accessible">Introductory / Accessible</option>
                <option value="Rigorous University Press">Rigorous University Press</option>
                <option value="Graduate Research Seminar">Graduate Research Seminar</option>
                <option value="Applied Studio / Workbook">Applied Studio / Workbook</option>
              </select>
            </div>

            <div className="flex items-center gap-6 text-xs text-slate-700 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeExamples}
                  onChange={(e) => setIncludeExamples(e.target.checked)}
                  className="accent-blue-700"
                />
                Include worked examples
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeExercises}
                  onChange={(e) => setIncludeExercises(e.target.checked)}
                  className="accent-blue-700"
                />
                Include review exercises
              </label>
            </div>

            {chError && (
              <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
                {chError}
              </div>
            )}

            <button
              type="submit"
              disabled={chBusy}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              {chBusy ? 'Outlining Chapter...' : 'Generate Section-by-Section Outline'}
            </button>
          </form>

          <div className="lg:col-span-7">
            {chOutline ? (
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-slate-900">
                      {chTitleInput}
                    </h2>
                    <p className="text-xs text-slate-600 italic mt-0.5">{chOutline.subtitle}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onInsertOutlineIntoActive(chOutline)}
                      className="px-3 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md"
                    >
                      Insert into Active Chapter
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onCreateChapterFromOutline(chTitleInput, chOutline);
                        setAppliedBanner(`Added "${chTitleInput}" to your manuscript.`);
                      }}
                      className="px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
                    >
                      Add as New Chapter
                    </button>
                  </div>
                </div>

                {chOutline.learningObjectives?.length > 0 && (
                  <div className="p-3.5 bg-blue-50/60 border border-blue-200 rounded-md">
                    <div className="text-xs font-semibold text-blue-950 mb-1.5">
                      Learning Objectives
                    </div>
                    <ul className="text-xs text-slate-800 list-disc pl-4 space-y-1">
                      {chOutline.learningObjectives.map((obj, idx) => (
                        <li key={idx}>{obj}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="space-y-3">
                  {(chOutline.sections || []).map((sec, idx) => (
                    <div key={idx} className="p-4 border border-slate-200 rounded-md bg-slate-50/50">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-editorial text-sm font-semibold text-slate-900">
                          {idx + 1}. {sec.heading}
                        </h3>
                        {sec.pedagogicalBlock && sec.pedagogicalBlock !== 'none' && (
                          <span className="text-[11px] font-medium text-blue-700">
                            Block: {sec.pedagogicalBlock}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{sec.summary}</p>
                      <ul className="text-xs text-slate-700 list-disc pl-4 space-y-0.5 mt-2">
                        {(sec.keyPoints || []).map((pt, pi) => (
                          <li key={pi}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {chOutline.reviewQuestions?.length > 0 && (
                  <div className="pt-3 border-t border-slate-200">
                    <div className="text-xs font-semibold text-slate-900 mb-1.5">
                      Suggested Review Questions
                    </div>
                    <ol className="text-xs text-slate-700 list-decimal pl-4 space-y-1">
                      {chOutline.reviewQuestions.map((q, qi) => (
                        <li key={qi}>{q}</li>
                      ))}
                    </ol>
                  </div>
                )}

                <details className="pt-2">
                  <summary className="text-xs font-medium text-slate-500 cursor-pointer">
                    Preview generated Markdown scaffold
                  </summary>
                  <pre className="mt-2 p-3 bg-slate-900 text-slate-100 rounded text-[11px] font-code overflow-x-auto">
                    {buildMarkdownFromChapterOutline(chOutline)}
                  </pre>
                </details>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
                <Sparkles className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                <h3 className="font-editorial text-lg font-semibold text-slate-900">
                  Scaffold any chapter in seconds
                </h3>
                <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                  Generate section headings, learning objectives, recommended worked examples, figure ideas, and review questions ready to insert into your draft.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
