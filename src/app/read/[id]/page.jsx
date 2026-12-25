"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Minimize2,
  Sparkles,
} from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { useReaderSettings } from "@/context/ReaderSettingsContext";
import { useToast } from "@/context/ToastContext";
import { useEpubReader } from "@/hooks/useEpubReader";
import { formatAuthors, getCoverUrl } from "@/lib/bookUtils";
import ReaderToolbar from "@/components/reader/ReaderToolbar";
import MobileReaderBar from "@/components/reader/MobileReaderBar";
import ReaderSettingsPanel from "@/components/reader/ReaderSettingsPanel";
import TocModal from "@/components/reader/TocModal";
import BookmarksSheet from "@/components/reader/BookmarksSheet";
import FinishedPromptBanner from "@/components/reader/FinishedPromptBanner";
import ErrorBoundary from "@/components/ui/ErrorBoundary";

function ReaderContent() {
  const params = useParams();
  const router = useRouter();
  const bookIdStr = Array.isArray(params.id) ? params.id[0] : params.id;
  const bookId = Number.parseInt(bookIdStr || "0", 10);

  const viewerRef = useRef(null);

  const {
    isFavorite,
    toggleFavorite,
    progressMap,
    updateProgress,
    setBookFinished,
    getBookBookmarks,
    addBookmark,
    updateBookmarkNote,
    removeBookmark,
    recordReadingMinute,
    refreshOfflineBooks,
  } = useLibrary();
  const {
    settings,
    setTheme,
    setFontFamily,
    adjustFontSize,
    adjustLineHeight,
    setFlowMode,
    resetSettings,
  } = useReaderSettings();
  const { showToast } = useToast();

  const [chromeVisible, setChromeVisible] = useState(true);
  const [showTocModal, setShowTocModal] = useState(false);
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);
  const [showBookmarksSheet, setShowBookmarksSheet] = useState(false);

  const savedProgress = progressMap[bookId];
  const isFinished = Boolean(savedProgress?.finished);
  const isFav = isFavorite(bookId);
  const bookBookmarks = getBookBookmarks(bookId);

  const handleProgressChange = useCallback(
    (cfi, percent, snapshot) => {
      updateProgress(bookId, cfi, percent, undefined, snapshot);
    },
    [bookId, updateProgress]
  );

  const handleToggleChrome = () => {
    setChromeVisible((prev) => !prev);
  };

  const handleOfflineStatusChange = useCallback(
    (saved) => {
      refreshOfflineBooks();
      showToast(
        saved ? "Saved for offline reading!" : "Removed offline copy.",
        saved ? "success" : "info"
      );
    },
    [refreshOfflineBooks, showToast]
  );

  const {
    bookMeta,
    loading,
    error,
    progressPercent,
    currentCfi,
    chapterTitle,
    currentHref,
    toc,
    showFinishedPrompt,
    dismissFinishedPrompt,
    isOfflineCached,
    savingOffline,
    toggleOfflineSave,
    goNext,
    goPrev,
    goToLocation,
  } = useEpubReader({
    bookId,
    viewerRef,
    settings,
    initialCfi: savedProgress?.cfi_location,
    isFinished,
    onProgressChange: handleProgressChange,
    onToggleChrome: handleToggleChrome,
    onReadingMinute: recordReadingMinute,
    onOfflineStatusChange: handleOfflineStatusChange,
  });

  useEffect(() => {
    if (bookMeta?.title) {
      document.title = `${bookMeta.title} | Libriya`;
    }
    return () => {
      document.title = "Libriya | Public Domain Ebook Reader";
    };
  }, [bookMeta?.title]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const target = e.target;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (showTocModal || showSettingsDrawer || showBookmarksSheet) return;

      if (e.key === "ArrowLeft" || e.key === "PageUp") {
        goPrev();
      } else if (e.key === "ArrowRight" || e.key === "PageDown") {
        goNext();
      } else if (e.key === "Escape") {
        setChromeVisible(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goNext, goPrev, showTocModal, showSettingsDrawer, showBookmarksSheet]);

  const bookSnapshot = bookMeta
    ? {
        title: bookMeta.title,
        author: formatAuthors(bookMeta.authors),
        cover_url: getCoverUrl(bookMeta),
      }
    : undefined;

  const handleToggleFavorite = async () => {
    const title = bookMeta?.title || `Book #${bookId}`;
    await toggleFavorite({
      book_id: bookId,
      title,
      author: bookMeta ? formatAuthors(bookMeta.authors) : "Public Domain Edition",
      cover_url: bookMeta ? getCoverUrl(bookMeta) : "",
    });
  };

  const handleMarkFinished = async () => {
    dismissFinishedPrompt();
    await setBookFinished(bookId, true, bookSnapshot);
  };

  const handleToggleFlowMode = () => {
    setFlowMode(
      settings.flowMode === "scrolled" ? "paginated" : "scrolled",
      true
    );
  };

  const themeBgClass =
    settings.theme === "sepia"
      ? "bg-[#F4ECD8] text-[#5B4636]"
      : settings.theme === "dark"
      ? "bg-[#141619] text-[#E4E6EB]"
      : "bg-[#FAF7F2] text-[#161A23]";

  return (
    <div
      className={`relative flex h-dvh w-screen flex-col overflow-hidden transition-colors ${themeBgClass}`}
    >
      {/* Top Fixed Reading Progress Bar */}
      <div
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Book reading progress"
        className="fixed left-0 right-0 top-0 z-50 h-1 bg-current/10"
      >
        <div
          className="h-full bg-[var(--color-accent-gold)] transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Top Reader Toolbar */}
      <ReaderToolbar
        visible={chromeVisible}
        title={bookMeta?.title || `Book #${bookId}`}
        chapterTitle={chapterTitle}
        progressPercent={progressPercent}
        flowMode={settings.flowMode}
        isFinished={isFinished}
        isFavorite={isFav}
        onBack={() => router.back()}
        onToggleFlowMode={handleToggleFlowMode}
        onToggleFinished={() => setBookFinished(bookId, !isFinished, bookSnapshot)}
        onToggleFavorite={handleToggleFavorite}
        onToggleDistractionFree={() => setChromeVisible(false)}
      />

      {/* Restore Chrome Pill when in Distraction-Free Mode */}
      {!chromeVisible && (
        <button
          type="button"
          onClick={() => setChromeVisible(true)}
          aria-label="Show reading controls"
          className="fixed right-3 top-3 z-40 flex h-9 items-center gap-1.5 rounded-full border border-current/15 bg-black/40 px-3 text-[11px] font-semibold text-white backdrop-blur-md hover:bg-black/60 transition-colors"
        >
          <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Controls</span>
        </button>
      )}

      {/* Main EPUB Stage */}
      <main
        id="main-content"
        className="relative flex w-full flex-1 items-center justify-center overflow-hidden"
      >
        {loading && (
          <div
            className={`absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 ${themeBgClass}`}
          >
            <div className="relative">
              <Loader2
                className="h-9 w-9 animate-spin text-current opacity-80"
                aria-hidden="true"
              />
              <Sparkles
                className="absolute -right-1 -top-1 h-4 w-4 animate-pulse text-amber-500"
                aria-hidden="true"
              />
            </div>
            <p className="font-serif text-sm font-bold">
              Opening {bookMeta?.title || "ebook"}...
            </p>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="z-20 mx-4 max-w-md rounded-2xl border border-red-500/30 bg-[var(--color-surface-elevated)] p-6 text-center text-[var(--color-ink)] shadow-lg"
          >
            <AlertCircle
              className="mx-auto mb-2 h-8 w-8 text-red-500"
              aria-hidden="true"
            />
            <h2 className="text-sm font-bold">Failed to Load EPUB</h2>
            <p className="mt-1 text-xs text-[var(--color-ink-muted)]">{error}</p>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="mt-4 rounded-lg bg-[var(--color-primary-container)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              Return to Catalog
            </button>
          </div>
        )}

        {/* Desktop Paginated Side Navigation Hotspots */}
        {!loading && !error && settings.flowMode === "paginated" && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous page"
              className="absolute bottom-0 left-0 top-0 z-10 hidden w-16 items-center justify-center bg-gradient-to-r from-black/10 to-transparent opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100 sm:flex"
            >
              <ChevronLeft className="h-8 w-8 text-current opacity-60" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next page"
              className="absolute bottom-0 right-0 top-0 z-10 hidden w-16 items-center justify-center bg-gradient-to-l from-black/10 to-transparent opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100 sm:flex"
            >
              <ChevronRight className="h-8 w-8 text-current opacity-60" aria-hidden="true" />
            </button>
          </>
        )}

        {/* EPUB Canvas */}
        <div
          ref={viewerRef}
          className={`mx-auto h-full w-full max-w-[740px] px-2 py-2 transition-all sm:px-8 sm:py-4 ${
            settings.flowMode === "scrolled"
              ? "overflow-y-auto touch-pan-y"
              : "overflow-hidden"
          }`}
        />
      </main>

      {/* Bottom Touch Reader Bar */}
      <MobileReaderBar
        visible={chromeVisible && !loading && !error}
        flowMode={settings.flowMode}
        progressPercent={progressPercent}
        bookmarkCount={bookBookmarks.length}
        isOfflineCached={isOfflineCached}
        savingOffline={savingOffline}
        hasToc={toc.length > 0}
        onPrev={goPrev}
        onNext={goNext}
        onOpenBookmarks={() => setShowBookmarksSheet(true)}
        onToggleOffline={toggleOfflineSave}
        onOpenToc={() => setShowTocModal(true)}
        onOpenSettings={() => setShowSettingsDrawer(true)}
      />

      {/* Finished Reading Prompt */}
      <FinishedPromptBanner
        visible={showFinishedPrompt}
        bookTitle={bookMeta?.title}
        onMarkFinished={handleMarkFinished}
        onDismiss={dismissFinishedPrompt}
      />

      {/* Appearance & Layout Bottom Sheet */}
      <ReaderSettingsPanel
        open={showSettingsDrawer}
        settings={settings}
        onClose={() => setShowSettingsDrawer(false)}
        onThemeChange={setTheme}
        onFontFamilyChange={setFontFamily}
        onFlowModeChange={(mode) => setFlowMode(mode, true)}
        onAdjustFontSize={adjustFontSize}
        onAdjustLineHeight={adjustLineHeight}
        onReset={resetSettings}
      />

      {/* Table of Contents Bottom Sheet */}
      <TocModal
        open={showTocModal}
        toc={toc}
        currentHref={currentHref}
        onClose={() => setShowTocModal(false)}
        onSelectChapter={goToLocation}
      />

      {/* Bookmarks & Personal Notes Bottom Sheet */}
      <BookmarksSheet
        open={showBookmarksSheet}
        onClose={() => setShowBookmarksSheet(false)}
        bookmarks={bookBookmarks}
        currentCfi={currentCfi}
        chapterTitle={chapterTitle}
        progressPercent={progressPercent}
        onAddBookmark={({ cfi, chapterTitle: ch, progressPercent: pct, note }) =>
          addBookmark({ bookId, cfi, chapterTitle: ch, progressPercent: pct, note })
        }
        onJumpToCfi={goToLocation}
        onUpdateNote={updateBookmarkNote}
        onRemoveBookmark={removeBookmark}
      />
    </div>
  );
}

export default function ReaderPage() {
  return (
    <ErrorBoundary fallbackTitle="Reader Error">
      <ReaderContent />
    </ErrorBoundary>
  );
}
