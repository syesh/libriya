"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, } from "react";
import { addFavoriteRecord, clearBookProgress, getAllProgress, getFavorites, LOCAL_STORAGE_KEY, removeFavoriteRecord, saveBookProgress, } from "@/lib/storage";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";
const LibraryContext = createContext(null);
export function LibraryProvider({ children }) {
    const { user, loading: authLoading } = useAuth();
    const { showToast } = useToast();
    const [favorites, setFavorites] = useState([]);
    const [progressMap, setProgressMap] = useState({});
    const [loading, setLoading] = useState(true);
    const refreshLibrary = useCallback(async () => {
        setLoading(true);
        try {
            const [favs, progress] = await Promise.all([
                getFavorites(user),
                getAllProgress(user),
            ]);
            setFavorites(favs);
            setProgressMap(progress);
        }
        catch (err) {
            console.error("Failed to load library data:", err);
        }
        finally {
            setLoading(false);
        }
    }, [user]);
    useEffect(() => {
        if (authLoading)
            return;
        let active = true;
        (async () => {
            setLoading(true);
            try {
                const [favs, progress] = await Promise.all([
                    getFavorites(user),
                    getAllProgress(user),
                ]);
                if (!active)
                    return;
                setFavorites(favs);
                setProgressMap(progress);
            }
            catch (err) {
                console.error("Failed to sync library:", err);
            }
            finally {
                if (active)
                    setLoading(false);
            }
        })();
        const handleStorage = (e) => {
            if (e.key === LOCAL_STORAGE_KEY ||
                e.key === "libriya_progress_guest" ||
                (user && (e.key === `libriya_progress_${user.id}` || e.key === `libriya_favorites_${user.id}`))) {
                refreshLibrary();
            }
        };
        window.addEventListener("storage", handleStorage);
        return () => {
            active = false;
            window.removeEventListener("storage", handleStorage);
        };
    }, [user, authLoading, refreshLibrary]);
    const favoriteIds = useMemo(() => new Set(favorites.map((f) => f.book_id)), [favorites]);
    const isFavorite = useCallback((bookId) => favoriteIds.has(bookId), [favoriteIds]);
    const toggleFavorite = useCallback(async (book) => {
        const currentlyFav = favoriteIds.has(book.book_id);
        const previousFavorites = favorites;
        // Optimistic update
        if (currentlyFav) {
            setFavorites((prev) => prev.filter((f) => f.book_id !== book.book_id));
        }
        else {
            setFavorites((prev) => [
                { ...book, created_at: new Date().toISOString() },
                ...prev,
            ]);
        }
        try {
            if (currentlyFav) {
                await removeFavoriteRecord(user, book.book_id);
                showToast(`Removed "${book.title}" from favorites`, "info");
                return false;
            }
            else {
                const saved = await addFavoriteRecord(user, book);
                setFavorites((prev) => prev.map((f) => (f.book_id === book.book_id ? saved : f)));
                showToast(`Added "${book.title}" to favorites`, "success");
                return true;
            }
        }
        catch {
            // Rollback on failure
            setFavorites(previousFavorites);
            showToast("Could not update favorites. Please try again.", "error");
            return currentlyFav;
        }
    }, [favoriteIds, favorites, user, showToast]);
    const updateProgress = useCallback(async (bookId, cfiLocation, progressPercent, finished) => {
        const existing = progressMap[bookId] ?? null;
        const saved = await saveBookProgress(user, bookId, cfiLocation, progressPercent, finished, existing);
        setProgressMap((prev) => ({ ...prev, [bookId]: saved }));
    }, [user, progressMap]);
    const setBookFinished = useCallback(async (bookId, finished) => {
        const existing = progressMap[bookId] ?? null;
        const cfi = existing?.cfi_location || "";
        const pct = finished
            ? 100
            : existing?.progress_percent && existing.progress_percent < 100
                ? existing.progress_percent
                : 0;
        await updateProgress(bookId, cfi, pct, finished);
        showToast(finished
            ? "Marked as finished!"
            : "Moved back to currently reading.", "success");
    }, [progressMap, updateProgress, showToast]);
    const removeProgress = useCallback(async (bookId) => {
        await clearBookProgress(user, bookId);
        setProgressMap((prev) => {
            const next = { ...prev };
            delete next[bookId];
            return next;
        });
        showToast("Removed from reading list.", "info");
    }, [user, showToast]);
    const value = useMemo(() => ({
        favorites,
        favoriteIds,
        progressMap,
        loading,
        isFavorite,
        toggleFavorite,
        updateProgress,
        setBookFinished,
        removeProgress,
        refreshLibrary,
    }), [
        favorites,
        favoriteIds,
        progressMap,
        loading,
        isFavorite,
        toggleFavorite,
        updateProgress,
        setBookFinished,
        removeProgress,
        refreshLibrary,
    ]);
    return (<LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>);
}
export function useLibrary() {
    const ctx = useContext(LibraryContext);
    if (!ctx) {
        throw new Error("useLibrary must be used within a LibraryProvider");
    }
    return ctx;
}
