import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";

export const LOCAL_STORAGE_KEY = "libriya_guest_data_v1";
export const MAX_CURRENTLY_READING = 8; // 4 columns x 2 rows rolling shelf cap

export const DEFAULT_READER_SETTINGS = {
  theme: "light",
  fontFamily: "serif",
  fontSize: 19,
  lineHeight: 1.8,
  flowMode: "scrolled",
  hasChosenFlowMode: true,
};

export const DEFAULT_READING_STATS = {
  dailyGoalMinutes: 20,
  dailyMinutes: {},
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASSWORD_HAS_LETTER = /[a-zA-Z]/;
const PASSWORD_HAS_NUMBER = /\d/;

function sanitizeText(value, maxLen) {
  return String(value || "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, maxLen);
}

function sanitizeHttpsUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === "http:") parsed.protocol = "https:";
    if (parsed.protocol !== "https:") return "";
    return parsed.href.slice(0, 1024);
  } catch {
    return "";
  }
}
function sanitizeSettings(raw) {
  const validThemes = ["light", "sepia", "dark"];
  const validFonts = ["serif", "sans", "mono"];
  const validFlows = ["scrolled", "paginated"];

  const theme =
    raw?.theme && validThemes.includes(raw.theme)
      ? raw.theme
      : DEFAULT_READER_SETTINGS.theme;
  const fontFamily =
    raw?.fontFamily && validFonts.includes(raw.fontFamily)
      ? raw.fontFamily
      : DEFAULT_READER_SETTINGS.fontFamily;
  const flowMode =
    raw?.flowMode && validFlows.includes(raw.flowMode)
      ? raw.flowMode
      : DEFAULT_READER_SETTINGS.flowMode;

  const fontSize =
    typeof raw?.fontSize === "number" && Number.isFinite(raw.fontSize)
      ? Math.min(24, Math.max(14, Math.round(raw.fontSize)))
      : DEFAULT_READER_SETTINGS.fontSize;

  const lineHeight =
    typeof raw?.lineHeight === "number" && Number.isFinite(raw.lineHeight)
      ? Math.min(2.2, Math.max(1.4, Math.round(raw.lineHeight * 10) / 10))
      : DEFAULT_READER_SETTINGS.lineHeight;

  return {
    theme,
    fontFamily,
    fontSize,
    lineHeight,
    flowMode,
    hasChosenFlowMode: true,
  };
}

function getLocalData() {
  if (typeof window === "undefined") {
    return { favorites: [], settings: DEFAULT_READER_SETTINGS };
  }
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return { favorites: [], settings: DEFAULT_READER_SETTINGS };
    const parsed = JSON.parse(raw);
    const favorites = Array.isArray(parsed.favorites) ? parsed.favorites : [];
    return {
      favorites,
      settings: sanitizeSettings(parsed.settings),
    };
  } catch {
    return { favorites: [], settings: DEFAULT_READER_SETTINGS };
  }
}

function saveLocalData(data) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn("Failed to save to localStorage:", e);
  }
}

// --- SUPABASE AUTH ---
export function normalizeSupabaseUser(sbUser) {
  if (!sbUser) return null;
  const metaUsername =
    typeof sbUser.user_metadata?.username === "string"
      ? sbUser.user_metadata.username.trim()
      : "";
  const emailPrefix =
    typeof sbUser.email === "string" && sbUser.email.includes("@")
      ? sbUser.email.split("@")[0]
      : "reader";
  return {
    id: sbUser.id,
    email: sbUser.email || "",
    username: metaUsername || emailPrefix,
  };
}

export async function getCurrentUser() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data?.user) return null;
    return normalizeSupabaseUser(data.user);
  } catch {
    return null;
  }
}

export async function loginWithEmail(email, password) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return {
      success: false,
      message: "Supabase is not configured yet. Add your environment variables.",
    };
  }

  const trimmedEmail = String(email || "").trim().toLowerCase();
  if (!EMAIL_REGEX.test(trimmedEmail) || !password) {
    return {
      success: false,
      message: "Please enter a valid email and password.",
    };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });
    if (error || !data?.user) {
      return {
        success: false,
        message: error?.message || "Invalid email or password.",
      };
    }
    const user = normalizeSupabaseUser(data.user);
    return {
      success: true,
      user,
      message: `Welcome back, ${user.username}.`,
    };
  } catch {
    return {
      success: false,
      message: "Unable to connect to authentication service.",
    };
  }
}

export async function registerWithEmail(email, password, username) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return {
      success: false,
      message: "Supabase is not configured yet. Add your environment variables.",
    };
  }

  const trimmedEmail = String(email || "").trim().toLowerCase();
  const cleanUsername = String(username || "")
    .trim()
    .replace(/[^a-zA-Z0-9_]/g, "")
    .slice(0, 24);

  if (!EMAIL_REGEX.test(trimmedEmail) || !password) {
    return {
      success: false,
      message: "Please enter a valid email and password.",
    };
  }
  if (
    password.length < 8 ||
    password.length > 128 ||
    !PASSWORD_HAS_LETTER.test(password) ||
    !PASSWORD_HAS_NUMBER.test(password)
  ) {
    return {
      success: false,
      message:
        "Password must be 8–128 characters and include both a letter and a number.",
    };
  }

  try {
    const emailRedirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback?next=/library`
        : undefined;

    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        emailRedirectTo,
        data: cleanUsername ? { username: cleanUsername } : undefined,
      },
    });

    if (error) {
      return {
        success: false,
        message: error.message || "Could not create account.",
      };
    }

    // If email confirmation is enabled in Supabase, session will be null until confirmed
    if (data?.user && !data?.session) {
      return {
        success: true,
        requiresConfirmation: true,
        user: null,
        message:
          "Check your email to confirm your account, then sign in to open My Shelf.",
      };
    }

    const user = normalizeSupabaseUser(data?.user);
    return {
      success: true,
      requiresConfirmation: false,
      user,
      message: user ? `Account created for ${user.username}.` : "Account created.",
    };
  } catch {
    return {
      success: false,
      message: "Unable to connect to authentication service.",
    };
  }
}

export async function sendPasswordResetEmail(email) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return {
      success: false,
      message: "Supabase is not configured yet.",
    };
  }

  const trimmedEmail = String(email || "").trim().toLowerCase();
  if (!EMAIL_REGEX.test(trimmedEmail)) {
    return { success: false, message: "Enter a valid email address first." };
  }

  try {
    const redirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback?next=/library`
        : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
      redirectTo,
    });
    if (error) {
      return {
        success: false,
        message: error.message || "Could not send password reset email.",
      };
    }
    return {
      success: true,
      message:
        "If an account exists for that email, a password reset link has been sent.",
    };
  } catch {
    return {
      success: false,
      message: "Unable to send reset email right now.",
    };
  }
}

export async function signOutUser() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch {
    // ignore network errors on sign out
  }
}

// --- SAVED SHELF BOOKMARKS ---
function getUserFavoritesKey(userId) {
  return `libriya_favorites_${userId}`;
}

function readUserFavorites(userId) {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getUserFavoritesKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeUserFavorites(userId, favorites) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getUserFavoritesKey(userId), JSON.stringify(favorites));
  } catch (e) {
    console.warn("Failed to save user shelf:", e);
  }
}

export async function getFavorites(user) {
  if (!user) return [];
  const localList = readUserFavorites(user.id);

  if (!isSupabaseConfigured()) return localList;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return localList;

  try {
    const { data, error } = await supabase
      .from("bookmarked_books")
      .select("user_id, book_id, title, author, cover_url, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error || !Array.isArray(data)) {
      return localList;
    }

    const byId = new Map();
    for (const item of localList) {
      if (item && item.book_id) {
        byId.set(String(item.book_id), {
          ...item,
          book_id: String(item.book_id),
        });
      }
    }
    for (const row of data) {
      const key = String(row.book_id);
      const local = byId.get(key);
      if (
        !local ||
        String(row.created_at || "") >= String(local.created_at || "")
      ) {
        byId.set(key, {
          book_id: key,
          title: row.title || local?.title || "",
          author: row.author || local?.author || "",
          cover_url: row.cover_url || local?.cover_url || "",
          created_at: row.created_at || new Date().toISOString(),
        });
      }
    }

    const merged = Array.from(byId.values()).sort((a, b) =>
      String(b.created_at || "").localeCompare(String(a.created_at || ""))
    );
    writeUserFavorites(user.id, merged);
    return merged;
  } catch {
    return localList;
  }
}

export async function addFavoriteRecord(user, book) {
  if (!user) return null;
  const key = sanitizeText(book.book_id, 128);
  if (!key) return null;
  const record = {
    book_id: key,
    title: sanitizeText(book.title, 300),
    author: sanitizeText(book.author, 200),
    cover_url: sanitizeHttpsUrl(book.cover_url),
    created_at: new Date().toISOString(),
  };

  const existing = readUserFavorites(user.id).filter(
    (f) => String(f.book_id) !== key
  );
  writeUserFavorites(user.id, [record, ...existing]);

  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    supabase
      .from("bookmarked_books")
      .upsert(
        {
          user_id: user.id,
          book_id: key,
          title: record.title,
          author: record.author,
          cover_url: record.cover_url,
          created_at: record.created_at,
        },
        { onConflict: "user_id,book_id" }
      )
      .then(() => {})
      .catch(() => {
        // Optional cloud table may not be created yet; local cache already saved
      });
  }

  return record;
}

export async function removeFavoriteRecord(user, bookId) {
  if (!user) return;
  const key = String(bookId);
  const existing = readUserFavorites(user.id);
  writeUserFavorites(
    user.id,
    existing.filter((f) => String(f.book_id) !== key)
  );

  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    supabase
      .from("bookmarked_books")
      .delete()
      .eq("user_id", user.id)
      .eq("book_id", key)
      .then(() => {})
      .catch(() => {
        // ignore if table not created yet
      });
  }
}

// --- READING PROGRESS (Supabase Cloud Sync + Per-User Local Cache) ---
function getProgressStorageKey(user) {
  return user ? `libriya_progress_${user.id}` : "libriya_progress_guest";
}

function readLocalProgressMap(user) {
  if (typeof window === "undefined" || !user) return {};
  try {
    const raw = localStorage.getItem(getProgressStorageKey(user));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const map = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (key && value && typeof value === "object") {
        map[String(key)] = { ...value, book_id: String(value.book_id ?? key) };
      }
    }
    return map;
  } catch {
    return {};
  }
}

function writeLocalProgressMap(user, map) {
  if (typeof window === "undefined" || !user) return;
  try {
    localStorage.setItem(getProgressStorageKey(user), JSON.stringify(map));
  } catch (e) {
    console.warn("Failed to cache reading progress:", e);
  }
}

function isFinishedProgress(record) {
  return (
    Boolean(record?.finished) || (Number(record?.progress_percent) || 0) >= 95
  );
}

/**
 * Enforces the 4x2 (8-book) rolling cap on Currently Reading entries.
 * Keeps the most recently updated unfinished books and discards older ones.
 * Finished books are never discarded.
 */
export function pruneCurrentlyReadingMap(
  progressMap,
  limit = MAX_CURRENTLY_READING
) {
  const source = progressMap && typeof progressMap === "object" ? progressMap : {};
  const activeEntries = [];
  const nextMap = {};

  for (const [key, value] of Object.entries(source)) {
    if (!key || !value || typeof value !== "object") continue;
    const bookId = String(value.book_id ?? key);
    if (isFinishedProgress(value)) {
      nextMap[bookId] = { ...value, book_id: bookId };
    } else {
      activeEntries.push({ bookId, record: { ...value, book_id: bookId } });
    }
  }

  activeEntries.sort((a, b) => {
    const cmp = String(b.record.updated_at || "").localeCompare(
      String(a.record.updated_at || "")
    );
    if (cmp !== 0) return cmp;
    return b.bookId.localeCompare(a.bookId);
  });

  const kept = activeEntries.slice(0, limit);
  const evicted = activeEntries.slice(limit);

  for (const entry of kept) {
    nextMap[entry.bookId] = entry.record;
  }

  return {
    map: nextMap,
    evictedIds: evicted.map((entry) => entry.bookId),
  };
}

function deleteEvictedProgressFromCloud(user, evictedIds) {
  if (!user || !Array.isArray(evictedIds) || evictedIds.length === 0) return;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  supabase
    .from("reading_progress")
    .delete()
    .eq("user_id", user.id)
    .in("book_id", evictedIds)
    .then(() => {})
    .catch(() => {
      // ignore if table not created yet
    });
}

export async function getAllProgress(user) {
  if (!user) return {};
  const localRaw = readLocalProgressMap(user);
  const localPruned = pruneCurrentlyReadingMap(localRaw);
  if (localPruned.evictedIds.length > 0) {
    writeLocalProgressMap(user, localPruned.map);
  }

  if (!isSupabaseConfigured()) return localPruned.map;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return localPruned.map;

  try {
    const { data, error } = await supabase
      .from("reading_progress")
      .select(
        "user_id, book_id, cfi_location, progress_percent, finished, title, author, cover_url, updated_at"
      )
      .eq("user_id", user.id);

    if (error || !Array.isArray(data)) {
      return localPruned.map;
    }

    const merged = { ...localPruned.map };
    for (const row of data) {
      const key = String(row.book_id);
      const local = merged[key];
      if (
        !local ||
        String(row.updated_at || "") >= String(local.updated_at || "")
      ) {
        merged[key] = {
          id: `${user.id}_${key}`,
          user_id: user.id,
          book_id: key,
          cfi_location: row.cfi_location || "",
          progress_percent: Number(row.progress_percent) || 0,
          finished: Boolean(row.finished),
          title: row.title || local?.title || "",
          author: row.author || local?.author || "",
          cover_url: row.cover_url || local?.cover_url || "",
          updated_at: row.updated_at || new Date().toISOString(),
        };
      }
    }

    const { map: pruned, evictedIds } = pruneCurrentlyReadingMap(merged);
    writeLocalProgressMap(user, pruned);
    deleteEvictedProgressFromCloud(user, evictedIds);
    return pruned;
  } catch {
    return localPruned.map;
  }
}

export async function saveBookProgress(
  user,
  bookId,
  cfiLocation,
  progressPercent,
  finished,
  existingProgress,
  bookSnapshot
) {
  if (!user) return null;
  const key = sanitizeText(bookId, 128);
  if (!key) return null;
  const clampedPercent = Math.min(
    100,
    Math.max(0, Math.round(progressPercent * 10) / 10)
  );
  const resolvedFinished =
    finished !== undefined ? finished : Boolean(existingProgress?.finished);

  const record = {
    id: `${user.id}_${key}`,
    user_id: user.id,
    book_id: key,
    cfi_location: sanitizeText(cfiLocation, 512),
    progress_percent: clampedPercent,
    finished: resolvedFinished,
    title: sanitizeText(bookSnapshot?.title || existingProgress?.title, 300),
    author: sanitizeText(bookSnapshot?.author || existingProgress?.author, 200),
    cover_url: sanitizeHttpsUrl(
      bookSnapshot?.cover_url || existingProgress?.cover_url
    ),
    updated_at: new Date().toISOString(),
  };

  const map = readLocalProgressMap(user);
  map[key] = record;
  const { map: pruned, evictedIds } = pruneCurrentlyReadingMap(map);
  writeLocalProgressMap(user, pruned);
  deleteEvictedProgressFromCloud(user, evictedIds);

  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    supabase
      .from("reading_progress")
      .upsert(
        {
          user_id: user.id,
          book_id: key,
          cfi_location: record.cfi_location,
          progress_percent: record.progress_percent,
          finished: record.finished,
          title: record.title,
          author: record.author,
          cover_url: record.cover_url,
          updated_at: record.updated_at,
        },
        { onConflict: "user_id,book_id" }
      )
      .then(() => {})
      .catch(() => {
        // Optional cloud table may not be created yet; local cache already saved
      });
  }

  return record;
}

export async function clearBookProgress(user, bookId) {
  if (!user) return;
  const key = String(bookId);
  const map = readLocalProgressMap(user);
  delete map[key];
  writeLocalProgressMap(user, map);

  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    try {
      await supabase
        .from("reading_progress")
        .delete()
        .eq("user_id", user.id)
        .eq("book_id", key);
    } catch {
      // ignore if table not created yet
    }
  }
}

// --- MARGIN NOTES & BOOKMARKS ---
export function getBookmarksStorageKey(user) {
  return user ? `libriya_bookmarks_${user.id}` : "libriya_bookmarks_guest";
}

export function getAllBookmarks(user) {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getBookmarksStorageKey(user));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBookmarksList(user, list) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getBookmarksStorageKey(user), JSON.stringify(list));
  } catch (e) {
    console.warn("Failed to save bookmarks:", e);
  }
}

// --- READING STATS, GOALS & STREAKS ---
export function getStatsStorageKey(user) {
  return user ? `libriya_stats_${user.id}` : "libriya_stats_guest";
}

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getReadingStats(user) {
  if (typeof window === "undefined") return DEFAULT_READING_STATS;
  try {
    const raw = localStorage.getItem(getStatsStorageKey(user));
    if (!raw) return DEFAULT_READING_STATS;
    const parsed = JSON.parse(raw);
    const goal =
      typeof parsed?.dailyGoalMinutes === "number" &&
      parsed.dailyGoalMinutes >= 5 &&
      parsed.dailyGoalMinutes <= 240
        ? Math.round(parsed.dailyGoalMinutes)
        : DEFAULT_READING_STATS.dailyGoalMinutes;
    const dailyMinutes =
      parsed?.dailyMinutes && typeof parsed.dailyMinutes === "object"
        ? parsed.dailyMinutes
        : {};
    return { dailyGoalMinutes: goal, dailyMinutes };
  } catch {
    return DEFAULT_READING_STATS;
  }
}

export function saveReadingStats(user, stats) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getStatsStorageKey(user), JSON.stringify(stats));
  } catch (e) {
    console.warn("Failed to save reading stats:", e);
  }
}

export function computeReadingStreak(dailyMinutes = {}) {
  const today = new Date();
  let streak = 0;
  const cursor = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const todayKey = getLocalDateKey(cursor);
  if (!dailyMinutes[todayKey] || dailyMinutes[todayKey] <= 0) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (true) {
    const key = getLocalDateKey(cursor);
    if (dailyMinutes[key] && dailyMinutes[key] > 0) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

// --- READER SETTINGS ---
export function getStoredSettings() {
  return getLocalData().settings;
}

export function saveStoredSettings(settings) {
  const sanitized = sanitizeSettings(settings);
  const current = getLocalData();
  current.settings = sanitized;
  saveLocalData(current);
  return sanitized;
}
