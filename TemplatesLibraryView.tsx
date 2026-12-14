import React, { useState } from 'react';
import { Check, Copy, Plus } from 'lucide-react';
import {
  BLOOMS_TAXONOMY,
  BOOK_BLUEPRINTS,
  FRONT_BACK_MATTER_TEMPLATES,
  PEDAGOGICAL_BLOCKS,
} from '../data/templates';
import { renderTextbookMarkdown } from '../lib/markdownRenderer';
import { BookBlueprint, MatterType } from '../types/book';

interface TemplatesLibraryViewProps {
  onInsertBlockIntoChapter: (snippet: string) => void;
  onCreateChapterFromMatter: (
    matterType: MatterType,
    title: string,
    subtitle: string,
    content: string,
  ) => Promise<void>;
  onStartBookFromBlueprint: (blueprint: BookBlueprint) => void;
}

export const TemplatesLibraryView: React.FC<TemplatesLibraryViewProps> = ({
  onInsertBlockIntoChapter,
  onCreateChapterFromMatter,
  onStartBookFromBlueprint,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categories = ['All', 'Core Pedagogy', 'STEM & Proofs', 'Humanities & Context', 'Assessment & Visuals'];

  const visibleBlocks =
    categoryFilter === 'All'
      ? PEDAGOGICAL_BLOCKS
      : PEDAGOGICAL_BLOCKS.filter((b) => b.category === categoryFilter);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-12">
      {/* Section 1: Book Blueprints */}
      <section>
        <div className="mb-6">
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-slate-900 text-balance">
            Textbook Templates & Pedagogical Materials
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Start a complete manuscript from a discipline-tested blueprint, or insert ready-made pedagogical blocks, front-matter pages, and Bloom’s Taxonomy stems directly into your active chapter.
          </p>
        </div>

        <h2 className="font-editorial text-lg font-semibold text-slate-900 mb-4">
          01. Discipline Book Blueprints
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {BOOK_BLUEPRINTS.map((bp) => (
            <div
              key={bp.id}
              className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex gap-3.5 items-start">
                  <img
                    src={bp.coverImage}
                    alt={bp.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-22 object-cover rounded border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 truncate">
                      {bp.audienceLevel} · {bp.citationStyle}
                    </div>
                    <h3 className="font-editorial text-base font-semibold text-slate-900 leading-snug mt-0.5">
                      {bp.name}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-3 leading-relaxed">
                      {bp.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-1">
                  <div className="text-[11px] font-medium text-slate-500">
                    Included Starter Structure ({bp.chapters.length} sections):
                  </div>
                  {bp.chapters.slice(0, 3).map((ch, idx) => (
                    <div key={idx} className="text-xs text-slate-700 truncate">
                      · {ch.title}
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartBookFromBlueprint(bp)}
                className="w-full py-2 px-4 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
              >
                Use This Book Blueprint
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Pedagogical Blocks */}
      <section className="pt-4 border-t border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="font-editorial text-lg font-semibold text-slate-900">
              02. In-Chapter Pedagogical Building Blocks
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Preview how each textbook component typesets and insert it straight into your open chapter.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visibleBlocks.map((blk) => (
            <div
              key={blk.id}
              className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <span className="text-xs text-slate-500">{blk.category}</span>
                    <h3 className="font-editorial text-base font-semibold text-slate-900">
                      {blk.label}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(blk.id, blk.snippet)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                    >
                      {copiedId === blk.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onInsertBlockIntoChapter(blk.snippet)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Insert into Chapter
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-600 mb-3">{blk.description}</p>
                <div className="border-t border-slate-100 pt-2">
                  {renderTextbookMarkdown(blk.snippet, {
                    citations: [],
                    citationStyle: 'APA',
                    orderedCiteKeys: [],
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Front/Back Matter & Bloom's Taxonomy */}
      <section className="pt-4 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h2 className="font-editorial text-lg font-semibold text-slate-900 mb-3">
            03. Front & Back Matter Scaffolds
          </h2>
          <div className="space-y-3">
            {FRONT_BACK_MATTER_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-xs text-slate-500">
                    {tpl.matterType === 'front' ? 'Front Matter' : 'Back Matter'}
                  </div>
                  <div className="font-editorial text-sm font-semibold text-slate-900 truncate">
                    {tpl.title}
                  </div>
                  <div className="text-xs text-slate-600 truncate">{tpl.subtitle}</div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onCreateChapterFromMatter(
                      tpl.matterType,
                      tpl.title,
                      tpl.subtitle,
                      tpl.content,
                    )
                  }
                  className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md whitespace-nowrap shrink-0"
                >
                  Add to Book
                </button>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="font-editorial text-lg font-semibold text-slate-900 mb-3">
            04. Bloom’s Taxonomy Learning Objective Reference
          </h2>
          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {BLOOMS_TAXONOMY.map((tier) => (
              <div key={tier.level} className="p-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">{tier.level}</span>
                  <span className="text-[11px] text-slate-500">{tier.focus}</span>
                </div>
                <div className="text-xs text-slate-700 mt-1">
                  Verbs: {tier.verbs.join(' · ')}
                </div>
                <div className="text-[11px] text-slate-500 italic mt-1">Stem: {tier.stem}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
