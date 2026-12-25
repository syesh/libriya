"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Moon, Search, Sun, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLibrary } from "@/context/LibraryContext";
import { useTheme } from "@/context/ThemeContext";
import { useDebounce } from "@/hooks/useDebounce";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchInputId = useId();
  const searchInputRef = useRef(null);

  const { user, openAuthModal } = useAuth();
  const { progressMap, favorites } = useLibrary();
  const { resolvedTheme, toggleTheme } = useTheme();

  const libraryCount = user
    ? new Set([
        ...Object.keys(progressMap || {}),
        ...(favorites || []).map((f) => String(f.book_id)),
      ]).size
    : 0;

  const urlSearch = searchParams.get("search") || "";
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  const [searchTerm, setSearchTerm] = useState(urlSearch);

  if (urlSearch !== prevUrlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchTerm(urlSearch);
  }

  const debouncedSearch = useDebounce(searchTerm, 300);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== "/") return;
      const target = e.target;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (pathname !== "/") return;
    const trimmed = debouncedSearch.trim();
    if (trimmed === urlSearch) return;

    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    if (trimmed) {
      params.set("search", trimmed);
      params.delete("topic");
    } else {
      params.delete("search");
    }
    const qs = params.toString();
    router.push(qs ? `/?${qs}` : "/");
  }, [debouncedSearch, pathname, router, searchParams, urlSearch]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (trimmed) {
      router.push(`/?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/");
    }
  };

  const handleClearSearch = () => {
    setSearchTerm("");
    if (pathname === "/") {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("search");
      params.delete("page");
      const qs = params.toString();
      router.push(qs ? `/?${qs}` : "/");
    }
  };

  const isDiscover = pathname === "/";
  const isLibrary = pathname === "/library";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--color-outline-variant)] bg-[var(--color-paper)]/95 backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-[var(--color-primary-container)] focus:px-3.5 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex h-15 max-w-7xl items-center justify-between gap-2.5 px-3.5 sm:h-16 sm:gap-6 sm:px-6 lg:px-10">
        {/* Left: Monogram + Wordmark + Clear Primary Nav */}
        <div className="flex shrink-0 items-center gap-6 lg:gap-9">
          <Link
            href="/"
            className="group flex items-center gap-2 text-[var(--color-primary-scholarly)] sm:gap-2.5"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt=""
              width={32}
              height={32}
              className="h-7 w-7 shrink-0 rounded-lg shadow-2xs transition-transform duration-150 group-hover:scale-105 sm:h-8 sm:w-8"
            />
            <span className="font-serif text-[19px] font-bold tracking-tight leading-none sm:text-[22px]">
              Libriya
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 md:flex"
          >
            <Link
              href="/"
              aria-current={isDiscover ? "page" : undefined}
              className={`border-b-2 pb-1 text-sm transition-colors duration-150 ${
                isDiscover
                  ? "border-[var(--color-accent-gold)] font-semibold text-[var(--color-primary-scholarly)]"
                  : "border-transparent font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-primary-scholarly)]"
              }`}
            >
              Discover
            </Link>

            <Link
              href="/library"
              aria-current={isLibrary ? "page" : undefined}
              className={`flex items-center gap-2 border-b-2 pb-1 text-sm transition-colors duration-150 ${
                isLibrary
                  ? "border-[var(--color-accent-gold)] font-semibold text-[var(--color-primary-scholarly)]"
                  : "border-transparent font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-primary-scholarly)]"
              }`}
            >
              <span>My Shelf</span>
              {libraryCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-paper-container)] px-1.5 text-[11px] font-semibold text-[var(--color-primary-scholarly)]">
                  {libraryCount}
                </span>
              )}
            </Link>
          </nav>
        </div>

        {/* Center-Right: Clean Editorial Search Input */}
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          className="relative flex-1 max-w-md"
        >
          <label htmlFor={searchInputId} className="sr-only">
            Search books or authors
          </label>
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--color-ink-muted)]"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              id={searchInputId}
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search books..."
              className="h-9 w-full rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] pl-9 pr-9 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/75 transition-colors focus:border-[var(--color-primary-scholarly)] focus:outline-none sm:h-10 sm:pl-10 sm:pr-10"
            />
            {searchTerm ? (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search query"
                className="absolute right-2.5 rounded-md p-1 text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container)] hover:text-[var(--color-ink)] transition-colors"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute right-3 hidden rounded border border-[var(--color-outline-variant)] bg-[var(--color-paper-container)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--color-ink-muted)] sm:inline-block"
              >
                /
              </kbd>
            )}
          </div>
        </form>

        {/* Far Right: Calm Utility Controls */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              resolvedTheme === "dark"
                ? "Switch to light reading mode"
                : "Switch to dark reading mode"
            }
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container)] hover:text-[var(--color-primary-scholarly)] active:scale-95 transition-all"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-[18px] w-[18px] text-amber-300" aria-hidden="true" />
            ) : (
              <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>

          {/* Single Clear Account Action on Desktop */}
          <div className="hidden md:block">
            {user ? (
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                aria-label={`Account settings for ${user.username}`}
                className="flex h-9 max-w-[160px] items-center gap-2 rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface)] pl-1.5 pr-3.5 text-sm font-medium text-[var(--color-primary-scholarly)] hover:bg-[var(--color-paper-container-low)] active:scale-95 transition-all"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-container)] text-xs font-semibold text-white">
                  {user.username.charAt(0).toUpperCase()}
                </span>
                <span className="truncate">@{user.username}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="h-9 rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] px-4 text-sm font-semibold text-[var(--color-primary-scholarly)] hover:bg-[var(--color-paper-container)] active:scale-95 transition-all"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
