import React, { useMemo } from 'react';
import { BookOpen, Download, FileCode2, FileText, Printer } from 'lucide-react';
import { extractCitedKeys, formatBibliographyEntry } from '../lib/citations';
import {
  exportBookAsHtml,
  exportBookAsLatex,
  exportBookAsMarkdown,
  exportBookBibtex,
} from '../lib/exporters';
import { renderTextbookMarkdown } from '../lib/markdownRenderer';
import { Book, Chapter, Citation, GlossaryTerm } from '../types/book';

interface ExportPublishViewProps {
  book: Book;
  chapters: Chapter[];
  citations: Citation[];
  glossary: GlossaryTerm[];
}

export const ExportPublishView: React.FC<ExportPublishViewProps> = ({
  book,
  chapters,
  citations,
  glossary,
}) => {
  const allText = useMemo(() => chapters.map((c) => c.content).join('\n\n'), [chapters]);
  const totalWords = useMemo(() => {
    const trimmed = allText.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [allText]);

  const citedKeys = useMemo(() => extractCitedKeys(allText), [allText]);

  const compiledReferences = useMemo(() => {
    if (book.citationStyle === 'IEEE') {
      return citedKeys
        .map((k) => citations.find((c) => c.citeKey === k))
        .filter((c): c is Citation => Boolean(c));
    }
    return [...citations].sort((a, b) => a.authors.localeCompare(b.authors));
  }, [citations, citedKeys, book.citationStyle]);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-10">
      {/* Export Actions Header (hidden on print) */}
      <section className="no-print space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-slate-900">
              Compile, Print & Export Book
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {chapters.length} sections · <span className="tabular-nums">{totalWords.toLocaleString()}</span> words · {citations.length} references ({book.citationStyle}) · {glossary.length} glossary terms
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            Print / Save PDF Edition
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => exportBookAsMarkdown(book, chapters, citations, glossary)}
            className="text-left p-4 bg-white border border-slate-200 hover:border-blue-500 rounded-lg transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between text-slate-900">
              <span className="text-sm font-semibold">Markdown Bundle</span>
              <FileText className="w-4 h-4 text-blue-700" />
            </div>
            <p className="text-xs text-slate-600">
              Complete book manuscript (.md) with chapters, glossary, and compiled bibliography.
            </p>
          </button>

          <button
            type="button"
            onClick={() => exportBookAsLatex(book, chapters, citations, glossary)}
            className="text-left p-4 bg-white border border-slate-200 hover:border-blue-500 rounded-lg transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between text-slate-900">
              <span className="text-sm font-semibold">LaTeX Source (.tex)</span>
              <FileCode2 className="w-4 h-4 text-blue-700" />
            </div>
            <p className="text-xs text-slate-600">
              Academic book class with \chapter, tcolorbox callouts, math, and \cite keys.
            </p>
          </button>

          <button
            type="button"
            onClick={() => exportBookAsHtml(book, chapters, citations, glossary)}
            className="text-left p-4 bg-white border border-slate-200 hover:border-blue-500 rounded-lg transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between text-slate-900">
              <span className="text-sm font-semibold">Web Reader (.html)</span>
              <BookOpen className="w-4 h-4 text-blue-700" />
            </div>
            <p className="text-xs text-slate-600">
              Self-contained offline HTML textbook ready for student distribution.
            </p>
          </button>

          <button
            type="button"
            onClick={() => exportBookBibtex(book, citations)}
            className="text-left p-4 bg-white border border-slate-200 hover:border-blue-500 rounded-lg transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between text-slate-900">
              <span className="text-sm font-semibold">BibTeX Library (.bib)</span>
              <Download className="w-4 h-4 text-blue-700" />
            </div>
            <p className="text-xs text-slate-600">
              Export all {citations.length} bibliographic entries for Overleaf or Zotero.
            </p>
          </button>
        </div>
      </section>

      {/* Full-Book Typeset Print Proof */}
      <section className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-lg p-10 sm:p-14 space-y-12 print:border-0 print:p-0">
        {/* Title & Cover Page */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center pb-10 border-b border-slate-200">
          <div className="md:col-span-4">
            {book.coverImage && (
              <img
                src={book.coverImage}
                alt={book.title}
                referrerPolicy="no-referrer"
                className="w-full aspect-[3/4] object-cover rounded border border-slate-200"
              />
            )}
          </div>
          <div className="md:col-span-8 space-y-3">
            <div className="text-xs font-medium text-blue-700">
              {book.publisher || 'FolioPress'} · {book.edition}
            </div>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-slate-900 leading-tight text-balance">
              {book.title}
            </h2>
            {book.subtitle && (
              <p className="font-editorial text-lg text-slate-600 italic">{book.subtitle}</p>
            )}
            <div className="pt-2 text-sm font-medium text-slate-800">{book.authorName}</div>
            <div className="text-xs text-slate-500 tabular-nums">
              {book.discipline} · {book.audienceLevel}
              {book.isbn ? ` · ISBN ${book.isbn}` : ''}
            </div>
          </div>
        </div>

        {/* Table of Contents */}
        <div className="print-break-before">
          <h3 className="font-editorial text-2xl font-semibold text-slate-900 mb-4 pb-2 border-b border-slate-200">
            Table of Contents
          </h3>
          <ol className="space-y-2 text-sm">
            {chapters.map((ch, idx) => (
              <li
                key={ch.id}
                className="flex items-baseline justify-between gap-4 border-b border-dotted border-slate-200 pb-1.5"
              >
                <span className="font-medium text-slate-900">
                  <span className="text-slate-400 tabular-nums mr-2">{idx + 1}.</span>
                  {ch.title}
                </span>
                <span className="text-xs text-slate-500 shrink-0">{ch.matterType}</span>
              </li>
            ))}
            {glossary.length > 0 && (
              <li className="flex items-baseline justify-between gap-4 border-b border-dotted border-slate-200 pb-1.5">
                <span className="font-medium text-slate-900">Glossary of Key Terms</span>
                <span className="text-xs text-slate-500">back</span>
              </li>
            )}
            {compiledReferences.length > 0 && (
              <li className="flex items-baseline justify-between gap-4 border-b border-dotted border-slate-200 pb-1.5">
                <span className="font-medium text-slate-900">
                  References ({book.citationStyle})
                </span>
                <span className="text-xs text-slate-500">back</span>
              </li>
            )}
          </ol>
        </div>

        {/* Chapters */}
        {chapters.map((ch) => (
          <article key={ch.id} className="print-break-before pt-6 border-t border-slate-200">
            <header className="mb-6">
              <div className="text-xs text-slate-500 mb-1">
                {ch.matterType === 'front'
                  ? 'Front Matter'
                  : ch.matterType === 'back'
                    ? 'Back Matter'
                    : 'Chapter'}
              </div>
              <h2 className="font-editorial text-2xl font-semibold text-slate-900 leading-tight">
                {ch.title}
              </h2>
              {ch.subtitle && (
                <p className="font-editorial text-base text-slate-600 italic mt-1">{ch.subtitle}</p>
              )}
            </header>
            <div>
              {renderTextbookMarkdown(ch.content, {
                citations,
                citationStyle: book.citationStyle,
                orderedCiteKeys: citedKeys,
              })}
            </div>
          </article>
        ))}

        {/* Glossary */}
        {glossary.length > 0 && (
          <section className="print-break-before pt-6 border-t border-slate-200">
            <h2 className="font-editorial text-2xl font-semibold text-slate-900 mb-4">
              Glossary of Key Terms
            </h2>
            <dl className="space-y-3 text-sm">
              {glossary.map((g) => (
                <div key={g.id}>
                  <dt className="font-semibold text-slate-900 inline">{g.term}: </dt>
                  <dd className="inline text-slate-700 leading-relaxed">{g.definition}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* References */}
        {compiledReferences.length > 0 && (
          <section className="print-break-before pt-6 border-t border-slate-200">
            <h2 className="font-editorial text-2xl font-semibold text-slate-900 mb-4">
              References ({book.citationStyle})
            </h2>
            <ol className="space-y-2.5 text-xs leading-relaxed text-slate-700">
              {compiledReferences.map((cit, idx) => (
                <li key={cit.id}>{formatBibliographyEntry(cit, book.citationStyle, idx)}</li>
              ))}
            </ol>
          </section>
        )}
      </section>
    </div>
  );
};
