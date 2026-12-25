import Link from "next/link";
import { CATALOG_CATEGORIES } from "@/lib/bookUtils";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-[var(--color-outline-variant)] bg-[var(--color-paper-container-low)] pb-20 md:pb-0">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row lg:px-10">
        <div className="flex flex-col items-center gap-1.5 text-center sm:flex-row sm:gap-2.5 sm:text-left">
          <Link href="/" className="inline-flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt=""
              width={24}
              height={24}
              className="h-6 w-6 shrink-0 rounded-md"
            />
            <span className="font-serif text-lg font-bold text-[var(--color-primary-scholarly)]">
              Libriya
            </span>
          </Link>
          <p className="text-sm text-[var(--color-ink-muted)]">
            &mdash; A Quiet Digital Library
          </p>
        </div>

        <nav
          aria-label="Footer genres"
          className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm"
        >
          {CATALOG_CATEGORIES.slice(1).map((cat) => (
            <Link
              key={cat.id}
              href={`/?topic=${encodeURIComponent(cat.topic)}`}
              className="text-[var(--color-ink-muted)] underline-offset-4 hover:text-[var(--color-primary-scholarly)] hover:underline transition-colors duration-150"
            >
              {cat.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
