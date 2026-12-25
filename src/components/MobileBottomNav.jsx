"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BookmarkCheck, Compass, Search, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLibrary } from "@/context/LibraryContext";

export default function MobileBottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, openAuthModal } = useAuth();
  const { progressMap, favorites } = useLibrary();
  const shelfCount = user
    ? new Set([
        ...Object.keys(progressMap || {}),
        ...(favorites || []).map((f) => String(f.book_id)),
      ]).size
    : 0;

  // Hide on immersive reader route
  if (pathname?.startsWith("/read/")) return null;

  const handleFocusSearch = () => {
    const input = document.querySelector('header input[type="search"]');
    if (input) {
      input.focus();
      input.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      router.push("/");
    }
  };

  const isDiscover = pathname === "/";
  const isLibrary = pathname === "/library";

  return (
    <nav
      aria-label="Mobile navigation"
      className="pb-safe fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--color-outline-variant)] bg-[var(--color-paper)]/95 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 px-2">
        <Link
          href="/"
          aria-current={isDiscover ? "page" : undefined}
          className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 text-[11px] transition-colors ${
            isDiscover
              ? "font-semibold text-[var(--color-primary-scholarly)]"
              : "font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-primary-scholarly)]"
          }`}
        >
          {isDiscover && (
            <span
              aria-hidden="true"
              className="absolute top-0 h-0.5 w-8 rounded-full bg-[var(--color-accent-gold)]"
            />
          )}
          <Compass className="h-5 w-5" aria-hidden="true" />
          <span>Discover</span>
        </Link>

        <Link
          href="/library"
          aria-current={isLibrary ? "page" : undefined}
          className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 text-[11px] transition-colors ${
            isLibrary
              ? "font-semibold text-[var(--color-primary-scholarly)]"
              : "font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-primary-scholarly)]"
          }`}
        >
          {isLibrary && (
            <span
              aria-hidden="true"
              className="absolute top-0 h-0.5 w-8 rounded-full bg-[var(--color-accent-gold)]"
            />
          )}
          <div className="relative">
            <BookmarkCheck className="h-5 w-5" aria-hidden="true" />
            {shelfCount > 0 && (
              <span className="absolute -right-2.5 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-primary-container)] px-1 text-[9px] font-bold text-white">
                {shelfCount > 99 ? "99+" : shelfCount}
              </span>
            )}
          </div>
          <span>My Shelf</span>
        </Link>

        <button
          type="button"
          onClick={handleFocusSearch}
          className="flex min-h-[54px] flex-col items-center justify-center gap-1 text-[11px] font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-primary-scholarly)] transition-colors"
        >
          <Search className="h-5 w-5" aria-hidden="true" />
          <span>Search</span>
        </button>

        <button
          type="button"
          onClick={() => openAuthModal("login")}
          className="flex min-h-[54px] flex-col items-center justify-center gap-1 text-[11px] font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-primary-scholarly)] transition-colors"
        >
          {user ? (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-primary-container)] text-[10px] font-bold text-white">
              {user.username.charAt(0).toUpperCase()}
            </span>
          ) : (
            <User className="h-5 w-5" aria-hidden="true" />
          )}
          <span className="max-w-[68px] truncate">
            {user ? user.username : "Sign In"}
          </span>
        </button>
      </div>
    </nav>
  );
}
