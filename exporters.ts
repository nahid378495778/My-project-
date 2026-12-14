import { Book, Chapter, Citation, GlossaryTerm } from '../types/book';
import {
  exportCitationsToBibtex,
  extractCitedKeys,
  formatBibliographyEntry,
  formatInlineCitation,
} from './citations';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'textbook'
  );
}

export function exportBookAsMarkdown(
  book: Book,
  chapters: Chapter[],
  citations: Citation[],
  glossary: GlossaryTerm[],
) {
  const allContent = chapters.map((c) => c.content).join('\n\n');
  const citedKeys = extractCitedKeys(allContent);

  const lines: string[] = [
    `# ${book.title}`,
    book.subtitle ? `### ${book.subtitle}` : '',
    `By ${book.authorName}`,
    `${book.publisher} · ${book.edition}${book.isbn ? ` · ISBN ${book.isbn}` : ''}`,
    '',
    book.description,
    '',
    '---',
    '',
  ];

  for (const ch of chapters) {
    lines.push(`# ${ch.title}`);
    if (ch.subtitle) lines.push(`*${ch.subtitle}*`);
    lines.push('');
    lines.push(ch.content);
    lines.push('');
    lines.push('---');
    lines.push('');
  }

  if (glossary.length > 0) {
    lines.push('# Glossary');
    lines.push('');
    for (const term of glossary) {
      lines.push(`**${term.term}** — ${term.definition}${term.chapterRef ? ` *(${term.chapterRef})*` : ''}`);
      lines.push('');
    }
  }

  if (citations.length > 0) {
    lines.push(`# References (${book.citationStyle})`);
    lines.push('');
    const ordered =
      book.citationStyle === 'IEEE'
        ? citedKeys
            .map((k) => citations.find((c) => c.citeKey === k))
            .filter((c): c is Citation => Boolean(c))
        : [...citations].sort((a, b) => a.authors.localeCompare(b.authors));

    ordered.forEach((c, idx) => {
      lines.push(`- ${formatBibliographyEntry(c, book.citationStyle, idx)}`);
    });
  }

  triggerDownload(`${slugify(book.title)}.md`, lines.filter((l) => l !== undefined).join('\n'), 'text/markdown;charset=utf-8');
}

export function exportBookAsLatex(
  book: Book,
  chapters: Chapter[],
  citations: Citation[],
  glossary: GlossaryTerm[],
) {
  const esc = (s: string) =>
    s
      .replace(/&/g, '\\&')
      .replace(/%/g, '\\%')
      .replace(/_/g, '\\_');

  const convertContentToLatex = (md: string) => {
    return md
      .replace(/:::([a-z-]+)\[([^\]]*)\]\n([\s\S]*?)\n:::/g, (_m, type, title, body) => {
        return `\n\\begin{tcolorbox}[title={${esc(title || type)}}]\n${body}\n\\end{tcolorbox}\n`;
      })
      .replace(/^### (.*)$/gm, '\\subsubsection{$1}')
      .replace(/^## (.*)$/gm, '\\section{$1}')
      .replace(/^# (.*)$/gm, '\\section*{$1}')
      .replace(/\*\*([^*]+)\*\*/g, '\\textbf{$1}')
      .replace(/\*([^*]+)\*/g, '\\textit{$1}')
      .replace(/\[@([a-zA-Z0-9_:\-.]+)\]/g, '\\cite{$1}');
  };

  const texLines: string[] = [
    '\\documentclass[11pt,oneside]{book}',
    '\\usepackage[utf8]{inputenc}',
    '\\usepackage{amsmath,amssymb,amsthm}',
    '\\usepackage{tcolorbox}',
    '\\usepackage{hyperref}',
    `\\title{${esc(book.title)} \\\\ \\large ${esc(book.subtitle)}}`,
    `\\author{${esc(book.authorName)}}`,
    `\\date{${esc(book.edition)}}`,
    '\\begin{document}',
    '\\maketitle',
    '\\tableofcontents',
    '',
  ];

  for (const ch of chapters) {
    if (ch.matterType === 'front') {
      texLines.push(`\\chapter*{${esc(ch.title)}}`);
      texLines.push(`\\addcontentsline{toc}{chapter}{${esc(ch.title)}}`);
    } else {
      texLines.push(`\\chapter{${esc(ch.title)}}`);
    }
    texLines.push(convertContentToLatex(ch.content));
    texLines.push('');
  }

  if (glossary.length > 0) {
    texLines.push('\\chapter*{Glossary}');
    texLines.push('\\begin{description}');
    for (const g of glossary) {
      texLines.push(`  \\item[${esc(g.term)}] ${esc(g.definition)}`);
    }
    texLines.push('\\end{description}');
  }

  if (citations.length > 0) {
    texLines.push('\\begin{thebibliography}{99}');
    citations.forEach((c, idx) => {
      texLines.push(`  \\bibitem{${c.citeKey}} ${esc(formatBibliographyEntry(c, book.citationStyle, idx))}`);
    });
    texLines.push('\\end{thebibliography}');
  }

  texLines.push('\\end{document}');
  triggerDownload(`${slugify(book.title)}.tex`, texLines.join('\n'), 'application/x-tex;charset=utf-8');
}

export function exportBookAsHtml(
  book: Book,
  chapters: Chapter[],
  citations: Citation[],
  glossary: GlossaryTerm[],
) {
  const escapeHtml = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const allContent = chapters.map((c) => c.content).join('\n\n');
  const orderedKeys = extractCitedKeys(allContent);

  const renderSimpleHtml = (md: string) => {
    let html = escapeHtml(md);
    html = html.replace(/:::([a-z-]+)\[([^\]]*)\]\n([\s\S]*?)\n:::/g, (_m, _t, title, body) => {
      return `<aside class="callout"><h4>${title}</h4><p>${body.replace(/\n/g, '<br/>')}</p></aside>`;
    });
    html = html.replace(/^### (.*)$/gm, '<h4>$1</h4>');
    html = html.replace(/^## (.*)$/gm, '<h3>$1</h3>');
    html = html.replace(/^# (.*)$/gm, '<h2>$1</h2>');
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    html = html.replace(/\[@([a-zA-Z0-9_:\-.]+)\]/g, (_m, key) => {
      return `<span class="cite">${escapeHtml(formatInlineCitation(key, citations, book.citationStyle, orderedKeys))}</span>`;
    });
    return html
      .split('\n\n')
      .map((blk) => (blk.startsWith('<') ? blk : `<p>${blk.replace(/\n/g, '<br/>')}</p>`))
      .join('\n');
  };

  const chapterHtml = chapters
    .map(
      (ch) => `
      <section class="chapter">
        <h1>${escapeHtml(ch.title)}</h1>
        ${ch.subtitle ? `<p class="subtitle">${escapeHtml(ch.subtitle)}</p>` : ''}
        ${renderSimpleHtml(ch.content)}
      </section>`,
    )
    .join('\n');

  const bibHtml =
    citations.length > 0
      ? `<section class="chapter"><h1>References (${escapeHtml(book.citationStyle)})</h1><ol>${citations
          .map((c, idx) => `<li>${escapeHtml(formatBibliographyEntry(c, book.citationStyle, idx))}</li>`)
          .join('')}</ol></section>`
      : '';

  const glossaryHtml =
    glossary.length > 0
      ? `<section class="chapter"><h1>Glossary</h1><dl>${glossary
          .map((g) => `<dt><strong>${escapeHtml(g.term)}</strong></dt><dd>${escapeHtml(g.definition)}</dd>`)
          .join('')}</dl></section>`
      : '';

  const docHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(book.title)}</title>
<style>
  body { font-family: Georgia, serif; max-width: 760px; margin: 48px auto; padding: 0 24px; color: #0f172a; line-height: 1.7; }
  header.cover { border-bottom: 2px solid #0f172a; padding-bottom: 28px; margin-bottom: 48px; }
  h1 { font-size: 2rem; margin-bottom: 0.4rem; }
  .subtitle { color: #475569; font-style: italic; margin-top: 0; }
  .chapter { margin-bottom: 56px; page-break-before: always; }
  .callout { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 16px 20px; margin: 20px 0; }
  .callout h4 { margin: 0 0 8px 0; font-family: system-ui, sans-serif; }
  .cite { color: #1d4ed8; }
</style>
</head>
<body>
  <header class="cover">
    <h1>${escapeHtml(book.title)}</h1>
    <p class="subtitle">${escapeHtml(book.subtitle)}</p>
    <p>${escapeHtml(book.authorName)} · ${escapeHtml(book.publisher)} · ${escapeHtml(book.edition)}</p>
  </header>
  ${chapterHtml}
  ${glossaryHtml}
  ${bibHtml}
</body>
</html>`;

  triggerDownload(`${slugify(book.title)}.html`, docHtml, 'text/html;charset=utf-8');
}

export function exportBookBibtex(book: Book, citations: Citation[]) {
  const bib = exportCitationsToBibtex(citations);
  triggerDownload(`${slugify(book.title)}.bib`, bib, 'application/x-bibtex;charset=utf-8');
}
