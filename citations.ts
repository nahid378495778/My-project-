import { Citation, CitationStyle, SourceType } from '../types/book';

export function sanitizeCiteKey(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_:\-.]/g, '');
  return cleaned.slice(0, 80) || `ref_${Date.now()}`;
}

export function generateCiteKey(authors: string, year: string, title: string): string {
  const firstAuthor = (authors.split(',')[0] || authors.split(' ')[0] || 'author')
    .trim()
    .split(/\s+/)
    .pop()
    ?.toLowerCase()
    .replace(/[^a-z0-9]/g, '') || 'source';
  const yr = (year || 'nd').replace(/[^0-9a-zA-Z]/g, '').slice(0, 6) || 'nd';
  const word = (title.split(/\s+/).find((w) => w.length > 3) || 'work')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 12);
  return sanitizeCiteKey(`${firstAuthor}${yr}${word}`);
}

export function extractCitedKeys(markdown: string): string[] {
  const regex = /\[@([a-zA-Z0-9_:\-.]+)\]/g;
  const seen = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = regex.exec(markdown)) !== null) {
    seen.add(match[1]);
  }
  return Array.from(seen);
}

function getPrimarySurname(authors: string): string {
  const first = authors.split(';')[0].split(' and ')[0].trim();
  if (first.includes(',')) {
    return first.split(',')[0].trim();
  }
  const parts = first.split(/\s+/);
  return parts[parts.length - 1] || first || 'Unknown';
}

export function formatInlineCitation(
  citeKey: string,
  citations: Citation[],
  style: CitationStyle,
  orderedKeys: string[],
): string {
  const found = citations.find((c) => c.citeKey === citeKey);
  if (!found) return `[@${citeKey}]`;

  if (style === 'IEEE') {
    const idx = orderedKeys.indexOf(citeKey);
    const num = idx >= 0 ? idx + 1 : citations.indexOf(found) + 1;
    return `[${num}]`;
  }

  const surname = getPrimarySurname(found.authors);
  const hasMultiple = found.authors.includes(';') || found.authors.includes(' and ');
  const authorPart = hasMultiple ? `${surname} et al.` : surname;
  const yr = found.year || 'n.d.';

  if (style === 'MLA') {
    return `(${authorPart}${found.pages ? ` ${found.pages}` : ''})`;
  }
  if (style === 'Chicago' || style === 'Harvard') {
    return `(${authorPart} ${yr})`;
  }
  return `(${authorPart}, ${yr})`;
}

export function formatBibliographyEntry(
  citation: Citation,
  style: CitationStyle,
  index?: number,
): string {
  const authors = citation.authors || 'Unknown Author';
  const year = citation.year || 'n.d.';
  const title = citation.title || 'Untitled';
  const pub = citation.publication;
  const volIssue = [citation.volume, citation.issue ? `(${citation.issue})` : '']
    .filter(Boolean)
    .join('');
  const pages = citation.pages;
  const publisher = citation.publisher;
  const doi = citation.doiOrUrl;

  switch (style) {
    case 'APA': {
      const container = [
        pub ? `${pub}${volIssue ? `, ${volIssue}` : ''}` : '',
        pages ? (citation.sourceType === 'book' ? `pp. ${pages}` : pages) : '',
      ]
        .filter(Boolean)
        .join(', ');
      return [
        `${authors} (${year}).`,
        `${title}.`,
        container ? `${container}.` : '',
        publisher && !pub ? `${publisher}.` : '',
        doi ? doi : '',
      ]
        .filter(Boolean)
        .join(' ');
    }
    case 'MLA': {
      return [
        `${authors}.`,
        `"${title}."`,
        pub ? `${pub},` : '',
        citation.volume ? `vol. ${citation.volume},` : '',
        citation.issue ? `no. ${citation.issue},` : '',
        publisher ? `${publisher},` : '',
        `${year},`,
        pages ? `pp. ${pages}.` : '',
        doi ? `${doi}.` : '',
      ]
        .filter(Boolean)
        .join(' ')
        .replace(/,\./g, '.');
    }
    case 'Chicago': {
      return [
        `${authors}.`,
        `${year}.`,
        citation.sourceType === 'book' ? `${title}.` : `"${title}."`,
        pub ? `${pub}` : '',
        volIssue ? `${volIssue}` : '',
        pages ? `: ${pages}.` : '.',
        publisher ? `${publisher}.` : '',
        doi ? doi : '',
      ]
        .filter(Boolean)
        .join(' ')
        .replace(/\s+\./g, '.');
    }
    case 'IEEE': {
      const prefix = index !== undefined ? `[${index + 1}] ` : '';
      return (
        prefix +
        [
          `${authors},`,
          `"${title},"`,
          pub ? `${pub},` : '',
          citation.volume ? `vol. ${citation.volume},` : '',
          citation.issue ? `no. ${citation.issue},` : '',
          pages ? `pp. ${pages},` : '',
          publisher ? `${publisher},` : '',
          `${year}.`,
          doi ? `Available: ${doi}` : '',
        ]
          .filter(Boolean)
          .join(' ')
      );
    }
    case 'Harvard': {
      return [
        `${authors}`,
        `(${year})`,
        `'${title}',`,
        pub ? `${pub},` : '',
        volIssue ? `${volIssue},` : '',
        pages ? `pp. ${pages}.` : '',
        publisher ? `${publisher}.` : '',
        doi ? `Available at: ${doi}` : '',
      ]
        .filter(Boolean)
        .join(' ');
    }
  }
}

export function exportCitationsToBibtex(citations: Citation[]): string {
  return citations
    .map((c) => {
      const bibType =
        c.sourceType === 'article'
          ? 'article'
          : c.sourceType === 'conference'
            ? 'inproceedings'
            : c.sourceType === 'book'
              ? 'book'
              : 'misc';
      const lines = [
        `@${bibType}{${c.citeKey},`,
        `  author = {${c.authors}},`,
        `  title = {${c.title}},`,
        c.year ? `  year = {${c.year}},` : '',
        c.publication
          ? c.sourceType === 'article'
            ? `  journal = {${c.publication}},`
            : `  booktitle = {${c.publication}},`
          : '',
        c.publisher ? `  publisher = {${c.publisher}},` : '',
        c.volume ? `  volume = {${c.volume}},` : '',
        c.issue ? `  number = {${c.issue}},` : '',
        c.pages ? `  pages = {${c.pages}},` : '',
        c.doiOrUrl ? `  url = {${c.doiOrUrl}},` : '',
        `}`,
      ].filter(Boolean);
      return lines.join('\n');
    })
    .join('\n\n');
}

export function parseBibtexSnippet(raw: string): Partial<Citation> | null {
  const headerMatch = raw.match(/@(\w+)\s*\{\s*([^,\s]+)\s*,/i);
  if (!headerMatch) return null;

  const entryType = headerMatch[1].toLowerCase();
  const citeKey = sanitizeCiteKey(headerMatch[2]);
  const sourceType: SourceType =
    entryType === 'book' || entryType === 'inbook'
      ? 'book'
      : entryType === 'article'
        ? 'article'
        : entryType === 'inproceedings' || entryType === 'conference'
          ? 'conference'
          : 'web';

  const extractField = (name: string): string => {
    const braceRegex = new RegExp(`${name}\\s*=\\s*\\{([\\s\\S]*?)\\}(?:,|\\s*\\n|\\s*\\})`, 'i');
    const quoteRegex = new RegExp(`${name}\\s*=\\s*"([\\s\\S]*?)"`, 'i');
    const m = raw.match(braceRegex) || raw.match(quoteRegex);
    return m ? m[1].replace(/\s+/g, ' ').trim() : '';
  };

  return {
    citeKey,
    sourceType,
    authors: extractField('author') || extractField('editor') || 'Unknown Author',
    year: extractField('year'),
    title: extractField('title'),
    publication: extractField('journal') || extractField('booktitle'),
    volume: extractField('volume'),
    issue: extractField('number'),
    pages: extractField('pages'),
    publisher: extractField('publisher'),
    doiOrUrl: extractField('doi') || extractField('url'),
  };
}
