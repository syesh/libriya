"use client";

import { getEpubProxyUrl, normalizeBookKey } from "@/lib/bookUtils";

const warmedKeys = new Set();

/**
 * Lightweight, zero-storage HTTP cache warm-up on hover/preview.
 * Uses standard browser HTTP caching (no permanent IndexedDB storage)
 * and skips automatically on Save-Data or slow cellular connections.
 */
export async function prefetchEpub({ bookId }) {
  if (typeof window === "undefined") return;

  const conn = navigator.connection;
  if (
    conn?.saveData ||
    conn?.effectiveType === "2g" ||
    conn?.effectiveType === "slow-2g"
  ) {
    return;
  }

  const key = normalizeBookKey(bookId);
  if (!key || warmedKeys.has(key) || warmedKeys.size > 40) return;

  const proxyUrl = getEpubProxyUrl(key);
  if (!proxyUrl) return;

  warmedKeys.add(key);
  try {
    await fetch(proxyUrl, { priority: "low", cache: "force-cache" });
  } catch {
    warmedKeys.delete(key);
  }
}
