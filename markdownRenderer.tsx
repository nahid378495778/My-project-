import React from 'react';
import { Citation, CitationStyle } from '../types/book';
import { formatInlineCitation } from './citations';

interface RenderOptions {
  citations: Citation[];
  citationStyle: CitationStyle;
  orderedCiteKeys: string[];
  onCitationClick?: (citeKey: string) => void;
}

const BLOCK_META: Record<
  string,
  { badge: string; bgClass: string; borderClass: string; titleClass: string }
> = {
  objectives: {
    badge: 'Learning Objectives',
    bgClass: 'bg-blue-50/70',
    borderClass: 'border-blue-200',
    titleClass: 'text-blue-950',
  },
  definition: {
    badge: 'Key Concept',
    bgClass: 'bg-slate-50',
    borderClass: 'border-slate-300',
    titleClass: 'text-slate-900',
  },
  theorem: {
    badge: 'Formal Proposition',
    bgClass: 'bg-indigo-50/60',
    borderClass: 'border-indigo-200',
    titleClass: 'text-indigo-950',
  },
  example: {
    badge: 'Worked Example',
    bgClass: 'bg-emerald-50/50',
    borderClass: 'border-emerald-200',
    titleClass: 'text-emerald-950',
  },
  'case-study': {
    badge: 'Case Study',
    bgClass: 'bg-slate-50',
    borderClass: 'border-slate-200',
    titleClass: 'text-slate-900',
  },
  source: {
    badge: 'Primary Source',
    bgClass: 'bg-stone-50',
    borderClass: 'border-stone-200',
    titleClass: 'text-stone-900',
  },
  warning: {
    badge: 'Caution & Pitfall',
    bgClass: 'bg-amber-50/60',
    borderClass: 'border-amber-200',
    titleClass: 'text-amber-950',
  },
  equation: {
    badge: 'Equation & Symbols',
    bgClass: 'bg-slate-50',
    borderClass: 'border-slate-200',
    titleClass: 'text-slate-900',
  },
  figure: {
    badge: 'Figure Frame',
    bgClass: 'bg-white',
    borderClass: 'border-slate-300 border-dashed',
    titleClass: 'text-slate-900',
  },
  quiz: {
    badge: 'Self-Check Review',
    bgClass: 'bg-slate-50/90',
    borderClass: 'border-slate-200',
    titleClass: 'text-slate-900',
  },
  summary: {
    badge: 'Chapter Summary',
    bgClass: 'bg-blue-50/40',
    borderClass: 'border-blue-200',
    titleClass: 'text-slate-900',
  },
};

function renderInlineTokens(text: string, opts: RenderOptions): React.ReactNode[] {
  const tokenRegex =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\$\$?[^$\n]+\$\$?|\[@[a-zA-Z0-9_:\-.]+\])/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`b-${keyIdx++}`} className="font-semibold text-slate-900">
          {renderInlineTokens(token.slice(2, -2), opts)}
        </strong>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={`i-${keyIdx++}`} className="italic text-slate-800">
          {renderInlineTokens(token.slice(1, -1), opts)}
        </em>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`c-${keyIdx++}`}
          className="font-code text-[0.86em] bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded border border-slate-200"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('$$') && token.endsWith('$$')) {
      parts.push(
        <span
          key={`dm-${keyIdx++}`}
          className="block my-3 py-2.5 px-4 bg-white border border-slate-200 rounded-md font-code text-sm text-slate-900 text-center overflow-x-auto"
        >
          {token.slice(2, -2).trim()}
        </span>,
      );
    } else if (token.startsWith('$') && token.endsWith('$')) {
      parts.push(
        <span
          key={`im-${keyIdx++}`}
          className="font-editorial italic text-[0.98em] text-slate-900 px-0.5"
        >
          {token.slice(1, -1)}
        </span>,
      );
    } else if (token.startsWith('[@') && token.endsWith(']')) {
      const citeKey = token.slice(2, -1);
      const formatted = formatInlineCitation(
        citeKey,
        opts.citations,
        opts.citationStyle,
        opts.orderedCiteKeys,
      );
      const exists = opts.citations.some((c) => c.citeKey === citeKey);
      parts.push(
        <button
          key={`cit-${keyIdx++}`}
          type="button"
          onClick={() => opts.onCitationClick?.(citeKey)}
          title={exists ? `View citation: ${citeKey}` : `Unlinked citation key: ${citeKey}`}
          className={`inline font-medium underline decoration-dotted underline-offset-4 transition-colors ${
            exists
              ? 'text-blue-700 hover:text-blue-900'
              : 'text-amber-700 hover:text-amber-900'
          }`}
        >
          {formatted}
        </button>,
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function renderPlainBlocks(markdown: string, opts: RenderOptions, keyPrefix: string): React.ReactNode[] {
  const lines = markdown.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Display math block $$ ... $$
    if (trimmed.startsWith('$$') && !trimmed.endsWith('$$')) {
      const mathLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().endsWith('$$')) {
        mathLines.push(lines[i]);
        i++;
      }
      i++;
      elements.push(
        <div
          key={`${keyPrefix}-math-${i}`}
          className="my-4 py-3 px-4 bg-slate-50 border border-slate-200 rounded-md font-code text-sm text-slate-900 text-center overflow-x-auto"
        >
          {mathLines.join('\n')}
        </div>,
      );
      continue;
    }

    if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) {
      elements.push(
        <div
          key={`${keyPrefix}-math1-${i}`}
          className="my-4 py-3 px-4 bg-slate-50 border border-slate-200 rounded-md font-code text-sm text-slate-900 text-center overflow-x-auto"
        >
          {trimmed.slice(2, -2).trim()}
        </div>,
      );
      i++;
      continue;
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      elements.push(
        <h4
          key={`${keyPrefix}-h3-${i}`}
          className="font-editorial text-lg font-semibold text-slate-900 mt-6 mb-2 leading-snug"
        >
          {renderInlineTokens(trimmed.slice(4), opts)}
        </h4>,
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      elements.push(
        <h3
          key={`${keyPrefix}-h2-${i}`}
          className="font-editorial text-xl font-semibold text-slate-900 mt-8 mb-3 pb-1.5 border-b border-slate-200 leading-snug"
        >
          {renderInlineTokens(trimmed.slice(3), opts)}
        </h3>,
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      elements.push(
        <h2
          key={`${keyPrefix}-h1-${i}`}
          className="font-editorial text-2xl font-semibold text-slate-900 mt-8 mb-3 leading-tight"
        >
          {renderInlineTokens(trimmed.slice(2), opts)}
        </h2>,
      );
      i++;
      continue;
    }

    // Tables
    if (trimmed.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const rows = tableLines
        .filter((row) => !/^\|[\s\-:|]+\|$/.test(row))
        .map((row) =>
          row
            .slice(1, -1)
            .split('|')
            .map((cell) => cell.trim()),
        );
      if (rows.length > 0) {
        const [header, ...body] = rows;
        elements.push(
          <div key={`${keyPrefix}-tbl-${i}`} className="my-5 overflow-x-auto border border-slate-200 rounded-md">
            <table className="w-full text-left border-collapse text-sm font-ui">
              <thead className="bg-slate-100 border-b border-slate-200 text-slate-800">
                <tr>
                  {header.map((cell, ci) => (
                    <th key={ci} className="px-3.5 py-2.5 font-semibold">
                      {renderInlineTokens(cell, opts)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {body.map((r, ri) => (
                  <tr key={ri} className="hover:bg-slate-50/70">
                    {r.map((cell, ci) => (
                      <td key={ci} className="px-3.5 py-2.5 text-slate-700 align-top">
                        {renderInlineTokens(cell, opts)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
      }
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      elements.push(
        <blockquote
          key={`${keyPrefix}-bq-${i}`}
          className="my-4 px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-md font-editorial italic text-slate-700 leading-relaxed"
        >
          {renderInlineTokens(quoteLines.join(' '), opts)}
        </blockquote>,
      );
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, '').trim());
        i++;
      }
      elements.push(
        <ul key={`${keyPrefix}-ul-${i}`} className="my-3 pl-5 list-disc space-y-1.5 text-slate-800 leading-relaxed">
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineTokens(item, opts)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && (/^\s*\d+\.\s+/.test(lines[i]) || /^\s+[-*]\s+/.test(lines[i]))) {
        if (/^\s*\d+\.\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*\d+\.\s+/, '').trim());
        } else {
          const prev = items.length - 1;
          if (prev >= 0) {
            items[prev] = `${items[prev]}  ${lines[i].trim()}`;
          }
        }
        i++;
      }
      elements.push(
        <ol key={`${keyPrefix}-ol-${i}`} className="my-3 pl-5 list-decimal space-y-2 text-slate-800 leading-relaxed">
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineTokens(item, opts)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Code block
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      elements.push(
        <pre
          key={`${keyPrefix}-code-${i}`}
          className="my-4 p-4 bg-slate-900 text-slate-100 rounded-md font-code text-xs leading-relaxed overflow-x-auto"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    // Paragraph
    const paraLines: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('|') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('$$') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    elements.push(
      <p key={`${keyPrefix}-p-${i}`} className="my-3 text-[15.5px] leading-[1.72] text-slate-800">
        {renderInlineTokens(paraLines.join(' '), opts)}
      </p>,
    );
  }

  return elements;
}

export function renderTextbookMarkdown(
  content: string,
  opts: RenderOptions,
): React.ReactNode[] {
  const directiveRegex = /:::([a-z-]+)\[([^\]]*)\]\n([\s\S]*?)\n:::/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let blockIndex = 0;

  while ((match = directiveRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      const preceding = content.slice(lastIndex, match.index);
      nodes.push(...renderPlainBlocks(preceding, opts, `plain-${blockIndex++}`));
    }

    const blockType = match[1].toLowerCase();
    const blockTitle = match[2].trim();
    const blockBody = match[3];
    const meta = BLOCK_META[blockType] || BLOCK_META.definition;

    nodes.push(
      <aside
        key={`box-${blockIndex++}`}
        className={`my-6 p-5 rounded-lg border print-avoid-break ${meta.bgClass} ${meta.borderClass}`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 mb-3 border-b border-slate-200/80">
          <h4 className={`font-editorial text-base font-semibold ${meta.titleClass}`}>
            {blockTitle || meta.badge}
          </h4>
          <span className="font-ui text-xs font-medium text-slate-500">{meta.badge}</span>
        </div>
        <div className="text-[15px] leading-relaxed">
          {renderPlainBlocks(blockBody, opts, `inner-${blockIndex}`)}
        </div>
      </aside>,
    );

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    nodes.push(...renderPlainBlocks(content.slice(lastIndex), opts, `tail-${blockIndex}`));
  }

  return nodes;
}
