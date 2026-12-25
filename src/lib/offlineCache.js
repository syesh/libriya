const DB_NAME = "libriya_offline_v1";
const DB_VERSION = 1;
const STORE_NAME = "epubs";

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
          db.createObjectStore(STORE_NAME, { keyPath: "bookId" });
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

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(Number(bookId));
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveOfflineEpub({
  bookId,
  buffer,
  title = "",
  author = "",
  coverUrl = "",
}) {
  const db = await openOfflineDb();
  if (!db || !buffer) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const copy = buffer.slice(0);
      store.put({
        bookId: Number(bookId),
        buffer: copy,
        title,
        author,
        coverUrl,
        byteLength: copy.byteLength,
        savedAt: new Date().toISOString(),
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function deleteOfflineEpub(bookId) {
  const db = await openOfflineDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.delete(Number(bookId));
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function listOfflineEpubs() {
  const db = await openOfflineDb();
  if (!db) return [];

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? req.result : [];
        // Strip heavy ArrayBuffer when listing metadata
        resolve(
          rows
            .map((r) => ({
              bookId: r.bookId,
              title: r.title || `Book #${r.bookId}`,
              author: r.author || "Public Domain Edition",
              coverUrl: r.coverUrl || "",
              byteLength: r.byteLength || 0,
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
