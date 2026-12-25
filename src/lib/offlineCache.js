import { normalizeBookKey } from "@/lib/bookUtils";

const DB_NAME = "libriya_offline_v2";
const DB_VERSION = 1;
const STORE_NAME = "epubs";
const MAX_AUTO_CACHED = 12;

function openOfflineDb() {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "bookKey" });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getOfflineEpub(bookId) {
  const db = await openOfflineDb();
  if (!db) return null;
  const key = normalizeBookKey(bookId);

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function pruneAutoCached(db) {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? req.result : [];
        const autoRows = rows
          .filter((r) => !r.pinned)
          .sort((a, b) => (b.savedAt || "").localeCompare(a.savedAt || ""));
        for (const stale of autoRows.slice(MAX_AUTO_CACHED)) {
          store.delete(stale.bookKey);
        }
        resolve();
      };
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function saveOfflineEpub({
  bookId,
  buffer,
  title = "",
  author = "",
  coverUrl = "",
  pinned = true,
}) {
  const db = await openOfflineDb();
  if (!db || !buffer) return false;
  // Don't auto-cache huge (>12 MB) files unless explicitly pinned
  if (!pinned && buffer.byteLength > 12 * 1024 * 1024) return false;

  const bookKey = normalizeBookKey(bookId);
  const existing = await getOfflineEpub(bookKey);

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const copy = buffer.slice(0);
      store.put({
        bookKey,
        bookId: bookKey,
        buffer: copy,
        title: title || existing?.title || "",
        author: author || existing?.author || "",
        coverUrl: coverUrl || existing?.coverUrl || "",
        pinned: pinned || Boolean(existing?.pinned),
        byteLength: copy.byteLength,
        savedAt: new Date().toISOString(),
      });
      tx.oncomplete = async () => {
        if (!pinned) await pruneAutoCached(db);
        resolve(true);
      };
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function deleteOfflineEpub(bookId) {
  const db = await openOfflineDb();
  if (!db) return false;
  const key = normalizeBookKey(bookId);

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function listOfflineEpubs({ pinnedOnly = true } = {}) {
  const db = await openOfflineDb();
  if (!db) return [];

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? req.result : [];
        const filtered = pinnedOnly ? rows.filter((r) => r.pinned) : rows;
        resolve(
          filtered
            .map((r) => ({
              bookId: r.bookKey || r.bookId,
              title: r.title || `Book #${r.bookKey}`,
              author: r.author || "Public Domain Edition",
              coverUrl: r.coverUrl || "",
              byteLength: r.byteLength || 0,
              pinned: Boolean(r.pinned),
              savedAt: r.savedAt || "",
            }))
            .sort((a, b) => b.savedAt.localeCompare(a.savedAt))
        );
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}
