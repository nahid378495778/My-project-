import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Book,
  Chapter,
  Citation,
  CitationStyle,
  GlossaryTerm,
  SCHEMA_LIMITS,
} from '../types/book';
import { db, handleFirestoreError, OperationType } from './firebase';

function clampStr(val: string | undefined | null, max: number): string {
  return (val ?? '').slice(0, max);
}

function clampNonEmpty(val: string | undefined | null, fallback: string, max: number): string {
  const trimmed = (val ?? '').trim();
  return (trimmed || fallback).slice(0, max);
}

function clampInt(val: number | undefined | null, min: number, max: number, fallback: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(Math.max(Math.round(num), min), max);
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, SCHEMA_LIMITS.ID_MAX);
}

export async function fetchUserBooks(uid: string): Promise<Book[]> {
  const path = 'books';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<Book, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchBookWorkspace(
  uid: string,
  bookId: string,
): Promise<{ chapters: Chapter[]; citations: Citation[]; glossary: GlossaryTerm[] }> {
  const chaptersPath = `books/${bookId}/chapters`;
  const citationsPath = `books/${bookId}/citations`;
  const glossaryPath = `books/${bookId}/glossary`;

  try {
    const [chSnap, citSnap, glSnap] = await Promise.all([
      getDocs(query(collection(db, chaptersPath), where('ownerId', '==', uid), limit(150))),
      getDocs(query(collection(db, citationsPath), where('ownerId', '==', uid), limit(250))),
      getDocs(query(collection(db, glossaryPath), where('ownerId', '==', uid), limit(250))),
    ]);

    const chapters = chSnap.docs
      .map((d) => ({ ...(d.data() as Omit<Chapter, 'id'>), id: d.id }))
      .sort((a, b) => a.orderIndex - b.orderIndex);
    const citations = citSnap.docs.map((d) => ({ ...(d.data() as Omit<Citation, 'id'>), id: d.id }));
    const glossary = glSnap.docs
      .map((d) => ({ ...(d.data() as Omit<GlossaryTerm, 'id'>), id: d.id }))
      .sort((a, b) => a.term.localeCompare(b.term));

    return { chapters, citations, glossary };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, chaptersPath);
  }
}

export async function createBookWithChildren(
  uid: string,
  book: Book,
  chapters: Chapter[],
  citations: Citation[],
  glossary: GlossaryTerm[],
): Promise<void> {
  const bookPath = `books/${book.id}`;
  try {
    const batch = writeBatch(db);
    const bookRef = doc(db, 'books', book.id);
    batch.set(bookRef, {
      ownerId: uid,
      title: clampNonEmpty(book.title, 'Untitled Textbook', SCHEMA_LIMITS.BOOK_TITLE_MAX),
      subtitle: clampStr(book.subtitle, SCHEMA_LIMITS.BOOK_SUBTITLE_MAX),
      authorName: clampNonEmpty(book.authorName, 'Author', SCHEMA_LIMITS.AUTHOR_MAX),
      discipline: clampStr(book.discipline, SCHEMA_LIMITS.DISCIPLINE_MAX),
      audienceLevel: clampStr(book.audienceLevel, SCHEMA_LIMITS.AUDIENCE_MAX),
      edition: clampStr(book.edition, SCHEMA_LIMITS.EDITION_MAX),
      isbn: clampStr(book.isbn, SCHEMA_LIMITS.ISBN_MAX),
      publisher: clampStr(book.publisher, SCHEMA_LIMITS.PUBLISHER_MAX),
      citationStyle: book.citationStyle,
      templateId: clampStr(book.templateId, SCHEMA_LIMITS.TEMPLATE_ID_MAX),
      coverImage: clampStr(book.coverImage, SCHEMA_LIMITS.COVER_IMAGE_MAX),
      targetWordCount: clampInt(book.targetWordCount, 0, 1000000, 40000),
      description: clampStr(book.description, SCHEMA_LIMITS.DESCRIPTION_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const ch of chapters) {
      const chRef = doc(db, 'books', book.id, 'chapters', ch.id);
      batch.set(chRef, {
        ownerId: uid,
        bookId: book.id,
        matterType: ch.matterType,
        orderIndex: clampInt(ch.orderIndex, 0, 500, 0),
        title: clampNonEmpty(ch.title, 'Untitled Chapter', SCHEMA_LIMITS.CHAPTER_TITLE_MAX),
        subtitle: clampStr(ch.subtitle, SCHEMA_LIMITS.CHAPTER_SUBTITLE_MAX),
        learningObjectives: (ch.learningObjectives || [])
          .slice(0, SCHEMA_LIMITS.OBJECTIVES_MAX_ITEMS)
          .map((o) => clampStr(o, SCHEMA_LIMITS.OBJECTIVE_ITEM_MAX)),
        content: clampStr(ch.content, SCHEMA_LIMITS.CHAPTER_CONTENT_MAX),
        notes: clampStr(ch.notes, SCHEMA_LIMITS.CHAPTER_NOTES_MAX),
        status: ch.status,
        targetWords: clampInt(ch.targetWords, 0, 200000, 3000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const cit of citations) {
      const citRef = doc(db, 'books', book.id, 'citations', cit.id);
      batch.set(citRef, {
        ownerId: uid,
        bookId: book.id,
        citeKey: clampNonEmpty(cit.citeKey, 'ref_key', SCHEMA_LIMITS.CITE_KEY_MAX),
        sourceType: cit.sourceType,
        authors: clampNonEmpty(cit.authors, 'Unknown Author', SCHEMA_LIMITS.CITATION_AUTHORS_MAX),
        year: clampStr(cit.year, SCHEMA_LIMITS.CITATION_YEAR_MAX),
        title: clampNonEmpty(cit.title, 'Untitled Work', SCHEMA_LIMITS.CITATION_TITLE_MAX),
        publication: clampStr(cit.publication, SCHEMA_LIMITS.CITATION_PUBLICATION_MAX),
        volume: clampStr(cit.volume, SCHEMA_LIMITS.CITATION_VOLUME_MAX),
        issue: clampStr(cit.issue, SCHEMA_LIMITS.CITATION_ISSUE_MAX),
        pages: clampStr(cit.pages, SCHEMA_LIMITS.CITATION_PAGES_MAX),
        publisher: clampStr(cit.publisher, SCHEMA_LIMITS.CITATION_PUBLISHER_MAX),
        doiOrUrl: clampStr(cit.doiOrUrl, SCHEMA_LIMITS.CITATION_DOI_MAX),
        annotation: clampStr(cit.annotation, SCHEMA_LIMITS.CITATION_ANNOTATION_MAX),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const term of glossary) {
      const termRef = doc(db, 'books', book.id, 'glossary', term.id);
      batch.set(termRef, {
        ownerId: uid,
        bookId: book.id,
        term: clampNonEmpty(term.term, 'Term', SCHEMA_LIMITS.GLOSSARY_TERM_MAX),
        definition: clampNonEmpty(term.definition, 'Definition pending.', SCHEMA_LIMITS.GLOSSARY_DEF_MAX),
        chapterRef: clampStr(term.chapterRef, SCHEMA_LIMITS.GLOSSARY_REF_MAX),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, bookPath);
  }
}

export async function updateBookMetadata(book: Book): Promise<void> {
  const path = `books/${book.id}`;
  try {
    await updateDoc(doc(db, 'books', book.id), {
      title: clampNonEmpty(book.title, 'Untitled Textbook', SCHEMA_LIMITS.BOOK_TITLE_MAX),
      subtitle: clampStr(book.subtitle, SCHEMA_LIMITS.BOOK_SUBTITLE_MAX),
      authorName: clampNonEmpty(book.authorName, 'Author', SCHEMA_LIMITS.AUTHOR_MAX),
      discipline: clampStr(book.discipline, SCHEMA_LIMITS.DISCIPLINE_MAX),
      audienceLevel: clampStr(book.audienceLevel, SCHEMA_LIMITS.AUDIENCE_MAX),
      edition: clampStr(book.edition, SCHEMA_LIMITS.EDITION_MAX),
      isbn: clampStr(book.isbn, SCHEMA_LIMITS.ISBN_MAX),
      publisher: clampStr(book.publisher, SCHEMA_LIMITS.PUBLISHER_MAX),
      coverImage: clampStr(book.coverImage, SCHEMA_LIMITS.COVER_IMAGE_MAX),
      targetWordCount: clampInt(book.targetWordCount, 0, 1000000, 40000),
      description: clampStr(book.description, SCHEMA_LIMITS.DESCRIPTION_MAX),
      citationStyle: book.citationStyle,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateBookCitationStyle(bookId: string, citationStyle: CitationStyle): Promise<void> {
  const path = `books/${bookId}`;
  try {
    await updateDoc(doc(db, 'books', bookId), {
      citationStyle,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeBook(bookId: string): Promise<void> {
  const path = `books/${bookId}`;
  try {
    await deleteDoc(doc(db, 'books', bookId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveChapter(uid: string, chapter: Chapter, isNew: boolean): Promise<void> {
  const path = `books/${chapter.bookId}/chapters/${chapter.id}`;
  const ref = doc(db, 'books', chapter.bookId, 'chapters', chapter.id);
  try {
    if (isNew) {
      await setDoc(ref, {
        ownerId: uid,
        bookId: chapter.bookId,
        matterType: chapter.matterType,
        orderIndex: clampInt(chapter.orderIndex, 0, 500, 0),
        title: clampNonEmpty(chapter.title, 'Untitled Chapter', SCHEMA_LIMITS.CHAPTER_TITLE_MAX),
        subtitle: clampStr(chapter.subtitle, SCHEMA_LIMITS.CHAPTER_SUBTITLE_MAX),
        learningObjectives: (chapter.learningObjectives || [])
          .slice(0, SCHEMA_LIMITS.OBJECTIVES_MAX_ITEMS)
          .map((o) => clampStr(o, SCHEMA_LIMITS.OBJECTIVE_ITEM_MAX)),
        content: clampStr(chapter.content, SCHEMA_LIMITS.CHAPTER_CONTENT_MAX),
        notes: clampStr(chapter.notes, SCHEMA_LIMITS.CHAPTER_NOTES_MAX),
        status: chapter.status,
        targetWords: clampInt(chapter.targetWords, 0, 200000, 3000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        matterType: chapter.matterType,
        orderIndex: clampInt(chapter.orderIndex, 0, 500, 0),
        title: clampNonEmpty(chapter.title, 'Untitled Chapter', SCHEMA_LIMITS.CHAPTER_TITLE_MAX),
        subtitle: clampStr(chapter.subtitle, SCHEMA_LIMITS.CHAPTER_SUBTITLE_MAX),
        learningObjectives: (chapter.learningObjectives || [])
          .slice(0, SCHEMA_LIMITS.OBJECTIVES_MAX_ITEMS)
          .map((o) => clampStr(o, SCHEMA_LIMITS.OBJECTIVE_ITEM_MAX)),
        content: clampStr(chapter.content, SCHEMA_LIMITS.CHAPTER_CONTENT_MAX),
        notes: clampStr(chapter.notes, SCHEMA_LIMITS.CHAPTER_NOTES_MAX),
        status: chapter.status,
        targetWords: clampInt(chapter.targetWords, 0, 200000, 3000),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeChapter(bookId: string, chapterId: string): Promise<void> {
  const path = `books/${bookId}/chapters/${chapterId}`;
  try {
    await deleteDoc(doc(db, 'books', bookId, 'chapters', chapterId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCitation(uid: string, citation: Citation, isNew: boolean): Promise<void> {
  const path = `books/${citation.bookId}/citations/${citation.id}`;
  const ref = doc(db, 'books', citation.bookId, 'citations', citation.id);
  try {
    if (isNew) {
      await setDoc(ref, {
        ownerId: uid,
        bookId: citation.bookId,
        citeKey: clampNonEmpty(citation.citeKey, 'ref_key', SCHEMA_LIMITS.CITE_KEY_MAX),
        sourceType: citation.sourceType,
        authors: clampNonEmpty(citation.authors, 'Unknown Author', SCHEMA_LIMITS.CITATION_AUTHORS_MAX),
        year: clampStr(citation.year, SCHEMA_LIMITS.CITATION_YEAR_MAX),
        title: clampNonEmpty(citation.title, 'Untitled Work', SCHEMA_LIMITS.CITATION_TITLE_MAX),
        publication: clampStr(citation.publication, SCHEMA_LIMITS.CITATION_PUBLICATION_MAX),
        volume: clampStr(citation.volume, SCHEMA_LIMITS.CITATION_VOLUME_MAX),
        issue: clampStr(citation.issue, SCHEMA_LIMITS.CITATION_ISSUE_MAX),
        pages: clampStr(citation.pages, SCHEMA_LIMITS.CITATION_PAGES_MAX),
        publisher: clampStr(citation.publisher, SCHEMA_LIMITS.CITATION_PUBLISHER_MAX),
        doiOrUrl: clampStr(citation.doiOrUrl, SCHEMA_LIMITS.CITATION_DOI_MAX),
        annotation: clampStr(citation.annotation, SCHEMA_LIMITS.CITATION_ANNOTATION_MAX),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        citeKey: clampNonEmpty(citation.citeKey, 'ref_key', SCHEMA_LIMITS.CITE_KEY_MAX),
        sourceType: citation.sourceType,
        authors: clampNonEmpty(citation.authors, 'Unknown Author', SCHEMA_LIMITS.CITATION_AUTHORS_MAX),
        year: clampStr(citation.year, SCHEMA_LIMITS.CITATION_YEAR_MAX),
        title: clampNonEmpty(citation.title, 'Untitled Work', SCHEMA_LIMITS.CITATION_TITLE_MAX),
        publication: clampStr(citation.publication, SCHEMA_LIMITS.CITATION_PUBLICATION_MAX),
        volume: clampStr(citation.volume, SCHEMA_LIMITS.CITATION_VOLUME_MAX),
        issue: clampStr(citation.issue, SCHEMA_LIMITS.CITATION_ISSUE_MAX),
        pages: clampStr(citation.pages, SCHEMA_LIMITS.CITATION_PAGES_MAX),
        publisher: clampStr(citation.publisher, SCHEMA_LIMITS.CITATION_PUBLISHER_MAX),
        doiOrUrl: clampStr(citation.doiOrUrl, SCHEMA_LIMITS.CITATION_DOI_MAX),
        annotation: clampStr(citation.annotation, SCHEMA_LIMITS.CITATION_ANNOTATION_MAX),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeCitation(bookId: string, citationId: string): Promise<void> {
  const path = `books/${bookId}/citations/${citationId}`;
  try {
    await deleteDoc(doc(db, 'books', bookId, 'citations', citationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveGlossaryTerm(uid: string, term: GlossaryTerm, isNew: boolean): Promise<void> {
  const path = `books/${term.bookId}/glossary/${term.id}`;
  const ref = doc(db, 'books', term.bookId, 'glossary', term.id);
  try {
    if (isNew) {
      await setDoc(ref, {
        ownerId: uid,
        bookId: term.bookId,
        term: clampNonEmpty(term.term, 'Term', SCHEMA_LIMITS.GLOSSARY_TERM_MAX),
        definition: clampNonEmpty(term.definition, 'Definition pending.', SCHEMA_LIMITS.GLOSSARY_DEF_MAX),
        chapterRef: clampStr(term.chapterRef, SCHEMA_LIMITS.GLOSSARY_REF_MAX),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        term: clampNonEmpty(term.term, 'Term', SCHEMA_LIMITS.GLOSSARY_TERM_MAX),
        definition: clampNonEmpty(term.definition, 'Definition pending.', SCHEMA_LIMITS.GLOSSARY_DEF_MAX),
        chapterRef: clampStr(term.chapterRef, SCHEMA_LIMITS.GLOSSARY_REF_MAX),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeGlossaryTerm(bookId: string, termId: string): Promise<void> {
  const path = `books/${bookId}/glossary/${termId}`;
  try {
    await deleteDoc(doc(db, 'books', bookId, 'glossary', termId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
