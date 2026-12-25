"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { queryFallbackCatalog } from "@/lib/fallbackCatalog";

const MAX_CACHE_ENTRIES = 80;
const catalogCache = new Map();

function setCacheEntry(key, data) {
  if (catalogCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = catalogCache.keys().next().value;
    if (oldestKey) catalogCache.delete(oldestKey);
  }
  catalogCache.set(key, data);
}

function buildApiParams(page, search, topic, languages, sort, source) {
  const params = new URLSearchParams({ page: String(page) });
  if (search.trim()) {
    params.set("search", search.trim());
  } else if (topic.trim()) {
    params.set("topic", topic.trim());
  }
  if (languages?.trim()) {
    params.set("languages", languages.trim());
  }
  if (sort && sort !== "popular") {
    params.set("sort", sort);
  }
  if (source && source !== "all") {
    params.set("source", source);
  }
  return params.toString();
}

function buildCatalogUrl(page, search, topic, languages, sort, source) {
  return `/api/catalog?${buildApiParams(page, search, topic, languages, sort, source)}`;
}

function buildDirectGutendexUrl(page, search, topic, languages, sort) {
  const params = new URLSearchParams({ page: String(page) });
  if (search.trim()) params.set("search", search.trim());
  else if (topic.trim()) params.set("topic", topic.trim());
  if (languages?.trim()) params.set("languages", languages.trim());
  if (sort && sort !== "popular") params.set("sort", sort);
  return `https://gutendex.com/books/?${params.toString()}`;
}

async function fetchCatalogWithFallback(
  page,
  search,
  topic,
  languages,
  sort,
  source,
  signal
) {
  const apiUrl = buildCatalogUrl(page, search, topic, languages, sort, source);
  const directUrl = buildDirectGutendexUrl(page, search, topic, languages, sort);

  // For Gutenberg-only queries, try direct Gutendex first (bypasses cloud IP throttling)
  if (source === "gutenberg") {
    try {
      const directRes = await fetch(directUrl, { signal });
      if (directRes.ok) {
        const data = await directRes.json();
        return {
          ...data,
          results: (data.results || []).map((b) => ({ ...b, source: "gutenberg" })),
        };
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") throw err;
    }
  }

  // Federated multi-source / Archive / Open Library via our server-cached /api/catalog
  try {
    const res = await fetch(apiUrl, { signal });
    if (res.ok) {
      const data = await res.json();
      if (data?.results?.length > 0 || search.trim()) {
        return data;
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
  }

  // Direct Gutendex fallback
  try {
    const directRes = await fetch(directUrl, { signal });
    if (directRes.ok) {
      const data = await directRes.json();
      return {
        ...data,
        results: (data.results || []).map((b) => ({ ...b, source: "gutenberg" })),
      };
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
  }

  return queryFallbackCatalog({ search, topic, languages, sort });
}

export function useCatalog(
  page,
  search,
  topic,
  initialData,
  languages = "",
  sort = "popular",
  source = "all"
) {
  const url = buildCatalogUrl(page, search, topic, languages, sort, source);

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
      const nextUrl = buildCatalogUrl(
        nextPage,
        search,
        topic,
        languages,
        sort,
        source
      );
      if (catalogCache.has(nextUrl)) return;
      const prefetchController = new AbortController();
      prefetchControllerRef.current = prefetchController;
      fetchCatalogWithFallback(
        nextPage,
        search,
        topic,
        languages,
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

    fetchCatalogWithFallback(
      page,
      search,
      topic,
      languages,
      sort,
      source,
      controller.signal
    )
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
        const fallback = queryFallbackCatalog({ search, topic, languages, sort });
        setFetchState({ url, data: fallback, error: null });
      });

    return () => {
      controller.abort();
      prefetchControllerRef.current?.abort();
    };
  }, [url, page, search, topic, languages, sort, source, retryToken]);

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
