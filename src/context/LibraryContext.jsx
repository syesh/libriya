"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  addFavoriteRecord,
  clearBookProgress,
  computeReadingStreak,
  DEFAULT_READING_STATS,
  getAllBookmarks,
  getAllProgress,
  getBookmarksStorageKey,
  getFavorites,
  getLocalDateKey,
  getReadingStats,
  getStatsStorageKey,
  LOCAL_STORAGE_KEY,
  removeFavoriteRecord,
  saveBookProgress,
  saveBookmarksList,
  saveReadingStats,
} from "@/lib/storage";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";

const LibraryContext = createContext(null);

export function LibraryProvider({ children }) {
  const { user, loading: authLoading, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [favorites, setFavorites] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [bookmarks, setBookmarks] = useState([]);
  const [readingStats, setReadingStats] = useState(DEFAULT_READING_STATS);
  const [loading, setLoading] = useState(true);

  const refreshLibrary = useCallback(async () => {
    setLoading(true);
    try {
      const [savedBooks, progress] = await Promise.all([
        user ? getFavorites(user) : Promise.resolve([]),
        user ? getAllProgress(user) : Promise.resolve({}),
      ]);
      setFavorites(savedBooks);
      setProgressMap(progress);
      setBookmarks(getAllBookmarks(user));
      setReadingStats(getReadingStats(user));
    } catch (err) {
      console.error("Failed to load shelf data:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    let active = true;

    (async () => {
      setLoading(true);
      try {
        const [savedBooks, progress] = await Promise.all([
          user ? getFavorites(user) : Promise.resolve([]),
          user ? getAllProgress(user) : Promise.resolve({}),
        ]);
        if (!active) return;
        setFavorites(savedBooks);
        setProgressMap(progress);
        setBookmarks(getAllBookmarks(user));
        setReadingStats(getReadingStats(user));
      } catch (err) {
        console.error("Failed to sync shelf:", err);
      } finally {
        if (active) setLoading(false);
      }
    })();

    const handleStorage = (e) => {
      if (
        e.key === LOCAL_STORAGE_KEY ||
        e.key === "libriya_progress_guest" ||
        e.key === getBookmarksStorageKey(user) ||
        e.key === getStatsStorageKey(user) ||
        (user &&
          (e.key === `libriya_progress_${user.id}` ||
            e.key === `libriya_favorites_${user.id}`))
      ) {
        refreshLibrary();
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => {
      active = false;
      window.removeEventListener("storage", handleStorage);
    };
  }, [user, authLoading, refreshLibrary]);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((f) => String(f.book_id))),
    [favorites]
  );

  const isFavorite = useCallback(
    (bookId) => favoriteIds.has(String(bookId)),
    [favoriteIds]
  );

  const toggleFavorite = useCallback(
    async (book) => {
      if (!user) {
        showToast("Sign in to save books to My Shelf.", "info");
        openAuthModal("login");
        return false;
      }

      const key = String(book.book_id);
      const currentlySaved = favoriteIds.has(key);
      const previousSaved = favorites;

      if (currentlySaved) {
        setFavorites((prev) => prev.filter((f) => String(f.book_id) !== key));
      } else {
        setFavorites((prev) => [
          { ...book, book_id: key, created_at: new Date().toISOString() },
          ...prev,
        ]);
      }

      try {
        if (currentlySaved) {
          await removeFavoriteRecord(user, key);
          const existingProg = progressMap[key];
          if (
            existingProg &&
            !existingProg.finished &&
            (existingProg.progress_percent || 0) === 0
          ) {
            await clearBookProgress(user, key);
            setProgressMap((prev) => {
              const next = { ...prev };
              delete next[key];
              return next;
            });
          }
          showToast(`Removed "${book.title}" from My Shelf`, "info");
          return false;
        } else {
          const saved = await addFavoriteRecord(user, { ...book, book_id: key });
          setFavorites((prev) =>
            prev.map((f) => (String(f.book_id) === key ? saved : f))
          );
          if (!progressMap[key]) {
            const initialProg = await saveBookProgress(
              user,
              key,
              "",
              0,
              false,
              null,
              {
                title: book.title,
                author: book.author,
                cover_url: book.cover_url,
              }
            );
            setProgressMap((prev) => ({ ...prev, [key]: initialProg }));
          }
          showToast(`Saved "${book.title}" to My Shelf`, "success");
          return true;
        }
      } catch {
        setFavorites(previousSaved);
        showToast("Could not update My Shelf. Please try again.", "error");
        return currentlySaved;
      }
    },
    [favoriteIds, favorites, progressMap, user, showToast, openAuthModal]
  );

  const updateProgress = useCallback(
    async (bookId, cfiLocation, progressPercent, finished, bookSnapshot) => {
      if (!user) return;
      const key = String(bookId);
      const existing = progressMap[key] ?? null;
      const saved = await saveBookProgress(
        user,
        key,
        cfiLocation,
        progressPercent,
        finished,
        existing,
        bookSnapshot
      );
      setProgressMap((prev) => ({ ...prev, [key]: saved }));
    },
    [user, progressMap]
  );

  const setBookFinished = useCallback(
    async (bookId, finished, bookSnapshot) => {
      if (!user) {
        showToast(
          "Sign in to track Currently Reading and Finished books.",
          "info"
        );
        openAuthModal("login");
        return;
      }
      const key = String(bookId);
      const existing = progressMap[key] ?? null;
      const cfi = existing?.cfi_location || "";
      const pct = finished
        ? 100
        : existing?.progress_percent && existing.progress_percent < 100
        ? existing.progress_percent
        : 0;
      await updateProgress(key, cfi, pct, finished, bookSnapshot);
      showToast(
        finished ? "Marked as finished." : "Moved back to currently reading.",
        "success"
      );
    },
    [user, progressMap, updateProgress, showToast, openAuthModal]
  );

  const removeProgress = useCallback(
    async (bookId) => {
      if (!user) return;
      const key = String(bookId);
      await clearBookProgress(user, key);
      setProgressMap((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      showToast("Removed from My Shelf.", "info");
    },
    [user, showToast]
  );

  // --- Margin Notes & Bookmarks ---
  const addBookmark = useCallback(
    ({ bookId, cfi, chapterTitle = "", progressPercent = 0, note = "" }) => {
      if (!cfi) return null;
      const id =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `bm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      const record = {
        id,
        bookId: String(bookId),
        cfi,
        chapterTitle: chapterTitle.trim(),
        progressPercent: Math.round(progressPercent),
        note: note.trim().slice(0, 500),
        createdAt: new Date().toISOString(),
      };

      setBookmarks((prev) => {
        const next = [record, ...prev];
        saveBookmarksList(user, next);
        return next;
      });
      showToast("Bookmark saved.", "success");
      return record;
    },
    [user, showToast]
  );

  const updateBookmarkNote = useCallback(
    (bookmarkId, note) => {
      setBookmarks((prev) => {
        const next = prev.map((b) =>
          b.id === bookmarkId ? { ...b, note: note.trim().slice(0, 500) } : b
        );
        saveBookmarksList(user, next);
        return next;
      });
      showToast("Note updated.", "success");
    },
    [user, showToast]
  );

  const removeBookmark = useCallback(
    (bookmarkId) => {
      setBookmarks((prev) => {
        const next = prev.filter((b) => b.id !== bookmarkId);
        saveBookmarksList(user, next);
        return next;
      });
      showToast("Bookmark removed.", "info");
    },
    [user, showToast]
  );

  const getBookBookmarks = useCallback(
    (bookId) => bookmarks.filter((b) => String(b.bookId) === String(bookId)),
    [bookmarks]
  );

  // --- Reading Time, Goals & Streak ---
  const recordReadingMinute = useCallback(
    (deltaMinutes = 1) => {
      const todayKey = getLocalDateKey();
      setReadingStats((prev) => {
        const currentToday = prev.dailyMinutes?.[todayKey] || 0;
        const next = {
          ...prev,
          dailyMinutes: {
            ...prev.dailyMinutes,
            [todayKey]: currentToday + deltaMinutes,
          },
        };
        saveReadingStats(user, next);
        return next;
      });
    },
    [user]
  );

  const setDailyGoalMinutes = useCallback(
    (minutes) => {
      const clamped = Math.min(240, Math.max(5, Math.round(minutes)));
      setReadingStats((prev) => {
        const next = { ...prev, dailyGoalMinutes: clamped };
        saveReadingStats(user, next);
        return next;
      });
      showToast(`Daily reading goal set to ${clamped} min.`, "success");
    },
    [user, showToast]
  );

  const todayMinutes = useMemo(() => {
    const key = getLocalDateKey();
    return readingStats.dailyMinutes?.[key] || 0;
  }, [readingStats]);

  const readingStreak = useMemo(
    () => computeReadingStreak(readingStats.dailyMinutes),
    [readingStats]
  );

  const totalMinutesRead = useMemo(
    () =>
      Object.values(readingStats.dailyMinutes || {}).reduce(
        (sum, mins) => sum + (Number(mins) || 0),
        0
      ),
    [readingStats]
  );

  const value = useMemo(
    () => ({
      favorites,
      favoriteIds,
      progressMap,
      bookmarks,
      readingStats,
      todayMinutes,
      readingStreak,
      totalMinutesRead,
      loading,
      isFavorite,
      toggleFavorite,
      updateProgress,
      setBookFinished,
      removeProgress,
      addBookmark,
      updateBookmarkNote,
      removeBookmark,
      getBookBookmarks,
      recordReadingMinute,
      setDailyGoalMinutes,
      refreshLibrary,
    }),
    [
      favorites,
      favoriteIds,
      progressMap,
      bookmarks,
      readingStats,
      todayMinutes,
      readingStreak,
      totalMinutesRead,
      loading,
      isFavorite,
      toggleFavorite,
      updateProgress,
      setBookFinished,
      removeProgress,
      addBookmark,
      updateBookmarkNote,
      removeBookmark,
      getBookBookmarks,
      recordReadingMinute,
      setDailyGoalMinutes,
      refreshLibrary,
    ]
  );

  return (
    <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
  );
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) {
    throw new Error("useLibrary must be used within a LibraryProvider");
  }
  return ctx;
}
