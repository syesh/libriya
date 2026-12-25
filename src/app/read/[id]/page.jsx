"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Minimize2,
} from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { useReaderSettings } from "@/context/ReaderSettingsContext";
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
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const bookId = rawId ? decodeURIComponent(rawId) : "";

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
  });

  useEffect(() => {
    if (bookMeta?.title) {
      document.title = `${bookMeta.title} — Libriya`;
    }
    return () => {
      document.title = "Libriya — A Quiet Digital Library";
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

  const authorName = bookMeta ? formatAuthors(bookMeta.authors) : "";
  const bookTitle = bookMeta?.title || "Reading";

  const bookSnapshot = bookMeta
    ? {
        title: bookMeta.title,
        author: authorName,
        cover_url: getCoverUrl(bookMeta),
      }
    : undefined;

  const handleToggleFavorite = async () => {
    await toggleFavorite({
      book_id: bookId,
      title: bookTitle,
      author: authorName || "Classic Author",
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

  // Warm reading desk backdrop vs elevated printed page sheet
  const deskThemeClass =
    settings.theme === "sepia"
      ? "bg-[#E8DCC5] text-[#4A3728]"
      : settings.theme === "dark"
      ? "bg-[#0D0F13] text-[#E6E2DA]"
      : "bg-[#EFEAE0] text-[#1D1C19]";

  const sheetThemeClass =
    settings.theme === "sepia"
      ? "bg-[#F7F0E0] text-[#4A3728]"
      : settings.theme === "dark"
      ? "bg-[#16181E] text-[#E6E2DA]"
      : "bg-[#FDFBF7] text-[#1D1C19]";

  return (
    <div
      className={`relative flex h-dvh w-screen flex-col overflow-hidden transition-colors duration-300 ${deskThemeClass}`}
    >
      {/* Whisper-Quiet Top Reading Header */}
      <ReaderToolbar
        visible={chromeVisible}
        title={bookMeta?.title || ""}
        chapterTitle={chapterTitle}
        isFinished={isFinished}
        isFavorite={isFav}
        onBack={() => {
          if (typeof window !== "undefined" && window.history.length > 1) {
            router.back();
          } else {
            router.push("/");
          }
        }}
        onToggleFinished={() => setBookFinished(bookId, !isFinished, bookSnapshot)}
        onToggleFavorite={handleToggleFavorite}
        onToggleDistractionFree={() => setChromeVisible(false)}
      />

      {/* Subtle Exit Focus Mode Pill */}
      {!chromeVisible && (
        <button
          type="button"
          onClick={() => setChromeVisible(true)}
          aria-label="Exit focus mode"
          className="fixed right-4 top-4 z-40 inline-flex h-9 items-center gap-1.5 rounded-full border border-current/15 bg-black/45 px-3.5 text-xs font-medium text-white backdrop-blur-md transition-all hover:bg-black/65"
        >
          <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Exit Focus</span>
        </button>
      )}

      {/* Elevated Book Page Stage on Warm Reading Desk */}
      <main
        id="main-content"
        className={`relative flex flex-1 items-center justify-center overflow-hidden px-2 sm:px-8 lg:px-16 transition-all duration-300 ${
          chromeVisible ? "pb-20 pt-1 sm:pb-24 sm:pt-2" : "py-3 sm:py-6"
        }`}
      >
        <div className="relative flex h-full w-full max-w-[740px] items-center justify-center">
          {/* Outer Desk-Surface Page-Turn Chevrons (never overlap text!) */}
          {!loading && !error && settings.flowMode === "paginated" && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous page"
                className="absolute -left-14 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full opacity-55 transition-all hover:bg-current/8 hover:opacity-100 focus-visible:opacity-100 lg:flex"
              >
                <ChevronLeft className="h-6 w-6" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={goNext}
                aria-label="Next page"
                className="absolute -right-14 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full opacity-55 transition-all hover:bg-current/8 hover:opacity-100 focus-visible:opacity-100 lg:flex"
              >
                <ChevronRight className="h-6 w-6" aria-hidden="true" />
              </button>
            </>
          )}

          {/* Elevated Finely Printed Archival Paper Sheet */}
          <article
            className={`book-sheet-shadow relative flex h-full w-full flex-col overflow-hidden rounded-[4px] transition-colors duration-300 ${sheetThemeClass}`}
          >
            {/* Subtle Inner Page Running Header */}
            {!loading && !error && (
              <div className="mx-5 flex shrink-0 items-center justify-between border-b border-current/10 pb-2.5 pt-4 font-serif text-[11px] italic tracking-wide opacity-60 sm:mx-12 sm:pt-5">
                <span className="truncate pr-4">
                  {chapterTitle || bookTitle}
                </span>
                <span className="shrink-0">{authorName}</span>
              </div>
            )}

            {/* Loading Veil */}
            {loading && (
              <div
                className={`absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 ${sheetThemeClass}`}
              >
                <Loader2
                  className="h-7 w-7 animate-spin opacity-65"
                  aria-hidden="true"
                />
                <p className="font-serif text-base font-medium opacity-80">
                  Opening {bookMeta?.title || "book"}&hellip;
                </p>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="z-20 m-auto max-w-md px-6 text-center">
                <AlertCircle
                  className="mx-auto mb-3 h-8 w-8 text-red-600"
                  aria-hidden="true"
                />
                <h2 className="font-serif text-lg font-semibold">
                  Unable to Open Book
                </h2>
                <p className="mt-1.5 text-xs opacity-70">{error}</p>
                <button
                  type="button"
                  onClick={() => router.push("/")}
                  className="mt-5 h-10 rounded-lg bg-[var(--color-primary-container)] px-5 text-xs font-semibold text-white hover:bg-[var(--color-primary-hover)] transition-colors"
                >
                  Return to Library
                </button>
              </div>
            )}

            {/* EPUB Typeset Text Canvas */}
            <div
              ref={viewerRef}
              className={`min-h-0 flex-1 px-2 py-2 sm:px-8 sm:py-3 ${
                settings.flowMode === "scrolled"
                  ? "overflow-y-auto touch-pan-y"
                  : "overflow-hidden"
              }`}
            />

            {/* Quiet Running Book Folio Footer */}
            {!loading && !error && (
              <footer className="mx-5 shrink-0 pb-4 pt-2 sm:mx-12 sm:pb-5">
                <div
                  role="progressbar"
                  aria-valuenow={progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Reading progress"
                  className="mb-2 h-[1.5px] w-full overflow-hidden rounded-full bg-current/10"
                >
                  <div
                    className="h-full bg-[var(--color-accent-gold)]/85 transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] tracking-wider opacity-60">
                  <span className="font-mono tabular-nums">
                    {progressPercent}% read
                  </span>
                  <span className="truncate pl-4 font-serif italic text-xs">
                    {bookTitle}
                  </span>
                </div>
              </footer>
            )}
          </article>
        </div>
      </main>

      {/* Sculpted Floating Reading Dock */}
      <MobileReaderBar
        visible={chromeVisible && !loading && !error}
        theme={settings.theme}
        flowMode={settings.flowMode}
        bookmarkCount={bookBookmarks.length}
        hasToc={toc.length > 0}
        onPrev={goPrev}
        onNext={goNext}
        onToggleFlowMode={handleToggleFlowMode}
        onOpenBookmarks={() => setShowBookmarksSheet(true)}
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

      {/* Typography & Paper Surface Sheet */}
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

      {/* Table of Contents Sheet */}
      <TocModal
        open={showTocModal}
        toc={toc}
        currentHref={currentHref}
        onClose={() => setShowTocModal(false)}
        onSelectChapter={goToLocation}
      />

      {/* Margin Notes & Bookmarks Sheet */}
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
