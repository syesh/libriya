# Libriya

A fast, distraction-free, in-browser EPUB e-reader for public domain literature built with **Next.js 16 (App Router)**, **React 19**, **JavaScript**, and **Tailwind CSS v4**.

Browse 70,000+ free classics from [Project Gutenberg](https://www.gutenberg.org/) via [Gutendex](https://gutendex.com/), read directly in your browser with customizable typography and themes, and track your reading progress and finished books.

---

## Features

- **Public Domain Catalog (`/`)**
  - Featured **Book of the Day** hero section
  - Instant search with `/` keyboard shortcut and category filtering (`Fiction`, `Philosophy`, `History`, `Science`, `Poetry`)
  - Resilient 3-tier catalog loading (direct Gutendex → cached `/api/catalog` → built-in curated classics fallback)
  - Automatic mirror fallback for book covers (`gutenberg.pglaf.org` → `aleph.pglaf.org` → `www.gutenberg.org` → typographic cover)
- **In-Browser EPUB Reader (`/read/[id]`)**
  - Powered by `epubjs` with parallel metadata + compact EPUB loading through a hardened, cached proxy (`/api/proxy-epub`)
  - 1-click **Continuous Scroll** vs **Page Cards** toggle
  - **Paper**, **Sepia**, and **Night** themes
  - Adjustable font family (`Serif`, `Sans`, `Mono`), text size (`14px–24px`), and line spacing (`1.4–2.2`)
  - Interactive Table of Contents modal, keyboard navigation (`←` / `→` / `PageUp` / `PageDown`), and automatic reading progress saving
- **Personal Library & Reading Status (`/library`)**
  - Organize books across **Favorites**, **Currently Reading**, and **Finished** shelves
  - 1-click **Mark Done / Mark Finished** toggles on catalog cards, inside the reader toolbar, and in the library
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
| Data Sources | Gutendex API, Project Gutenberg / PGLAF Mirrors |
| Authentication | Server-side `scrypt` + HMAC-signed `HttpOnly` cookies (optional Supabase schema included) |

---

## Project Structure

```text
├── next.config.mjs               # Security headers (CSP, COOP, CORP) & image config
├── jsconfig.json                 # Path aliases (@/* -> ./src/*)
├── eslint.config.mjs             # ESLint (Next.js Core Web Vitals)
├── supabase/
│   └── schema.sql                # Optional PostgreSQL schema with RLS policies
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
| `AUTH_SECRET` | Recommended in production | Random 64-character hex string used to sign session cookies (`openssl rand -hex 32`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional | Supabase project URL if using Supabase OAuth/database sync |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional | Supabase anonymous key |

---

## Deploying to Vercel

1. Push your branch to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Add `AUTH_SECRET` under **Settings → Environment Variables** (generate via `openssl rand -hex 32`).
4. Click **Deploy**.

---

## License

Public domain e-books are provided by [Project Gutenberg](https://www.gutenberg.org/) and indexed by [Gutendex](https://gutendex.com/).
