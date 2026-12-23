"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertCircle, ChevronLeft, ChevronRight, Loader2, Sparkles, } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLibrary } from "@/context/LibraryContext";
import { useReaderSettings } from "@/context/ReaderSettingsContext";
import { useEpubReader } from "@/hooks/useEpubReader";
import { formatAuthors, getCoverUrl } from "@/lib/bookUtils";
import ReaderToolbar from "@/components/reader/ReaderToolbar";
import ReaderSettingsPanel from "@/components/reader/ReaderSettingsPanel";
import TocModal from "@/components/reader/TocModal";
import FinishedPromptBanner from "@/components/reader/FinishedPromptBanner";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
function ReaderContent() {
    const params = useParams();
    const router = useRouter();
    const bookIdStr = Array.isArray(params.id) ? params.id[0] : params.id;
    const bookId = Number.parseInt(bookIdStr || "0", 10);
    const viewerRef = useRef(null);
    const { user, openAuthModal } = useAuth();
    const { isFavorite, toggleFavorite, progressMap, updateProgress, setBookFinished } = useLibrary();
    const { settings, setTheme, setFontFamily, adjustFontSize, adjustLineHeight, setFlowMode, resetSettings, } = useReaderSettings();
    const [showTocModal, setShowTocModal] = useState(false);
    const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);
    const savedProgress = progressMap[bookId];
    const isFinished = Boolean(savedProgress?.finished);
    const isFav = isFavorite(bookId);
    const handleProgressChange = useCallback((cfi, percent) => {
        updateProgress(bookId, cfi, percent);
    }, [bookId, updateProgress]);
    const { bookMeta, loading, error, progressPercent, chapterTitle, currentHref, toc, showFinishedPrompt, dismissFinishedPrompt, goNext, goPrev, goToHref, } = useEpubReader({
        bookId,
        viewerRef,
        settings,
        initialCfi: savedProgress?.cfi_location,
        isFinished,
        onProgressChange: handleProgressChange,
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
            if (target &&
                (target.tagName === "INPUT" ||
                    target.tagName === "TEXTAREA" ||
                    target.isContentEditable)) {
                return;
            }
            if (showTocModal)
                return;
            if (e.key === "ArrowLeft" || e.key === "PageUp") {
                goPrev();
            }
            else if (e.key === "ArrowRight" || e.key === "PageDown") {
                goNext();
            }
            else if (e.key === "Escape") {
                setShowSettingsDrawer(false);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [goNext, goPrev, showTocModal]);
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
        await setBookFinished(bookId, true);
    };
    const handleToggleFlowMode = () => {
        setFlowMode(settings.flowMode === "scrolled" ? "paginated" : "scrolled", true);
    };
    const themeBgClass = settings.theme === "sepia"
        ? "bg-[#F4ECD8] text-[#5B4636]"
        : settings.theme === "dark"
            ? "bg-[#141619] text-[#E4E6EB]"
            : "bg-[#FAF9F6] text-[#1A1C1A]";
    return (<div className={`relative flex h-screen w-screen flex-col overflow-hidden transition-colors ${themeBgClass}`}>
      {/* Top Fixed Reading Progress Bar */}
      <div role="progressbar" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100} aria-label="Book reading progress" className="fixed left-0 right-0 top-0 z-50 h-1 bg-black/10">
        <div className="h-full bg-[var(--color-primary-container)] transition-all duration-300" style={{ width: `${progressPercent}%` }}/>
      </div>

      {/* Reader Toolbar */}
      <ReaderToolbar title={bookMeta?.title || `Book #${bookId}`} chapterTitle={chapterTitle} progressPercent={progressPercent} flowMode={settings.flowMode} isGuest={!user} isFinished={isFinished} isFavorite={isFav} hasToc={toc.length > 0} isSettingsOpen={showSettingsDrawer} onBack={() => router.back()} onToggleFlowMode={handleToggleFlowMode} onToggleFinished={() => setBookFinished(bookId, !isFinished)} onToggleFavorite={handleToggleFavorite} onOpenToc={() => setShowTocModal(true)} onToggleSettings={() => setShowSettingsDrawer((prev) => !prev)} onSignInClick={() => openAuthModal("login")}/>

      {/* Main EPUB Stage */}
      <main id="main-content" className="relative flex w-full flex-1 items-center justify-center overflow-hidden">
        {loading && (<div className={`absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 ${themeBgClass}`}>
            <div className="relative">
              <Loader2 className="h-9 w-9 animate-spin text-current opacity-80" aria-hidden="true"/>
              <Sparkles className="absolute -right-1 -top-1 h-4 w-4 animate-pulse text-amber-500" aria-hidden="true"/>
            </div>
            <p className="font-serif text-sm font-bold">
              Opening {bookMeta?.title || "ebook"}...
            </p>
          </div>)}

        {error && (<div role="alert" className="z-20 max-w-md rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-900 shadow-md">
            <AlertCircle className="mx-auto mb-2 h-8 w-8 text-red-500" aria-hidden="true"/>
            <h2 className="text-sm font-bold">Failed to Load EPUB</h2>
            <p className="mt-1 text-xs text-red-700">{error}</p>
            <button type="button" onClick={() => router.push("/")} className="mt-4 rounded-lg bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700">
              Return to Catalog
            </button>
          </div>)}

        {/* Paginated Side Navigation Buttons */}
        {!loading && !error && settings.flowMode === "paginated" && (<>
            <button type="button" onClick={goPrev} aria-label="Previous page" className="absolute bottom-0 left-0 top-0 z-10 flex w-12 items-center justify-center bg-gradient-to-r from-black/10 to-transparent opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100 sm:w-16">
              <ChevronLeft className="h-8 w-8 text-current opacity-60" aria-hidden="true"/>
            </button>

            <button type="button" onClick={goNext} aria-label="Next page" className="absolute bottom-0 right-0 top-0 z-10 flex w-12 items-center justify-center bg-gradient-to-l from-black/10 to-transparent opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100 sm:w-16">
              <ChevronRight className="h-8 w-8 text-current opacity-60" aria-hidden="true"/>
            </button>
          </>)}

        {/* EPUB Canvas */}
        <div ref={viewerRef} className={`mx-auto h-full w-full max-w-[740px] px-4 py-6 transition-all sm:px-8 ${settings.flowMode === "scrolled"
            ? "overflow-y-auto touch-pan-y"
            : "overflow-hidden"}`}/>
      </main>

      {/* Finished Reading Prompt */}
      <FinishedPromptBanner visible={showFinishedPrompt} bookTitle={bookMeta?.title} onMarkFinished={handleMarkFinished} onDismiss={dismissFinishedPrompt}/>

      {/* Appearance & Layout Drawer */}
      <ReaderSettingsPanel open={showSettingsDrawer} settings={settings} onClose={() => setShowSettingsDrawer(false)} onThemeChange={setTheme} onFontFamilyChange={setFontFamily} onFlowModeChange={(mode) => setFlowMode(mode, true)} onAdjustFontSize={adjustFontSize} onAdjustLineHeight={adjustLineHeight} onReset={resetSettings}/>

      {/* Table of Contents Modal */}
      <TocModal open={showTocModal} toc={toc} currentHref={currentHref} onClose={() => setShowTocModal(false)} onSelectChapter={goToHref}/>
    </div>);
}
export default function ReaderPage() {
    return (<ErrorBoundary fallbackTitle="Reader Error">
      <ReaderContent />
    </ErrorBoundary>);
}
