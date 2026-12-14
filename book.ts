export type CitationStyle = 'APA' | 'MLA' | 'Chicago' | 'IEEE' | 'Harvard';
export type MatterType = 'front' | 'body' | 'back';
export type ChapterStatus = 'outline' | 'drafting' | 'review' | 'final';
export type SourceType = 'book' | 'article' | 'conference' | 'web' | 'archive' | 'dataset';

export const SCHEMA_LIMITS = {
  ID_MAX: 128,
  CITE_KEY_MAX: 80,
  BOOK_TITLE_MAX: 200,
  BOOK_SUBTITLE_MAX: 300,
  AUTHOR_MAX: 160,
  DISCIPLINE_MAX: 80,
  AUDIENCE_MAX: 80,
  EDITION_MAX: 60,
  ISBN_MAX: 40,
  PUBLISHER_MAX: 120,
  TEMPLATE_ID_MAX: 80,
  COVER_IMAGE_MAX: 300,
  DESCRIPTION_MAX: 2000,
  CHAPTER_TITLE_MAX: 200,
  CHAPTER_SUBTITLE_MAX: 300,
  OBJECTIVES_MAX_ITEMS: 12,
  OBJECTIVE_ITEM_MAX: 400,
  CHAPTER_CONTENT_MAX: 350000,
  CHAPTER_NOTES_MAX: 20000,
  CITATION_AUTHORS_MAX: 500,
  CITATION_YEAR_MAX: 20,
  CITATION_TITLE_MAX: 400,
  CITATION_PUBLICATION_MAX: 300,
  CITATION_VOLUME_MAX: 40,
  CITATION_ISSUE_MAX: 40,
  CITATION_PAGES_MAX: 40,
  CITATION_PUBLISHER_MAX: 200,
  CITATION_DOI_MAX: 500,
  CITATION_ANNOTATION_MAX: 2000,
  GLOSSARY_TERM_MAX: 150,
  GLOSSARY_DEF_MAX: 2000,
  GLOSSARY_REF_MAX: 150,
} as const;

export interface Book {
  id: string;
  ownerId: string;
  title: string;
  subtitle: string;
  authorName: string;
  discipline: string;
  audienceLevel: string;
  edition: string;
  isbn: string;
  publisher: string;
  citationStyle: CitationStyle;
  templateId: string;
  coverImage: string;
  targetWordCount: number;
  description: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Chapter {
  id: string;
  ownerId: string;
  bookId: string;
  matterType: MatterType;
  orderIndex: number;
  title: string;
  subtitle: string;
  learningObjectives: string[];
  content: string;
  notes: string;
  status: ChapterStatus;
  targetWords: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Citation {
  id: string;
  ownerId: string;
  bookId: string;
  citeKey: string;
  sourceType: SourceType;
  authors: string;
  year: string;
  title: string;
  publication: string;
  volume: string;
  issue: string;
  pages: string;
  publisher: string;
  doiOrUrl: string;
  annotation: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GlossaryTerm {
  id: string;
  ownerId: string;
  bookId: string;
  term: string;
  definition: string;
  chapterRef: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookBlueprint {
  id: string;
  name: string;
  discipline: string;
  audienceLevel: string;
  description: string;
  citationStyle: CitationStyle;
  coverImage: string;
  targetWordCount: number;
  chapters: Array<{
    matterType: MatterType;
    title: string;
    subtitle: string;
    learningObjectives: string[];
    targetWords: number;
    content: string;
  }>;
}

export interface PedagogicalBlockTemplate {
  id: string;
  label: string;
  category: 'Core Pedagogy' | 'STEM & Proofs' | 'Humanities & Context' | 'Assessment & Visuals';
  description: string;
  snippet: string;
}

export interface AiBookOutline {
  synopsis: string;
  chapters: Array<{
    title: string;
    subtitle: string;
    learningObjectives: string[];
    keyConcepts: string[];
    suggestedCaseStudy: string;
    targetWords: number;
  }>;
}

export interface AiChapterOutline {
  subtitle: string;
  learningObjectives: string[];
  sections: Array<{
    heading: string;
    summary: string;
    pedagogicalBlock: string;
    keyPoints: string[];
  }>;
  suggestedFigures: string[];
  reviewQuestions: string[];
}
