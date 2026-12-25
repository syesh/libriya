"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { queryFallbackCatalog } from "@/lib/fallbackCatalog";

const MAX_CACHE_ENTRIES = 60;
const catalogCache = new Map();

function setCacheEntry(key, data) {
  if (catalogCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = catalogCache.keys().next().value;
    if (oldestKey) catalogCache.delete(oldestKey);
  }
  catalogCache.set(key, data);
}

function buildParams(page, search, topic, languages, sort) {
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
  return params.toString();
}

function buildCatalogUrl(page, search, topic, languages, sort) {
  return `/api/catalog?${buildParams(page, search, topic, languages, sort)}`;
}

function buildDirectGutendexUrl(page, search, topic, languages, sort) {
  return `https://gutendex.com/books/?${buildParams(page, search, topic, languages, sort)}`;
}

async function fetchCatalogWithFallback(
  page,
  search,
  topic,
  languages,
  sort,
  signal
) {
  const directUrl = buildDirectGutendexUrl(page, search, topic, languages, sort);
  const apiUrl = buildCatalogUrl(page, search, topic, languages, sort);

  try {
    const directRes = await fetch(directUrl, { signal });
    if (directRes.ok) {
      return await directRes.json();
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
  }

  try {
    const res = await fetch(apiUrl, { signal });
    if (res.ok) {
      return await res.json();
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
  sort = "popular"
) {
  const url = buildCatalogUrl(page, search, topic, languages, sort);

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
      const nextUrl = buildCatalogUrl(nextPage, search, topic, languages, sort);
      if (catalogCache.has(nextUrl)) return;
      const prefetchController = new AbortController();
      prefetchControllerRef.current = prefetchController;
      fetchCatalogWithFallback(
        nextPage,
        search,
        topic,
        languages,
        sort,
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
  }, [url, page, search, topic, languages, sort, retryToken]);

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
