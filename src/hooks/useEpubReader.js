"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ePub from "epubjs";
import {
  formatAuthors,
  getCoverUrl,
  getEpubProxyUrl,
  parseBookKey,
} from "@/lib/bookUtils";
import {
  deleteOfflineEpub,
  getOfflineEpub,
  saveOfflineEpub,
} from "@/lib/offlineCache";

function getFontCss(fontFamily) {
  if (fontFamily === "sans") return "system-ui, -apple-system, sans-serif";
  if (fontFamily === "mono") return "ui-monospace, SFMono-Regular, monospace";
  return "'Iowan Old Style', Georgia, Cambria, serif";
}

function applyRenditionStyles(rendition, settings) {
  const fontCss = getFontCss(settings.fontFamily);
  const clampedFontSize = Math.min(24, Math.max(14, settings.fontSize));
  const clampedLineHeight = Math.min(2.2, Math.max(1.4, settings.lineHeight));
  const isScrolled = settings.flowMode === "scrolled";

  const sharedBody = {
    "line-height": `${clampedLineHeight} !important`,
    padding: "20px 22px 48px !important",
    margin: "0 auto !important",
    "max-width": "680px !important",
    "overflow-wrap": "break-word !important",
    "overflow-y": isScrolled ? "visible !important" : "hidden !important",
    height: isScrolled ? "auto !important" : "100% !important",
  };

  const sharedParagraph = {
    "line-height": `${clampedLineHeight} !important`,
    "margin-bottom": "1.25em !important",
  };

  rendition.themes.font(fontCss);
  rendition.themes.fontSize(`${clampedFontSize}px`);

  rendition.themes.register("light", {
    body: {
      ...sharedBody,
      background: "#FAF7F2 !important",
      color: "#161A23 !important",
    },
    p: sharedParagraph,
    a: { color: "#2F5D84 !important" },
  });

  rendition.themes.register("sepia", {
    body: {
      ...sharedBody,
      background: "#F4ECD8 !important",
      color: "#5B4636 !important",
    },
    p: sharedParagraph,
    a: { color: "#4A3623 !important" },
  });

  rendition.themes.register("dark", {
    body: {
      ...sharedBody,
      background: "#141619 !important",
      color: "#E4E6EB !important",
    },
    p: sharedParagraph,
    a: { color: "#7CB4E4 !important" },
  });

  rendition.themes.select(settings.theme);
}

export function useEpubReader({
  bookId,
  viewerRef,
  settings,
  initialCfi,
  isFinished,
  onProgressChange,
  onToggleChrome,
  onReadingMinute,
  onOfflineStatusChange,
}) {
  const parsedKey = parseBookKey(bookId);
  const normalizedKey = parsedKey?.key || "";
  const validBookId = Boolean(parsedKey);

  const bookRef = useRef(null);
  const renditionRef = useRef(null);
  const epubCacheRef = useRef(null);
  const currentCfiRef = useRef(initialCfi ?? null);

  const [prevKey, setPrevKey] = useState(normalizedKey);
  const [bookMeta, setBookMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [progressPercent, setProgressPercent] = useState(0);
  const [currentCfi, setCurrentCfi] = useState(initialCfi ?? "");
  const [chapterTitle, setChapterTitle] = useState("");
  const [currentHref, setCurrentHref] = useState("");
  const [toc, setToc] = useState([]);
  const [rawFinishedPrompt, setRawFinishedPrompt] = useState(false);
  const [isOfflineCached, setIsOfflineCached] = useState(false);
  const [savingOffline, setSavingOffline] = useState(false);

  if (normalizedKey !== prevKey) {
    setPrevKey(normalizedKey);
    setBookMeta(null);
    setLoading(true);
    setError(null);
    setProgressPercent(0);
    setCurrentCfi(initialCfi ?? "");
    setChapterTitle("");
    setCurrentHref("");
    setToc([]);
    setRawFinishedPrompt(false);
    setIsOfflineCached(false);
  }

  const settingsRef = useRef(settings);
  const isFinishedRef = useRef(isFinished);
  const promptDismissedRef = useRef(false);
  const bookMetaRef = useRef(bookMeta);
  const onProgressChangeRef = useRef(onProgressChange);
  const onToggleChromeRef = useRef(onToggleChrome);
  const onReadingMinuteRef = useRef(onReadingMinute);
  const onOfflineStatusChangeRef = useRef(onOfflineStatusChange);
  const saveTimerRef = useRef(null);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    isFinishedRef.current = isFinished;
  }, [isFinished]);

  useEffect(() => {
    bookMetaRef.current = bookMeta;
  }, [bookMeta]);

  useEffect(() => {
    onProgressChangeRef.current = onProgressChange;
  }, [onProgressChange]);

  useEffect(() => {
    onToggleChromeRef.current = onToggleChrome;
  }, [onToggleChrome]);

  useEffect(() => {
    onReadingMinuteRef.current = onReadingMinute;
  }, [onReadingMinute]);

  useEffect(() => {
    onOfflineStatusChangeRef.current = onOfflineStatusChange;
  }, [onOfflineStatusChange]);

  useEffect(() => {
    promptDismissedRef.current = false;
    currentCfiRef.current = initialCfi ?? null;
  }, [normalizedKey, initialCfi]);

  // 1. Fetch book metadata in parallel (supports both Gutenberg and Internet Archive!)
  useEffect(() => {
    if (!validBookId) return;
    const controller = new AbortController();

    fetch(`/api/catalog?id=${encodeURIComponent(normalizedKey)}`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (res.ok) return res.json();
        if (parsedKey?.source === "gutenberg") {
          return fetch(`https://gutendex.com/books/${parsedKey.gutenbergId}`, {
            signal: controller.signal,
          }).then((r) => (r.ok ? r.json() : null));
        }
        return null;
      })
      .then((data) => {
        if (data) setBookMeta(data);
      })
      .catch(() => {
        // Non-fatal
      });

    return () => controller.abort();
  }, [normalizedKey, validBookId, parsedKey?.source, parsedKey?.gutenbergId]);

  // 2. Track active reading minutes while book is open and visible
  useEffect(() => {
    if (!validBookId || loading || error) return;
    const interval = setInterval(() => {
      if (
        typeof document !== "undefined" &&
        document.visibilityState === "visible"
      ) {
        onReadingMinuteRef.current?.(1);
      }
    }, 60_000);
    return () => clearInterval(interval);
  }, [validBookId, loading, error]);

  // 3. Apply visual styles live without tearing down rendition
  useEffect(() => {
    if (renditionRef.current) {
      applyRenditionStyles(renditionRef.current, settings);
    }
  }, [
    settings.theme,
    settings.fontFamily,
    settings.fontSize,
    settings.lineHeight,
    settings,
  ]);

  // 4. Load EPUB: IndexedDB cache first (<30ms), then fast proxy + auto-cache!
  useEffect(() => {
    if (!validBookId || !viewerRef.current) return;

    let active = true;
    const fetchController = new AbortController();
    let locationsTimer = null;

    async function initReader() {
      try {
        setLoading(true);
        setError(null);
        viewerRef.current?.replaceChildren();

        let arrayBuffer;
        const offlineRecord = await getOfflineEpub(normalizedKey);
        if (!active) return;

        if (offlineRecord?.buffer) {
          setIsOfflineCached(Boolean(offlineRecord.pinned));
          if (!bookMetaRef.current && offlineRecord.title) {
            setBookMeta({
              id: normalizedKey,
              title: offlineRecord.title,
              authors: offlineRecord.author ? [{ name: offlineRecord.author }] : [],
              formats: offlineRecord.coverUrl
                ? { "image/jpeg": offlineRecord.coverUrl }
                : {},
            });
          }
          epubCacheRef.current = {
            bookKey: normalizedKey,
            buffer: offlineRecord.buffer.slice(0),
          };
          arrayBuffer = offlineRecord.buffer.slice(0);
        } else if (
          epubCacheRef.current &&
          epubCacheRef.current.bookKey === normalizedKey
        ) {
          arrayBuffer = epubCacheRef.current.buffer.slice(0);
        } else {
          const proxyUrl = getEpubProxyUrl(normalizedKey);
          if (!proxyUrl) throw new Error("Unsupported book identifier.");

          const res = await fetch(proxyUrl, { signal: fetchController.signal });
          if (!res.ok) {
            throw new Error(
              `Could not download EPUB file (HTTP ${res.status}).`
            );
          }
          const fetched = await res.arrayBuffer();
          if (!active) return;
          epubCacheRef.current = {
            bookKey: normalizedKey,
            buffer: fetched.slice(0),
          };
          arrayBuffer = fetched;

          // Auto-cache in IndexedDB so repeat opens & layout switches are instant!
          const meta = bookMetaRef.current;
          saveOfflineEpub({
            bookId: normalizedKey,
            buffer: fetched,
            title: meta?.title || "",
            author: meta ? formatAuthors(meta.authors) : "",
            coverUrl: meta ? getCoverUrl(meta) : "",
            pinned: false,
          }).catch(() => {});
        }

        if (!active || !viewerRef.current) return;

        const book = ePub(arrayBuffer);
        bookRef.current = book;

        const isScrolled = settingsRef.current.flowMode === "scrolled";
        const rendition = book.renderTo(viewerRef.current, {
          width: "100%",
          height: "100%",
          spread: "none",
          flow: isScrolled ? "scrolled-doc" : "paginated",
          manager: isScrolled ? "continuous" : "default",
          allowScriptedContent: false,
        });
        renditionRef.current = rendition;

        rendition.hooks.content.register((contents) => {
          const doc = contents?.document;
          if (!doc) return;

          const style = doc.createElement("style");
          style.textContent = isScrolled
            ? "html, body { overflow-y: visible !important; height: auto !important; -webkit-overflow-scrolling: touch !important; }"
            : "html, body { overflow: hidden !important; }";
          doc.head.appendChild(style);

          let touchStartX = 0;
          let touchStartY = 0;
          let touchStartTime = 0;

          doc.addEventListener(
            "touchstart",
            (e) => {
              if (e.touches.length !== 1) return;
              touchStartX = e.touches[0].clientX;
              touchStartY = e.touches[0].clientY;
              touchStartTime = Date.now();
            },
            { passive: true }
          );

          doc.addEventListener(
            "touchend",
            (e) => {
              if (e.changedTouches.length !== 1) return;
              const dx = e.changedTouches[0].clientX - touchStartX;
              const dy = e.changedTouches[0].clientY - touchStartY;
              const dt = Date.now() - touchStartTime;

              if (
                settingsRef.current.flowMode === "paginated" &&
                dt < 500 &&
                Math.abs(dx) > 48 &&
                Math.abs(dx) > Math.abs(dy) * 1.4
              ) {
                if (dx < 0) renditionRef.current?.next();
                else renditionRef.current?.prev();
                return;
              }

              if (dt < 260 && Math.abs(dx) < 12 && Math.abs(dy) < 12) {
                const target = e.target;
                if (target?.closest?.("a, button, input")) return;
                const sel = doc.getSelection?.()?.toString();
                if (sel && sel.trim().length > 0) return;
                onToggleChromeRef.current?.();
              }
            },
            { passive: true }
          );
        });

        applyRenditionStyles(rendition, settingsRef.current);

        const startLocation = currentCfiRef.current || undefined;
        await rendition.display(startLocation);

        if (!active) return;
        setLoading(false);

        locationsTimer = setTimeout(() => {
          book.ready
            .then(() => book.locations.generate(1000))
            .then(() => {
              if (!active || !renditionRef.current) return;
              const loc = renditionRef.current.currentLocation();
              if (loc?.start?.cfi) {
                const pct = Math.round(
                  book.locations.percentageFromCfi(loc.start.cfi) * 100
                );
                setProgressPercent(pct);
              }
            })
            .catch(() => {});
        }, 300);

        book.loaded.navigation
          .then((nav) => {
            if (active && nav?.toc) {
              setToc(nav.toc);
            }
          })
          .catch(() => {});

        rendition.on("relocated", (location) => {
          if (!active) return;
          const cfi = location?.start?.cfi;
          if (!cfi) return;

          let pct = 0;
          if (book.locations && book.locations.length() > 0) {
            pct = Math.round(book.locations.percentageFromCfi(cfi) * 100);
          } else {
            pct = Math.round((location?.start?.percentage || 0) * 100);
          }

          currentCfiRef.current = cfi;
          setCurrentCfi(cfi);
          setProgressPercent(pct);

          if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
          saveTimerRef.current = setTimeout(() => {
            const meta = bookMetaRef.current;
            const snapshot = meta
              ? {
                  title: meta.title,
                  author: formatAuthors(meta.authors),
                  cover_url: getCoverUrl(meta),
                }
              : undefined;
            onProgressChangeRef.current?.(cfi, pct, snapshot);
          }, 500);

          if (
            pct >= 90 &&
            !isFinishedRef.current &&
            !promptDismissedRef.current
          ) {
            setRawFinishedPrompt(true);
          }

          if (location?.start?.href) {
            setCurrentHref(location.start.href);
            const chapter = book.navigation?.get(location.start.href);
            if (chapter?.label) {
              setChapterTitle(chapter.label.trim());
            }
          }
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to render ebook."
          );
          setLoading(false);
        }
      }
    }

    initReader();

    return () => {
      active = false;
      fetchController.abort();
      if (locationsTimer) clearTimeout(locationsTimer);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      try {
        renditionRef.current?.destroy();
        bookRef.current?.destroy();
      } catch {}
      renditionRef.current = null;
      bookRef.current = null;
    };
  }, [normalizedKey, validBookId, settings.flowMode, viewerRef]);

  // 5. Debounced resize
  useEffect(() => {
    let resizeTimer = null;
    const handleResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const rendition = renditionRef.current;
        if (!rendition) return;
        const loc = rendition.currentLocation();
        const savedCfi = loc?.start?.cfi;
        rendition.resize();
        if (savedCfi) rendition.display(savedCfi);
      }, 250);
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);
    return () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
    };
  }, []);

  const goNext = useCallback(() => {
    renditionRef.current?.next();
  }, []);

  const goPrev = useCallback(() => {
    renditionRef.current?.prev();
  }, []);

  const goToLocation = useCallback((target) => {
    if (renditionRef.current && target) {
      renditionRef.current.display(target);
    }
  }, []);

  const dismissFinishedPrompt = useCallback(() => {
    promptDismissedRef.current = true;
    setRawFinishedPrompt(false);
  }, []);

  const toggleOfflineSave = useCallback(async () => {
    if (savingOffline || !normalizedKey) return;
    setSavingOffline(true);
    try {
      if (isOfflineCached) {
        const removed = await deleteOfflineEpub(normalizedKey);
        if (removed) {
          setIsOfflineCached(false);
          onOfflineStatusChangeRef.current?.(false);
        }
      } else if (
        epubCacheRef.current &&
        epubCacheRef.current.bookKey === normalizedKey
      ) {
        const meta = bookMetaRef.current;
        const saved = await saveOfflineEpub({
          bookId: normalizedKey,
          buffer: epubCacheRef.current.buffer,
          title: meta?.title || `Book #${normalizedKey}`,
          author: meta ? formatAuthors(meta.authors) : "Public Domain Edition",
          coverUrl: meta ? getCoverUrl(meta) : "",
          pinned: true,
        });
        if (saved) {
          setIsOfflineCached(true);
          onOfflineStatusChangeRef.current?.(true);
        }
      }
    } finally {
      setSavingOffline(false);
    }
  }, [normalizedKey, isOfflineCached, savingOffline]);

  return {
    bookMeta,
    loading: validBookId ? loading : false,
    error: validBookId ? error : "Invalid book identifier.",
    progressPercent,
    currentCfi,
    chapterTitle,
    currentHref,
    toc,
    showFinishedPrompt: rawFinishedPrompt && !isFinished,
    dismissFinishedPrompt,
    isOfflineCached,
    savingOffline,
    toggleOfflineSave,
    goNext,
    goPrev,
    goToLocation,
  };
}
