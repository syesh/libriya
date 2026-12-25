# Libriya

A fast, distraction-free, in-browser EPUB e-reader for public domain literature built with **Next.js 16 (App Router)**, **React 19**, **JavaScript**, and **Tailwind CSS v4**.

Browse **320,000+ free, legal public-domain books** from [Project Gutenberg](https://www.gutenberg.org/) (via [Gutendex](https://gutendex.com/)), [Internet Archive Verified Public Libraries](https://archive.org/) (Library of Congress, NYPL, Boston Public Library, University of Toronto, Biodiversity Heritage Library, UC Libraries), and [Open Library](https://openlibrary.org/), read directly in your browser with customizable typography and themes, and track your reading progress, bookmarks, notes, streaks, and offline library.

---

## Features

- **Multi-Source Public Domain Catalog (`/`)**
  - **320,000+ verified legal public-domain EPUBs** across Project Gutenberg, Internet Archive Verified Public Libraries, and Open Library (`All`, `Gutenberg`, `Archive`, and `Open Library` source selector)
  - Featured **Book of the Day** hero section & **Continue Reading** quick-resume strip
  - Instant search with `/` keyboard shortcut, category filtering (`Fiction`, `Philosophy`, `History`, `Science`, `Poetry`), language & sort filters, and Book Quick-Details preview sheet
  - Fast mirror-prioritized covers (`www.gutenberg.org` → `gutenberg.nabasny.com` → `gutenberg.pglaf.org` → Internet Archive / Open Library covers → typographic fallback)
- **Fast, Touch-First In-Browser EPUB Reader (`/read/[id]`)**
  - Powered by `epubjs` with **pass-through streaming** via `/api/proxy-epub` (first-chunk ZIP magic-byte verification, multi-mirror racing, 16-slot server LRU cache), **IndexedDB auto-caching** (<30ms repeat opens), and bandwidth-aware **hover/preview prefetching**
  - 1-click **Continuous Scroll** vs **Page Cards** toggle, tap-to-toggle distraction-free chrome, and horizontal touch swipe page turns
  - **Paper**, **Sepia**, and **Night** themes (plus app-wide adaptive Light/Dark mode)
  - Adjustable font family (`Serif`, `Sans`, `Mono`), text size (`14px–24px`), and line spacing (`1.4–2.2`)
  - Interactive Table of Contents, **Bookmarks & Personal Notes** (exact CFI jump), keyboard navigation (`←` / `→` / `PageUp` / `PageDown`), and 1-tap **Save Offline**
- **Personal Library, Analytics & PWA (`/library`)**
  - Organize books across **Favorites**, **Currently Reading**, **Finished**, and **Offline Ready** shelves with in-library search
  - **Reading Stats, Daily Goal & Streak** tracker
  - Installable **PWA** with service worker app-shell caching and IndexedDB offline EPUB storage
  - Works in **Guest Mode** (browser-local) or with per-user accounts
- **Simple Username & Password Accounts**
  - Server-backed registration and login (`/api/auth/*`) using Node's `crypto.scryptSync` with per-user random salts, `timingSafeEqual` verification, and HMAC-SHA256 signed `HttpOnly` session cookies
- **Security & Accessibility**
  - Strict Content Security Policy (CSP), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `COOP`, and `CORP` headers
  - SSRF-hardened EPUB proxy (HTTPS-only allowlisted domains, manual redirect validation, 50 MB streaming limit, ZIP/EPUB magic-byte verification, Fetch Metadata guard)
  - Native accessible `<dialog>` modals, semantic landmarks, ARIA live-region toasts, and keyboard navigation

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| UI Library | React 19 (JavaScript / JSX) |
| Styling | Tailwind CSS v4, Lucide Icons |
| EPUB Engine | `epubjs` |
| Data Sources | Gutendex API, Project Gutenberg Mirrors, Internet Archive Verified Public Libraries, Open Library |
| Authentication | Server-side `scrypt` + HMAC-signed `HttpOnly` cookies |

---

## Project Structure

```text
├── next.config.mjs               # Security headers (CSP, COOP, CORP) & image config
├── jsconfig.json                 # Path aliases (@/* -> ./src/*)
├── eslint.config.mjs             # ESLint (Next.js Core Web Vitals)
└── src/
    ├── app/
    │   ├── layout.jsx            # Root layout with Providers & ErrorBoundary
    │   ├── page.jsx              # Server-rendered Catalog page
    │   ├── library/page.jsx      # Favorites, Currently Reading & Finished shelves
    │   ├── read/[id]/page.jsx    # In-browser EPUB reader
    │   └── api/
    │       ├── auth/             # register, login, logout, me routes
    │       ├── catalog/route.js  # Cached Gutendex proxy with fallback
    │       └── proxy-epub/       # Hardened, cached EPUB mirror proxy
    ├── components/
    │   ├── Header.jsx            # Sticky header, search bar, account controls
    │   ├── Footer.jsx            # Category links & Gutenberg attribution
    │   ├── AuthModal.jsx         # Tabbed Sign In / Create Account modal
    │   ├── BookCard.jsx          # Book card with favorite & Mark Done controls
    │   ├── Providers.jsx         # Root React Context composition
    │   ├── catalog/              # Hero, CategoryTabs, CatalogClient, PaginationBar
    │   ├── reader/               # ReaderToolbar, SettingsPanel, TocModal, FinishedPrompt
    │   └── ui/                   # Native <dialog> Modal, BookCover, ErrorBoundary, Toasts
    ├── context/                  # AuthContext, LibraryContext, ReaderSettingsContext, ToastContext
    ├── hooks/                    # useCatalog, useEpubReader, useDebounce
    └── lib/                      # storage, bookUtils, fallbackCatalog, server/auth, server/gutendex
```

---

## Getting Started

### Prerequisites

- **Node.js 20+** and **npm**

### Local Development

```bash
# 1. Clone the repository
git clone https://github.com/syesh/open-library.git
cd open-library

# 2. Install dependencies
npm install

# 3. (Optional) Configure environment variables
cp .env.example .env.local

# 4. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build optimized production bundle |
| `npm run start` | Run production server |
| `npm run lint` | Run ESLint checks |

---

## Environment Variables

Copy `.env.example` to `.env.local` (or configure in Vercel Project Settings):

| Variable | Required | Description |
| --- | --- | --- |
| `AUTH_SECRET` | Required in production | Random 64-character hex string used to sign session cookies (`openssl rand -hex 32`) |

---

## Deploying to Vercel

1. Push your branch to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Add `AUTH_SECRET` under **Settings → Environment Variables** (generate via `openssl rand -hex 32`).
4. Click **Deploy**.

---

## License

Public domain e-books are provided by [Project Gutenberg](https://www.gutenberg.org/) and indexed by [Gutendex](https://gutendex.com/).
