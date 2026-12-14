import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AiOutlinerView } from './components/AiOutlinerView';
import { BookLibraryModal } from './components/BookLibraryModal';
import { CitationsGlossaryView } from './components/CitationsGlossaryView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExportPublishView } from './components/ExportPublishView';
import { ManuscriptWorkspace } from './components/ManuscriptWorkspace';
import { TemplatesLibraryView } from './components/TemplatesLibraryView';
import { BOOK_BLUEPRINTS, createStarterSampleWorkspace } from './data/templates';
import { auth, signInWithGoogle, signOutUser, testConnection } from './lib/firebase';
import {
  createBookWithChildren,
  fetchBookWorkspace,
  fetchUserBooks,
  makeSafeId,
  removeBook,
  removeChapter,
  removeCitation,
  removeGlossaryTerm,
  saveChapter,
  saveCitation,
  saveGlossaryTerm,
  updateBookCitationStyle,
  updateBookMetadata,
} from './lib/firestoreStore';
import {
  AiBookOutline,
  AiChapterOutline,
  Book,
  BookBlueprint,
  Chapter,
  Citation,
  CitationStyle,
  GlossaryTerm,
  MatterType,
} from './types/book';

type StudioTab = 'manuscript' | 'templates' | 'citations' | 'outline' | 'export';

const LOCAL_STORAGE_KEY = 'foliopress_local_workspace_v1';

interface LocalWorkspaceData {
  books: Book[];
  chaptersByBook: Record<string, Chapter[]>;
  citationsByBook: Record<string, Citation[]>;
  glossaryByBook: Record<string, GlossaryTerm[]>;
  activeBookId: string;
}

function loadInitialLocalWorkspace(): LocalWorkspaceData {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalWorkspaceData;
      if (parsed?.books?.length > 0 && parsed.activeBookId) {
        return parsed;
      }
    }
  } catch {
    // ignore storage parse failure
  }
  const sample = createStarterSampleWorkspace('local_author');
  return {
    books: [sample.book],
    chaptersByBook: { [sample.book.id]: sample.chapters },
    citationsByBook: { [sample.book.id]: sample.citations },
    glossaryByBook: { [sample.book.id]: sample.glossary },
    activeBookId: sample.book.id,
  };
}

function StudioApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [cloudNeedsFirstBook, setCloudNeedsFirstBook] = useState(false);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const initialLocal = useRef<LocalWorkspaceData>(loadInitialLocalWorkspace());

  const [books, setBooks] = useState<Book[]>(initialLocal.current.books);
  const [activeBookId, setActiveBookId] = useState<string>(initialLocal.current.activeBookId);
  const [chaptersByBook, setChaptersByBook] = useState<Record<string, Chapter[]>>(
    initialLocal.current.chaptersByBook,
  );
  const [citationsByBook, setCitationsByBook] = useState<Record<string, Citation[]>>(
    initialLocal.current.citationsByBook,
  );
  const [glossaryByBook, setGlossaryByBook] = useState<Record<string, GlossaryTerm[]>>(
    initialLocal.current.glossaryByBook,
  );

  const [activeTab, setActiveTab] = useState<StudioTab>('manuscript');
  const [activeChapterId, setActiveChapterId] = useState<string>(() => {
    const chs = initialLocal.current.chaptersByBook[initialLocal.current.activeBookId] || [];
    return chs[1]?.id || chs[0]?.id || '';
  });
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [pendingInsertSnippet, setPendingInsertSnippet] = useState<string | null>(null);
  const [highlightedCiteKey, setHighlightedCiteKey] = useState<string | null>(null);

  const chapterSaveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setCloudNeedsFirstBook(false);
        return;
      }

      setLoadingCloud(true);
      try {
        const cloudBooks = await fetchUserBooks(nextUser.uid);
        if (cloudBooks.length === 0) {
          setCloudNeedsFirstBook(true);
        } else {
          setCloudNeedsFirstBook(false);
          setBooks(cloudBooks);
          const firstBookId = cloudBooks[0].id;
          setActiveBookId(firstBookId);
          const ws = await fetchBookWorkspace(nextUser.uid, firstBookId);
          setChaptersByBook((prev) => ({ ...prev, [firstBookId]: ws.chapters }));
          setCitationsByBook((prev) => ({ ...prev, [firstBookId]: ws.citations }));
          setGlossaryByBook((prev) => ({ ...prev, [firstBookId]: ws.glossary }));
          setActiveChapterId(ws.chapters[1]?.id || ws.chapters[0]?.id || '');
        }
      } finally {
        setLoadingCloud(false);
      }
    });
    return unsub;
  }, []);

  // Persist local guest workspace when not synced to cloud
  useEffect(() => {
    if (user && !cloudNeedsFirstBook) return;
    try {
      const payload: LocalWorkspaceData = {
        books,
        chaptersByBook,
        citationsByBook,
        glossaryByBook,
        activeBookId,
      };
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota error
    }
  }, [user, cloudNeedsFirstBook, books, chaptersByBook, citationsByBook, glossaryByBook, activeBookId]);

  const activeBook = books.find((b) => b.id === activeBookId) || books[0];
  const activeChapters = chaptersByBook[activeBook?.id] || [];
  const activeCitations = citationsByBook[activeBook?.id] || [];
  const activeGlossary = glossaryByBook[activeBook?.id] || [];
  const isCloudSynced = Boolean(user && !cloudNeedsFirstBook);

  const handleSelectBook = async (bookId: string) => {
    setActiveBookId(bookId);
    if (isCloudSynced && user && !chaptersByBook[bookId]) {
      setLoadingCloud(true);
      try {
        const ws = await fetchBookWorkspace(user.uid, bookId);
        setChaptersByBook((prev) => ({ ...prev, [bookId]: ws.chapters }));
        setCitationsByBook((prev) => ({ ...prev, [bookId]: ws.citations }));
        setGlossaryByBook((prev) => ({ ...prev, [bookId]: ws.glossary }));
        setActiveChapterId(ws.chapters[1]?.id || ws.chapters[0]?.id || '');
        return;
      } finally {
        setLoadingCloud(false);
      }
    }
    const chs = chaptersByBook[bookId] || [];
    setActiveChapterId(chs[1]?.id || chs[0]?.id || '');
  };

  const handleImportSampleToCloud = async () => {
    if (!user) return;
    setLoadingCloud(true);
    try {
      const sample = createStarterSampleWorkspace(user.uid);
      const bookId = makeSafeId('book');
      const cloudBook: Book = { ...sample.book, id: bookId, ownerId: user.uid };
      const cloudChapters: Chapter[] = sample.chapters.map((c, idx) => ({
        ...c,
        id: makeSafeId(`ch${idx}`),
        bookId,
        ownerId: user.uid,
      }));
      const cloudCitations: Citation[] = sample.citations.map((c, idx) => ({
        ...c,
        id: makeSafeId(`cit${idx}`),
        bookId,
        ownerId: user.uid,
      }));
      const cloudGlossary: GlossaryTerm[] = sample.glossary.map((g, idx) => ({
        ...g,
        id: makeSafeId(`gl${idx}`),
        bookId,
        ownerId: user.uid,
      }));

      await createBookWithChildren(
        user.uid,
        cloudBook,
        cloudChapters,
        cloudCitations,
        cloudGlossary,
      );
      setBooks([cloudBook]);
      setActiveBookId(bookId);
      setChaptersByBook({ [bookId]: cloudChapters });
      setCitationsByBook({ [bookId]: cloudCitations });
      setGlossaryByBook({ [bookId]: cloudGlossary });
      setActiveChapterId(cloudChapters[1]?.id || cloudChapters[0]?.id || '');
      setCloudNeedsFirstBook(false);
    } finally {
      setLoadingCloud(false);
    }
  };

  const handleCreateFromBlueprint = async (
    blueprint: BookBlueprint,
    customTitle: string,
    customAuthor: string,
    customSubtitle: string,
  ) => {
    const uid = user?.uid || 'local_author';
    const bookId = makeSafeId('book');
    const newBook: Book = {
      id: bookId,
      ownerId: uid,
      title: customTitle,
      subtitle: customSubtitle || blueprint.description,
      authorName: customAuthor,
      discipline: blueprint.discipline,
      audienceLevel: blueprint.audienceLevel,
      edition: 'First Edition',
      isbn: '',
      publisher: 'FolioPress',
      citationStyle: blueprint.citationStyle,
      templateId: blueprint.id,
      coverImage: blueprint.coverImage,
      targetWordCount: blueprint.targetWordCount,
      description: blueprint.description,
    };

    const newChapters: Chapter[] = blueprint.chapters.map((ch, idx) => ({
      id: makeSafeId(`ch${idx}`),
      ownerId: uid,
      bookId,
      matterType: ch.matterType,
      orderIndex: idx,
      title: ch.title,
      subtitle: ch.subtitle,
      learningObjectives: ch.learningObjectives,
      content: ch.content,
      notes: '',
      status: 'outline',
      targetWords: ch.targetWords,
    }));

    if (user) {
      await createBookWithChildren(user.uid, newBook, newChapters, [], []);
      setCloudNeedsFirstBook(false);
    }

    setBooks((prev) => (cloudNeedsFirstBook ? [newBook] : [...prev, newBook]));
    setChaptersByBook((prev) => ({ ...prev, [bookId]: newChapters }));
    setCitationsByBook((prev) => ({ ...prev, [bookId]: [] }));
    setGlossaryByBook((prev) => ({ ...prev, [bookId]: [] }));
    setActiveBookId(bookId);
    setActiveChapterId(newChapters[0]?.id || '');
    setActiveTab('manuscript');
  };

  const handleUpdateBook = async (updated: Book) => {
    setBooks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    if (isCloudSynced && user) {
      await updateBookMetadata(updated);
    }
  };

  const handleDeleteBook = async (bookId: string) => {
    if (books.length <= 1) return;
    if (isCloudSynced && user) {
      await removeBook(bookId);
    }
    const remaining = books.filter((b) => b.id !== bookId);
    setBooks(remaining);
    if (activeBookId === bookId && remaining[0]) {
      await handleSelectBook(remaining[0].id);
    }
  };

  const handleUpdateChapter = useCallback(
    (updated: Chapter) => {
      setChaptersByBook((prev) => {
        const list = prev[updated.bookId] || [];
        return {
          ...prev,
          [updated.bookId]: list.map((c) => (c.id === updated.id ? updated : c)),
        };
      });

      if (isCloudSynced && user) {
        if (chapterSaveTimers.current[updated.id]) {
          clearTimeout(chapterSaveTimers.current[updated.id]);
        }
        chapterSaveTimers.current[updated.id] = setTimeout(() => {
          saveChapter(user.uid, updated, false);
        }, 1200);
      }
    },
    [isCloudSynced, user],
  );

  const handleCreateChapter = async (
    matterType: MatterType,
    title: string,
    subtitle: string,
    content = '',
    learningObjectives: string[] = [],
    targetWords = 3500,
  ): Promise<Chapter | null> => {
    if (!activeBook) return null;
    const uid = user?.uid || 'local_author';
    const nextOrder = activeChapters.length;
    const newCh: Chapter = {
      id: makeSafeId('ch'),
      ownerId: uid,
      bookId: activeBook.id,
      matterType,
      orderIndex: nextOrder,
      title,
      subtitle,
      learningObjectives,
      content,
      notes: '',
      status: 'outline',
      targetWords,
    };

    if (isCloudSynced && user) {
      await saveChapter(user.uid, newCh, true);
    }

    setChaptersByBook((prev) => ({
      ...prev,
      [activeBook.id]: [...(prev[activeBook.id] || []), newCh],
    }));
    setActiveChapterId(newCh.id);
    return newCh;
  };

  const handleDeleteChapter = async (chapterId: string) => {
    if (!activeBook || activeChapters.length <= 1) return;
    if (isCloudSynced && user) {
      await removeChapter(activeBook.id, chapterId);
    }
    const nextList = activeChapters.filter((c) => c.id !== chapterId);
    setChaptersByBook((prev) => ({ ...prev, [activeBook.id]: nextList }));
    if (activeChapterId === chapterId && nextList[0]) {
      setActiveChapterId(nextList[0].id);
    }
  };

  const handleMoveChapter = async (chapterId: string, direction: 'up' | 'down') => {
    if (!activeBook) return;
    const idx = activeChapters.findIndex((c) => c.id === chapterId);
    if (idx === -1) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= activeChapters.length) return;

    const copy = [...activeChapters];
    const [moved] = copy.splice(idx, 1);
    copy.splice(swapIdx, 0, moved);
    const reindexed = copy.map((c, i) => ({ ...c, orderIndex: i }));

    setChaptersByBook((prev) => ({ ...prev, [activeBook.id]: reindexed }));

    if (isCloudSynced && user) {
      await Promise.all([
        saveChapter(user.uid, reindexed[idx], false),
        saveChapter(user.uid, reindexed[swapIdx], false),
      ]);
    }
  };

  const handleChangeCitationStyle = async (style: CitationStyle) => {
    if (!activeBook) return;
    setBooks((prev) =>
      prev.map((b) => (b.id === activeBook.id ? { ...b, citationStyle: style } : b)),
    );
    if (isCloudSynced && user) {
      await updateBookCitationStyle(activeBook.id, style);
    }
  };

  const handleSaveCitation = async (
    cit: Omit<Citation, 'id' | 'ownerId' | 'bookId'>,
    existingId?: string,
  ) => {
    if (!activeBook) return;
    const uid = user?.uid || 'local_author';
    const isNew = !existingId;
    const fullCit: Citation = {
      ...cit,
      id: existingId || makeSafeId('cit'),
      ownerId: uid,
      bookId: activeBook.id,
    };

    if (isCloudSynced && user) {
      await saveCitation(user.uid, fullCit, isNew);
    }

    setCitationsByBook((prev) => {
      const curr = prev[activeBook.id] || [];
      return {
        ...prev,
        [activeBook.id]: isNew
          ? [...curr, fullCit]
          : curr.map((item) => (item.id === fullCit.id ? fullCit : item)),
      };
    });
  };

  const handleDeleteCitation = async (citationId: string) => {
    if (!activeBook) return;
    if (isCloudSynced && user) {
      await removeCitation(activeBook.id, citationId);
    }
    setCitationsByBook((prev) => ({
      ...prev,
      [activeBook.id]: (prev[activeBook.id] || []).filter((c) => c.id !== citationId),
    }));
  };

  const handleSaveGlossaryTerm = async (
    termData: { term: string; definition: string; chapterRef: string },
    existingId?: string,
  ) => {
    if (!activeBook) return;
    const uid = user?.uid || 'local_author';
    const isNew = !existingId;
    const fullTerm: GlossaryTerm = {
      ...termData,
      id: existingId || makeSafeId('gl'),
      ownerId: uid,
      bookId: activeBook.id,
    };

    if (isCloudSynced && user) {
      await saveGlossaryTerm(user.uid, fullTerm, isNew);
    }

    setGlossaryByBook((prev) => {
      const curr = prev[activeBook.id] || [];
      const next = isNew
        ? [...curr, fullTerm]
        : curr.map((item) => (item.id === fullTerm.id ? fullTerm : item));
      return {
        ...prev,
        [activeBook.id]: next.sort((a, b) => a.term.localeCompare(b.term)),
      };
    });
  };

  const handleAddGlossaryTermsBatch = async (
    items: Array<{ term: string; definition: string; chapterRef: string }>,
  ) => {
    for (const item of items) {
      await handleSaveGlossaryTerm(item);
    }
  };

  const handleDeleteGlossaryTerm = async (termId: string) => {
    if (!activeBook) return;
    if (isCloudSynced && user) {
      await removeGlossaryTerm(activeBook.id, termId);
    }
    setGlossaryByBook((prev) => ({
      ...prev,
      [activeBook.id]: (prev[activeBook.id] || []).filter((g) => g.id !== termId),
    }));
  };

  const handleApplyBookSyllabusToCurrent = async (syllabus: AiBookOutline) => {
    if (!activeBook) return;
    for (const item of syllabus.chapters || []) {
      const objBlock =
        item.learningObjectives?.length > 0
          ? `:::objectives[Learning Objectives]\n${item.learningObjectives.map((o) => `- ${o}`).join('\n')}\n:::\n\n`
          : '';
      const conceptSection = (item.keyConcepts || [])
        .map((c, idx) => `## ${idx + 1}. ${c}\n\nIntroduce and formalize **${c}** here.`)
        .join('\n\n');
      const caseBlock = item.suggestedCaseStudy
        ? `\n\n:::case-study[Case Study]\n${item.suggestedCaseStudy}\n:::`
        : '';

      await handleCreateChapter(
        'body',
        item.title,
        item.subtitle,
        `${objBlock}${conceptSection}${caseBlock}`,
        item.learningObjectives || [],
        item.targetWords || 3500,
      );
    }
    setActiveTab('manuscript');
  };

  const handleCreateNewBookFromSyllabus = async (
    title: string,
    discipline: string,
    audienceLevel: string,
    syllabus: AiBookOutline,
  ) => {
    const bp = BOOK_BLUEPRINTS[0];
    const uid = user?.uid || 'local_author';
    const bookId = makeSafeId('book');
    const newBook: Book = {
      id: bookId,
      ownerId: uid,
      title: title || 'New Textbook',
      subtitle: '',
      authorName: user?.displayName || 'Author',
      discipline: discipline || 'Academic',
      audienceLevel,
      edition: 'First Edition',
      isbn: '',
      publisher: 'FolioPress',
      citationStyle: 'APA',
      templateId: 'ai-syllabus',
      coverImage: bp.coverImage,
      targetWordCount: (syllabus.chapters || []).reduce((s, c) => s + (c.targetWords || 3500), 0),
      description: syllabus.synopsis || '',
    };

    const newChapters: Chapter[] = (syllabus.chapters || []).map((item, idx) => {
      const objBlock =
        item.learningObjectives?.length > 0
          ? `:::objectives[Learning Objectives]\n${item.learningObjectives.map((o) => `- ${o}`).join('\n')}\n:::\n\n`
          : '';
      const conceptSection = (item.keyConcepts || [])
        .map((c, ci) => `## ${idx + 1}.${ci + 1} ${c}\n\nDraft explanation for **${c}** here.`)
        .join('\n\n');
      return {
        id: makeSafeId(`ch${idx}`),
        ownerId: uid,
        bookId,
        matterType: 'body',
        orderIndex: idx,
        title: item.title,
        subtitle: item.subtitle,
        learningObjectives: item.learningObjectives || [],
        content: `${objBlock}${conceptSection}`,
        notes: item.suggestedCaseStudy ? `Suggested Case Study: ${item.suggestedCaseStudy}` : '',
        status: 'outline',
        targetWords: item.targetWords || 3500,
      };
    });

    if (user) {
      await createBookWithChildren(user.uid, newBook, newChapters, [], []);
      setCloudNeedsFirstBook(false);
    }

    setBooks((prev) => (cloudNeedsFirstBook ? [newBook] : [...prev, newBook]));
    setChaptersByBook((prev) => ({ ...prev, [bookId]: newChapters }));
    setCitationsByBook((prev) => ({ ...prev, [bookId]: [] }));
    setGlossaryByBook((prev) => ({ ...prev, [bookId]: [] }));
    setActiveBookId(bookId);
    setActiveChapterId(newChapters[0]?.id || '');
    setActiveTab('manuscript');
  };

  const formatOutlineScaffold = (outline: AiChapterOutline): string => {
    const objBlock =
      outline.learningObjectives?.length > 0
        ? `:::objectives[Learning Objectives]\n${outline.learningObjectives.map((o) => `- ${o}`).join('\n')}\n:::\n\n`
        : '';
    const sections = (outline.sections || [])
      .map((sec, idx) => {
        const blockTag =
          sec.pedagogicalBlock && sec.pedagogicalBlock !== 'none'
            ? `\n\n:::${sec.pedagogicalBlock}[${sec.heading}]\nDraft this ${sec.pedagogicalBlock} element here.\n:::`
            : '';
        const pts = (sec.keyPoints || []).map((p) => `- ${p}`).join('\n');
        return `## ${idx + 1}. ${sec.heading}\n\n${sec.summary}\n\n${pts}${blockTag}`;
      })
      .join('\n\n');
    return `${objBlock}${sections}`;
  };

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in could not be completed.');
    }
  };

  const navItems: Array<{ id: StudioTab; label: string }> = [
    { id: 'manuscript', label: 'Manuscript' },
    { id: 'templates', label: 'Templates' },
    { id: 'citations', label: 'Citations' },
    { id: 'outline', label: 'Outline AI' },
    { id: 'export', label: 'Export' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strictly 3-Zone Top Bar Contract */}
      <header className="no-print h-[57px] bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-8 shrink-0">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('manuscript')}
          className="font-editorial text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          FolioPress
        </button>

        {/* Zone 2: 5 concise single-line text links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary studio sections">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  active
                    ? 'text-slate-900 border-blue-700'
                    : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          {!user ? (
            <button
              type="button"
              onClick={handleSignIn}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Sign in to Save
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setBookModalOpen(true)}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              My Books ({books.length})
            </button>
          )}
        </div>
      </header>

      {/* Mobile Navigation Strip */}
      <div className="no-print md:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-2 overflow-x-auto">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              activeTab === item.id
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Contextual Cloud Sync / Workspace Utility Bar */}
      {(authError || (authReady && user && cloudNeedsFirstBook) || (user && !cloudNeedsFirstBook)) && (
        <div className="no-print bg-slate-100 border-b border-slate-200 px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700">
          {authError ? (
            <span className="text-red-700">{authError}</span>
          ) : cloudNeedsFirstBook ? (
            <div className="flex flex-wrap items-center justify-between w-full gap-3">
              <span>
                Signed in as <strong>{user?.email}</strong>. Your cloud library is ready—import the starter textbook or create your first book from a blueprint.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={loadingCloud}
                  onClick={handleImportSampleToCloud}
                  className="px-3 py-1 font-medium text-white bg-blue-700 hover:bg-blue-800 rounded"
                >
                  {loadingCloud ? 'Importing...' : 'Import Starter Textbook'}
                </button>
                <button
                  type="button"
                  onClick={() => setBookModalOpen(true)}
                  className="px-3 py-1 font-medium text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-50"
                >
                  New Book from Blueprint
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full gap-4">
              <span className="text-slate-600 truncate">
                {loadingCloud
                  ? 'Syncing manuscript...'
                  : `Cloud synced · ${user?.email} · Active citation style: ${activeBook?.citationStyle}`}
              </span>
              <div className="flex items-center gap-4 shrink-0">
                <button
                  type="button"
                  onClick={() => setBookModalOpen(true)}
                  className="text-blue-700 hover:underline font-medium"
                >
                  Book Settings
                </button>
                <button
                  type="button"
                  onClick={() => signOutUser()}
                  className="text-slate-500 hover:text-slate-900"
                >
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Active Studio View */}
      <div className="flex-1 min-h-0">
        {activeTab === 'manuscript' && activeBook && (
          <ManuscriptWorkspace
            book={activeBook}
            chapters={activeChapters}
            activeChapterId={activeChapterId}
            onSelectChapter={setActiveChapterId}
            onUpdateChapter={handleUpdateChapter}
            onCreateChapter={handleCreateChapter}
            onDeleteChapter={handleDeleteChapter}
            onMoveChapter={handleMoveChapter}
            citations={activeCitations}
            onOpenBookModal={() => setBookModalOpen(true)}
            onJumpToCitations={(citeKey) => {
              setHighlightedCiteKey(citeKey || null);
              setActiveTab('citations');
            }}
            onAddGlossaryTerms={handleAddGlossaryTermsBatch}
            pendingInsertSnippet={pendingInsertSnippet}
            onConsumeInsertSnippet={() => setPendingInsertSnippet(null)}
          />
        )}

        {activeTab === 'templates' && (
          <TemplatesLibraryView
            onInsertBlockIntoChapter={(snippet) => {
              setPendingInsertSnippet(snippet);
              setActiveTab('manuscript');
            }}
            onCreateChapterFromMatter={async (matterType, title, subtitle, content) => {
              await handleCreateChapter(matterType, title, subtitle, content, [], 1200);
              setActiveTab('manuscript');
            }}
            onStartBookFromBlueprint={(bp) => {
              handleCreateFromBlueprint(
                bp,
                `${bp.name} Draft`,
                user?.displayName || 'Author',
                bp.description,
              );
            }}
          />
        )}

        {activeTab === 'citations' && activeBook && (
          <CitationsGlossaryView
            book={activeBook}
            chapters={activeChapters}
            citations={activeCitations}
            glossary={activeGlossary}
            highlightedCiteKey={highlightedCiteKey}
            onChangeCitationStyle={handleChangeCitationStyle}
            onSaveCitation={handleSaveCitation}
            onDeleteCitation={handleDeleteCitation}
            onInsertCitationIntoChapter={(citeKey) => {
              setPendingInsertSnippet(`[@${citeKey}]`);
              setActiveTab('manuscript');
            }}
            onSaveGlossaryTerm={handleSaveGlossaryTerm}
            onDeleteGlossaryTerm={handleDeleteGlossaryTerm}
          />
        )}

        {activeTab === 'outline' && activeBook && (
          <AiOutlinerView
            book={activeBook}
            chapters={activeChapters}
            activeChapterId={activeChapterId}
            onApplyBookSyllabusToCurrent={async (syllabus) => {
              await handleApplyBookSyllabusToCurrent(syllabus);
            }}
            onCreateNewBookFromSyllabus={handleCreateNewBookFromSyllabus}
            onCreateChapterFromOutline={async (title, outline) => {
              await handleCreateChapter(
                'body',
                title,
                outline.subtitle || '',
                formatOutlineScaffold(outline),
                outline.learningObjectives || [],
                4000,
              );
              setActiveTab('manuscript');
            }}
            onInsertOutlineIntoActive={(outline) => {
              setPendingInsertSnippet(formatOutlineScaffold(outline));
              setActiveTab('manuscript');
            }}
          />
        )}

        {activeTab === 'export' && activeBook && (
          <ExportPublishView
            book={activeBook}
            chapters={activeChapters}
            citations={activeCitations}
            glossary={activeGlossary}
          />
        )}
      </div>

      {activeBook && (
        <BookLibraryModal
          isOpen={bookModalOpen}
          onClose={() => setBookModalOpen(false)}
          books={books}
          activeBook={activeBook}
          onSelectBook={handleSelectBook}
          onCreateFromBlueprint={handleCreateFromBlueprint}
          onUpdateBook={handleUpdateBook}
          onDeleteBook={handleDeleteBook}
          defaultAuthorName={user?.displayName || activeBook.authorName}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudioApp />
    </ErrorBoundary>
  );
}
