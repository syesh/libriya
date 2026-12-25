"use client";

import { getEpubProxyUrl, normalizeBookKey } from "@/lib/bookUtils";
import { getOfflineEpub, saveOfflineEpub } from "@/lib/offlineCache";

const inFlightPrefetches = new Set();

/**
 * Quietly preloads an EPUB into IndexedDB on user intent (hover/details preview)
 * so opening the reader feels instant. Skips on Save-Data or slow cellular connections.
 */
export async function prefetchEpub({ bookId, title = "", author = "", coverUrl = "" }) {
  if (typeof window === "undefined") return;

  const conn = navigator.connection;
  if (conn?.saveData || conn?.effectiveType === "2g" || conn?.effectiveType === "slow-2g") {
    return;
  }

  const key = normalizeBookKey(bookId);
  if (!key || inFlightPrefetches.has(key) || inFlightPrefetches.size >= 2) {
    return;
  }

  const proxyUrl = getEpubProxyUrl(key);
  if (!proxyUrl) return;

  inFlightPrefetches.add(key);
  try {
    const existing = await getOfflineEpub(key);
    if (existing?.buffer) return;

    const res = await fetch(proxyUrl, { priority: "low" });
    if (!res.ok) return;

    const buffer = await res.arrayBuffer();
    if (buffer.byteLength > 256) {
      await saveOfflineEpub({
        bookId: key,
        buffer,
        title,
        author,
        coverUrl,
        pinned: false,
      });
    }
  } catch {
    // Ignore prefetch failures silently
  } finally {
    inFlightPrefetches.delete(key);
  }
}
