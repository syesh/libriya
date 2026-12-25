"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { queryFallbackCatalog } from "@/lib/fallbackCatalog";
import { CATALOG_PAGE_SIZE, isCleanEnglishBook } from "@/lib/bookUtils";

const MAX_CACHE_ENTRIES = 80;
const catalogCache = new Map();

function setCacheEntry(key, data) {
  if (catalogCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = catalogCache.keys().next().value;
    if (oldestKey) catalogCache.delete(oldestKey);
  }
  catalogCache.set(key, data);
}

function buildApiParams(page, search, topic, sort, source) {
  const params = new URLSearchParams({ page: String(page), v: "2" });
  if (search.trim()) {
    params.set("search", search.trim());
  } else if (topic.trim()) {
    params.set("topic", topic.trim());
  }
  if (sort && sort !== "popular") {
    params.set("sort", sort);
  }
  if (source && source !== "all") {
    params.set("source", source);
  }
  return params.toString();
}

function buildCatalogUrl(page, search, topic, sort, source) {
  return `/api/catalog?${buildApiParams(page, search, topic, sort, source)}`;
}

function buildDirectGutendexUrl(page, search, topic, sort) {
  const upstreamPage = Math.floor(((page - 1) * CATALOG_PAGE_SIZE) / 24) + 1;
  const params = new URLSearchParams({
    page: String(upstreamPage),
    languages: "en",
  });
  if (search.trim()) params.set("search", search.trim());
  else if (topic.trim()) params.set("topic", topic.trim());
  if (sort && sort !== "popular") params.set("sort", sort);
  return `https://gutendex.com/books/?${params.toString()}`;
}

function sliceCleanGutendexPage(data, page) {
  const clean = (data.results || [])
    .map((b) => ({ ...b, source: "gutenberg" }))
    .filter(isCleanEnglishBook);
  const localOffset = ((page - 1) * CATALOG_PAGE_SIZE) % 24;
  const slice = clean.slice(localOffset, localOffset + CATALOG_PAGE_SIZE);
  const hasNext =
    clean.length > localOffset + CATALOG_PAGE_SIZE ||
    (slice.length === CATALOG_PAGE_SIZE && Boolean(data.next));

  return {
    count: data.count || clean.length,
    pageSize: CATALOG_PAGE_SIZE,
    next: hasNext ? `page=${page + 1}` : null,
    previous: page > 1 ? `page=${page - 1}` : null,
    results: slice,
  };
}

function sliceFallbackPage(search, topic, sort, page) {
  const fallback = queryFallbackCatalog({ search, topic, languages: "en", sort });
  const start = (page - 1) * CATALOG_PAGE_SIZE;
  const slice = (fallback.results || []).slice(start, start + CATALOG_PAGE_SIZE);
  return {
    count: fallback.count,
    pageSize: CATALOG_PAGE_SIZE,
    next: start + CATALOG_PAGE_SIZE < fallback.count ? `page=${page + 1}` : null,
    previous: page > 1 ? `page=${page - 1}` : null,
    results: slice,
  };
}

async function fetchCatalogWithFallback(page, search, topic, sort, source, signal) {
  const apiUrl = buildCatalogUrl(page, search, topic, sort, source);
  const directUrl = buildDirectGutendexUrl(page, search, topic, sort);

  // Server-cached multi-source curated English catalog (exact 8-book pages)
  try {
    const res = await fetch(apiUrl, { signal });
    if (res.ok) {
      const data = await res.json();
      const filteredResults = (data?.results || []).filter(isCleanEnglishBook);
      if (filteredResults.length > 0 || search.trim()) {
        return { ...data, results: filteredResults };
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
  }

  // Direct English Gutendex fallback
  try {
    const directRes = await fetch(directUrl, { signal });
    if (directRes.ok) {
      const data = await directRes.json();
      return sliceCleanGutendexPage(data, page);
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
  }

  return sliceFallbackPage(search, topic, sort, page);
}

export function useCatalog(
  page,
  search,
  topic,
  initialData,
  sort = "popular",
  source = "all"
) {
  const url = buildCatalogUrl(page, search, topic, sort, source);

  if (initialData && initialData.key === url && !catalogCache.has(url)) {
    setCacheEntry(url, initialData.data);
  }

  const [retryToken, setRetryToken] = useState(0);
  const [fetchState, setFetchState] = useState({
    url: "",
    data: null,
    error: null,
  });

  const prefetchControllerRef = useRef(null);

  const retry = useCallback(() => {
    catalogCache.delete(url);
    setFetchState({ url: "", data: null, error: null });
    setRetryToken((n) => n + 1);
  }, [url]);

  useEffect(() => {
    const controller = new AbortController();
    prefetchControllerRef.current?.abort();

    const prefetchNextPage = (nextPage) => {
      const nextUrl = buildCatalogUrl(nextPage, search, topic, sort, source);
      if (catalogCache.has(nextUrl)) return;
      const prefetchController = new AbortController();
      prefetchControllerRef.current = prefetchController;
      fetchCatalogWithFallback(
        nextPage,
        search,
        topic,
        sort,
        source,
        prefetchController.signal
      )
        .then((data) => {
          if (data) setCacheEntry(nextUrl, data);
        })
        .catch(() => {
          // Ignore prefetch errors
        });
    };

    const cached = catalogCache.get(url);
    if (cached) {
      if (cached.next) {
        prefetchNextPage(page + 1);
      }
      return () => {
        controller.abort();
        prefetchControllerRef.current?.abort();
      };
    }

    fetchCatalogWithFallback(page, search, topic, sort, source, controller.signal)
      .then((data) => {
        setCacheEntry(url, data);
        setFetchState({ url, data, error: null });
        if (data.next) {
          prefetchNextPage(page + 1);
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        const fallback = sliceFallbackPage(search, topic, sort, page);
        setFetchState({ url, data: fallback, error: null });
      });

    return () => {
      controller.abort();
      prefetchControllerRef.current?.abort();
    };
  }, [url, page, search, topic, sort, source, retryToken]);

  const cachedData =
    catalogCache.get(url) ??
    (fetchState.url === url ? fetchState.data : null);
  const error = fetchState.url === url ? fetchState.error : null;
  const loading = !cachedData && !error;

  return {
    books: cachedData?.results ?? [],
    totalCount: cachedData?.count ?? 0,
    loading,
    error,
    hasNext: Boolean(cachedData?.next),
    hasPrev: Boolean(cachedData?.previous),
    retry,
  };
}
