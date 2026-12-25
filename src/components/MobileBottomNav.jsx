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
  const { favorites } = useLibrary();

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

  return (
    <nav
      aria-label="Mobile navigation"
      className="pb-safe fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--color-outline-variant)] bg-[var(--color-paper)]/95 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 px-2 pt-1.5">
        <Link
          href="/"
          aria-current={pathname === "/" ? "page" : undefined}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors ${
            pathname === "/"
              ? "text-[var(--color-primary-scholarly)]"
              : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
          }`}
        >
          <Compass className="h-5 w-5" aria-hidden="true" />
          <span>Discover</span>
        </Link>

        <Link
          href="/library"
          aria-current={pathname === "/library" ? "page" : undefined}
          className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors ${
            pathname === "/library"
              ? "text-[var(--color-primary-scholarly)]"
              : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
          }`}
        >
          <div className="relative">
            <BookmarkCheck className="h-5 w-5" aria-hidden="true" />
            {favorites.length > 0 && (
              <span className="absolute -right-2.5 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-accent-gold)] px-1 text-[9px] font-bold text-[#0f1f33]">
                {favorites.length > 99 ? "99+" : favorites.length}
              </span>
            )}
          </div>
          <span>Library</span>
        </Link>

        <button
          type="button"
          onClick={handleFocusSearch}
          className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors"
        >
          <Search className="h-5 w-5" aria-hidden="true" />
          <span>Search</span>
        </button>

        <button
          type="button"
          onClick={() => openAuthModal("login")}
          className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors"
        >
          {user ? (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-primary-container)] text-[10px] font-bold text-white">
              {user.username.charAt(0).toUpperCase()}
            </span>
          ) : (
            <User className="h-5 w-5" aria-hidden="true" />
          )}
          <span className="max-w-[64px] truncate">
            {user ? user.username : "Account"}
          </span>
        </button>
      </div>
    </nav>
  );
}
