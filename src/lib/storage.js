export const LOCAL_STORAGE_KEY = "libriya_guest_data_v1";

export const DEFAULT_READER_SETTINGS = {
  theme: "light",
  fontFamily: "serif",
  fontSize: 18,
  lineHeight: 1.8,
  flowMode: "scrolled",
  hasChosenFlowMode: true,
};

export const DEFAULT_READING_STATS = {
  dailyGoalMinutes: 20,
  dailyMinutes: {},
};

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

// --- AUTH (Server-backed HttpOnly Cookie Session) ---
export async function getCurrentUser() {
  try {
    const res = await fetch("/api/auth/me", { credentials: "same-origin" });
    if (!res.ok) return null;
    const data = await res.json();
    return data.user ?? null;
  } catch {
    return null;
  }
}

export async function loginWithPassword(username, password) {
  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok || !data.user) {
      return {
        success: false,
        message: data.error || "Invalid username or password.",
      };
    }
    return {
      success: true,
      user: data.user,
      message: data.message || `Signed in as ${data.user.username}.`,
    };
  } catch {
    return {
      success: false,
      message: "Unable to connect to authentication service.",
    };
  }
}

export async function registerWithPassword(username, password) {
  try {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok || !data.user) {
      return {
        success: false,
        message: data.error || "Could not create account.",
      };
    }
    return {
      success: true,
      user: data.user,
      message: data.message || `Account created for ${data.user.username}.`,
    };
  } catch {
    return {
      success: false,
      message: "Unable to connect to authentication service.",
    };
  }
}

export async function signOutUser() {
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
    });
  } catch {
    // ignore network errors on logout
  }
}

// --- FAVORITES ---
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
    console.warn("Failed to save user favorites:", e);
  }
}

export async function getFavorites(user) {
  if (user) return readUserFavorites(user.id);
  return getLocalData().favorites;
}

export async function addFavoriteRecord(user, book) {
  const key = String(book.book_id);
  const record = {
    ...book,
    book_id: key,
    created_at: new Date().toISOString(),
  };

  if (user) {
    const existing = readUserFavorites(user.id);
    if (!existing.some((f) => String(f.book_id) === key)) {
      writeUserFavorites(user.id, [record, ...existing]);
    }
    return record;
  }

  const current = getLocalData();
  if (!current.favorites.some((f) => String(f.book_id) === key)) {
    current.favorites.unshift(record);
    saveLocalData(current);
  }
  return record;
}

export async function removeFavoriteRecord(user, bookId) {
  const key = String(bookId);
  if (user) {
    const existing = readUserFavorites(user.id);
    writeUserFavorites(
      user.id,
      existing.filter((f) => String(f.book_id) !== key)
    );
    return;
  }

  const current = getLocalData();
  current.favorites = current.favorites.filter((f) => String(f.book_id) !== key);
  saveLocalData(current);
}

// --- READING PROGRESS (with optional book snapshot for instant Continue Reading) ---
function getProgressStorageKey(user) {
  return user ? `libriya_progress_${user.id}` : "libriya_progress_guest";
}

function readLocalProgressMap(user) {
  if (typeof window === "undefined") return {};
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

export async function getAllProgress(user) {
  return readLocalProgressMap(user);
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
  const key = String(bookId);
  const ownerId = user?.id ?? "guest";
  const clampedPercent = Math.min(
    100,
    Math.max(0, Math.round(progressPercent * 10) / 10)
  );
  const resolvedFinished =
    finished !== undefined ? finished : Boolean(existingProgress?.finished);

  const record = {
    id: `${ownerId}_${key}`,
    user_id: ownerId,
    book_id: key,
    cfi_location: cfiLocation,
    progress_percent: clampedPercent,
    finished: resolvedFinished,
    title: bookSnapshot?.title || existingProgress?.title || "",
    author: bookSnapshot?.author || existingProgress?.author || "",
    cover_url: bookSnapshot?.cover_url || existingProgress?.cover_url || "",
    updated_at: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    try {
      const map = readLocalProgressMap(user);
      map[key] = record;
      localStorage.setItem(getProgressStorageKey(user), JSON.stringify(map));
    } catch (e) {
      console.warn("Failed to save reading progress:", e);
    }
  }
  return record;
}

export async function clearBookProgress(user, bookId) {
  if (typeof window === "undefined") return;
  try {
    const map = readLocalProgressMap(user);
    delete map[String(bookId)];
    localStorage.setItem(getProgressStorageKey(user), JSON.stringify(map));
  } catch (e) {
    console.warn("Failed to remove reading progress:", e);
  }
}

// --- BOOKMARKS & PERSONAL NOTES ---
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
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  // If user hasn't read today yet, allow streak to continue from yesterday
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
