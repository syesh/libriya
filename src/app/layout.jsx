import Providers from "@/components/Providers";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Libriya — A Quiet Digital Library",
    template: "%s | Libriya",
  },
  description:
    "Discover and read curated English classics in a serene, beautifully typeset digital reading room with bookmarks, notes, and offline support.",
  applicationName: "Libriya",
  keywords: [
    "digital library",
    "ebook reader",
    "classic literature",
    "reading room",
    "libriya",
  ],
  openGraph: {
    title: "Libriya — A Quiet Digital Library",
    description:
      "Read curated English classics in a beautifully typeset reading room with margin notes, bookmarks, and offline support.",
    type: "website",
    siteName: "Libriya",
  },
  twitter: {
    card: "summary_large_image",
    title: "Libriya — A Quiet Digital Library",
    description:
      "A calm, beautifully typeset digital reading room for classic English literature.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Libriya",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcf9f3" },
    { media: "(prefers-color-scheme: dark)", color: "#111318" },
  ],
};

// Tiny synchronous FOUC-prevention script matching Modern Web Guidance
const colorSchemeInitScript = `try{var v=localStorage.getItem("color-scheme");if(v==="light"||v==="dark"){var m=document.querySelector('meta[name="color-scheme"]');if(m)m.content=v;}}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;0,6..72,700;1,6..72,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: colorSchemeInitScript }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-[var(--color-paper)] font-sans text-[var(--color-ink)] selection:bg-[var(--color-brass-soft)] selection:text-[var(--color-ink)]">
        <Providers>
          <ErrorBoundary fallbackTitle="Application Error">
            {children}
          </ErrorBoundary>
        </Providers>
      </body>
    </html>
  );
}
