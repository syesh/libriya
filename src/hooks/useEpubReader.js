"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ePub from "epubjs";
import {
  formatAuthors,
  getCoverUrl,
  getEpubProxyUrl,
  parseBookKey,
} from "@/lib/bookUtils";

function getFontCss(fontFamily) {
  if (fontFamily === "sans") {
    return "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";
  }
  if (fontFamily === "mono") {
    return "ui-monospace, SFMono-Regular, Menlo, monospace";
  }
  return "'Newsreader', 'Iowan Old Style', 'Palatino Linotype', Georgia, Cambria, serif";
}

function applyRenditionStyles(rendition, settings) {
  const fontCss = getFontCss(settings.fontFamily);
  const clampedFontSize = Math.min(24, Math.max(14, settings.fontSize));
  const clampedLineHeight = Math.min(2.2, Math.max(1.4, settings.lineHeight));
  const isScrolled = settings.flowMode === "scrolled";

  const sharedBody = {
    "line-height": `${clampedLineHeight} !important`,
    padding: "16px 20px 36px !important",
    margin: "0 auto !important",
    "max-width": "60ch !important",
    "overflow-wrap": "break-word !important",
    "text-rendering": "optimizeLegibility !important",
    "-webkit-font-smoothing": "antialiased !important",
    "overflow-y": isScrolled ? "visible !important" : "hidden !important",
    height: isScrolled ? "auto !important" : "100% !important",
  };

  const sharedParagraph = {
    "line-height": `${clampedLineHeight} !important`,
    "margin-bottom": "1.1em !important",
    "text-align": "left !important",
  };

  const sharedHeading = {
    "font-family": "'Newsreader', 'Iowan Old Style', Georgia, serif !important",
    "font-weight": "500 !important",
    "letter-spacing": "-0.01em !important",
    "line-height": "1.25 !important",
    "margin-top": "1.6em !important",
    "margin-bottom": "0.85em !important",
  };

  const sharedBlockquote = {
    "border-left": "2px solid rgba(134, 83, 20, 0.45) !important",
    "padding-left": "1.15em !important",
    "margin-left": "0 !important",
    "font-style": "italic !important",
    opacity: "0.9 !important",
  };

  const sharedImage = {
    "max-width": "100% !important",
    height: "auto !important",
    display: "block !important",
    margin: "1.25em auto !important",
  };

  rendition.themes.font(fontCss);
  rendition.themes.fontSize(`${clampedFontSize}px`);

  rendition.themes.register("light", {
    body: {
      ...sharedBody,
      background: "#FDFBF7 !important",
      color: "#1D1C19 !important",
    },
    p: sharedParagraph,
    "h1, h2, h3": { ...sharedHeading, color: "#002046 !important" },
    blockquote: sharedBlockquote,
    img: sharedImage,
    a: { color: "#1B365D !important" },
  });

  rendition.themes.register("sepia", {
    body: {
      ...sharedBody,
      background: "#F7F0E0 !important",
      color: "#4A3728 !important",
    },
    p: sharedParagraph,
    "h1, h2, h3": { ...sharedHeading, color: "#362519 !important" },
    blockquote: sharedBlockquote,
    img: sharedImage,
    a: { color: "#774707 !important" },
  });

  rendition.themes.register("dark", {
    body: {
      ...sharedBody,
      background: "#16181E !important",
      color: "#E6E2DA !important",
    },
    p: sharedParagraph,
    "h1, h2, h3": { ...sharedHeading, color: "#F3EFE8 !important" },
    blockquote: sharedBlockquote,
    img: sharedImage,
    a: { color: "#9BC0F0 !important" },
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
  }

  const settingsRef = useRef(settings);
  const isFinishedRef = useRef(isFinished);
  const promptDismissedRef = useRef(false);
  const bookMetaRef = useRef(bookMeta);
  const onProgressChangeRef = useRef(onProgressChange);
  const onToggleChromeRef = useRef(onToggleChrome);
  const onReadingMinuteRef = useRef(onReadingMinute);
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
        if (
          epubCacheRef.current &&
          epubCacheRef.current.bookKey === normalizedKey
        ) {
          arrayBuffer = epubCacheRef.current.buffer.slice(0);
        } else {
          const proxyUrl = getEpubProxyUrl(normalizedKey);
          if (!proxyUrl) throw new Error("Unsupported book identifier.");

          const res = await fetch(proxyUrl, {
            signal: fetchController.signal,
            cache: "force-cache",
          });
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
          allowPopups: false,
        });
        renditionRef.current = rendition;

        rendition.hooks.content.register((contents) => {
          const doc = contents?.document;
          if (!doc) return;

          // Defense-in-depth EPUB DOM sanitization: remove active/dangerous nodes & unsafe URIs
          doc
            .querySelectorAll(
              'script, iframe, object, embed, applet, base, form, meta[http-equiv="refresh" i]'
            )
            .forEach((node) => node.remove());

          doc.querySelectorAll("*").forEach((el) => {
            for (const attr of Array.from(el.attributes || [])) {
              const name = attr.name.toLowerCase();
              const val = (attr.value || "").trim().toLowerCase();
              if (name.startsWith("on")) {
                el.removeAttribute(attr.name);
              } else if (
                (name === "href" || name === "src" || name === "xlink:href") &&
                (val.startsWith("javascript:") ||
                  val.startsWith("vbscript:") ||
                  val.startsWith("data:text/html"))
              ) {
                el.removeAttribute(attr.name);
              }
            }
          });

          doc.querySelectorAll('a[href^="http://"], a[href^="https://"]').forEach((a) => {
            a.setAttribute("rel", "noopener noreferrer");
            a.setAttribute("target", "_blank");
          });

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
    goNext,
    goPrev,
    goToLocation,
  };
}
