"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BookOpen,
  BookmarkCheck,
  Compass,
  LogIn,
  Moon,
  Search,
  Sun,
  X,
} from "lucide-react";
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
  const { favorites } = useLibrary();
  const { resolvedTheme, toggleTheme } = useTheme();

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

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--color-outline-variant)]/80 bg-[var(--color-paper)]/90 backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-[var(--color-primary-container)] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2.5 px-3.5 py-2.5 sm:gap-5 sm:px-6 sm:py-3">
        {/* Brand Logo */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 text-[var(--color-ink)]"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1b314b] to-[#0b1929] text-amber-200 shadow-sm ring-1 ring-amber-300/20 transition-transform group-hover:scale-105">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="hidden sm:block">
            <span className="block font-serif text-lg font-bold leading-none tracking-tight text-[var(--color-primary-scholarly)]">
              Libriya
            </span>
            <span className="mt-0.5 block text-[10px] font-medium tracking-wide text-[var(--color-ink-muted)]">
              Public Domain Library
            </span>
          </div>
        </Link>

        {/* Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          className="relative flex-1 max-w-lg"
        >
          <label htmlFor={searchInputId} className="sr-only">
            Search public domain classics by title or author
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              id={searchInputId}
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search classics or authors..."
              className="w-full rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface)] py-2 pl-10 pr-9 text-sm text-[var(--color-ink)] placeholder-[var(--color-ink-muted)]/75 shadow-2xs transition-all focus:border-[var(--color-accent-gold)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-gold)]/20"
            />
            {searchTerm ? (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container)] hover:text-[var(--color-ink)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-[var(--color-outline-variant)] bg-[var(--color-paper-container-low)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-ink-muted)] md:inline-block"
              >
                /
              </kbd>
            )}
          </div>
        </form>

        {/* Right Controls */}
        <nav aria-label="Primary" className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            href="/"
            aria-current={pathname === "/" ? "page" : undefined}
            className={`hidden items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors md:flex ${
              pathname === "/"
                ? "bg-[var(--color-paper-container)] text-[var(--color-primary-scholarly)]"
                : "text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container-low)] hover:text-[var(--color-ink)]"
            }`}
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Discover</span>
          </Link>

          <Link
            href="/library"
            aria-current={pathname === "/library" ? "page" : undefined}
            className={`hidden items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors md:flex ${
              pathname === "/library"
                ? "bg-[var(--color-paper-container)] text-[var(--color-primary-scholarly)]"
                : "text-[var(--color-ink-muted)] hover:bg-[var(--color-paper-container-low)] hover:text-[var(--color-ink)]"
            }`}
          >
            <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
            <span>Library</span>
            {favorites.length > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-primary-container)] px-1 text-[10px] font-bold text-white">
                {favorites.length}
              </span>
            )}
          </Link>

          {/* Compact Smart Dark Mode Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              resolvedTheme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"
            }
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:border-[var(--color-accent-gold)]/60 hover:text-[var(--color-ink)] transition-colors"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-300" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {/* Account Actions (desktop; mobile uses bottom nav) */}
          <div className="hidden items-center gap-1.5 md:flex">
            {user ? (
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                aria-label={`Account settings for ${user.username}`}
                className="flex max-w-[150px] items-center gap-2 rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface)] py-1 pl-1 pr-3 text-xs font-semibold text-[var(--color-ink)] shadow-2xs hover:border-[var(--color-accent-gold)] transition-all"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-container)] text-[11px] font-bold text-white">
                  {user.username.charAt(0).toUpperCase()}
                </span>
                <span className="truncate">{user.username}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuthModal("login")}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--color-outline-variant)] bg-[var(--color-surface)] px-3 py-2 text-xs font-semibold text-[var(--color-ink)] hover:bg-[var(--color-paper-container-low)] transition-colors"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal("register")}
                  className="rounded-lg bg-[var(--color-primary-container)] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-90 transition-opacity"
                >
                  Sign Up
                </button>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
