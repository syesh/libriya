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
import { deleteOfflineEpub, listOfflineEpubs } from "@/lib/offlineCache";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";

const LibraryContext = createContext(null);

export function LibraryProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [favorites, setFavorites] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [bookmarks, setBookmarks] = useState([]);
  const [readingStats, setReadingStats] = useState(DEFAULT_READING_STATS);
  const [offlineBooks, setOfflineBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  const refreshOfflineBooks = useCallback(async () => {
    const list = await listOfflineEpubs();
    setOfflineBooks(list);
  }, []);

  const refreshLibrary = useCallback(async () => {
    setLoading(true);
    try {
      const [favs, progress, offline] = await Promise.all([
        getFavorites(user),
        getAllProgress(user),
        listOfflineEpubs(),
      ]);
      setFavorites(favs);
      setProgressMap(progress);
      setBookmarks(getAllBookmarks(user));
      setReadingStats(getReadingStats(user));
      setOfflineBooks(offline);
    } catch (err) {
      console.error("Failed to load library data:", err);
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
        const [favs, progress, offline] = await Promise.all([
          getFavorites(user),
          getAllProgress(user),
          listOfflineEpubs(),
        ]);
        if (!active) return;
        setFavorites(favs);
        setProgressMap(progress);
        setBookmarks(getAllBookmarks(user));
        setReadingStats(getReadingStats(user));
        setOfflineBooks(offline);
      } catch (err) {
        console.error("Failed to sync library:", err);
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

  const offlineIds = useMemo(
    () => new Set(offlineBooks.map((b) => String(b.bookId))),
    [offlineBooks]
  );

  const isFavorite = useCallback(
    (bookId) => favoriteIds.has(String(bookId)),
    [favoriteIds]
  );

  const isOffline = useCallback(
    (bookId) => offlineIds.has(String(bookId)),
    [offlineIds]
  );

  const toggleFavorite = useCallback(
    async (book) => {
      const key = String(book.book_id);
      const currentlyFav = favoriteIds.has(key);
      const previousFavorites = favorites;

      if (currentlyFav) {
        setFavorites((prev) => prev.filter((f) => String(f.book_id) !== key));
      } else {
        setFavorites((prev) => [
          { ...book, book_id: key, created_at: new Date().toISOString() },
          ...prev,
        ]);
      }

      try {
        if (currentlyFav) {
          await removeFavoriteRecord(user, key);
          showToast(`Removed "${book.title}" from favorites`, "info");
          return false;
        } else {
          const saved = await addFavoriteRecord(user, { ...book, book_id: key });
          setFavorites((prev) =>
            prev.map((f) => (String(f.book_id) === key ? saved : f))
          );
          showToast(`Added "${book.title}" to favorites`, "success");
          return true;
        }
      } catch {
        setFavorites(previousFavorites);
        showToast("Could not update favorites. Please try again.", "error");
        return currentlyFav;
      }
    },
    [favoriteIds, favorites, user, showToast]
  );

  const updateProgress = useCallback(
    async (bookId, cfiLocation, progressPercent, finished, bookSnapshot) => {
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
        finished ? "Marked as finished!" : "Moved back to currently reading.",
        "success"
      );
    },
    [progressMap, updateProgress, showToast]
  );

  const removeProgress = useCallback(
    async (bookId) => {
      const key = String(bookId);
      await clearBookProgress(user, key);
      setProgressMap((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      showToast("Removed from reading list.", "info");
    },
    [user, showToast]
  );

  // --- Bookmarks & Notes ---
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

  // --- Offline Management ---
  const removeOfflineBook = useCallback(
    async (bookId) => {
      await deleteOfflineEpub(bookId);
      await refreshOfflineBooks();
      showToast("Removed offline copy.", "info");
    },
    [refreshOfflineBooks, showToast]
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
      offlineBooks,
      offlineIds,
      loading,
      isFavorite,
      isOffline,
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
      refreshOfflineBooks,
      removeOfflineBook,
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
      offlineBooks,
      offlineIds,
      loading,
      isFavorite,
      isOffline,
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
      refreshOfflineBooks,
      removeOfflineBook,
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
