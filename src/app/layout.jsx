import Providers from "@/components/Providers";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import "./globals.css";

export const metadata = {
  title: {
    default: "Libriya | Public Domain Ebook Reader",
    template: "%s | Libriya",
  },
  description:
    "A scholarly, mobile-first in-browser EPUB reader for 70,000+ free public domain classics from Project Gutenberg.",
  applicationName: "Libriya",
  keywords: [
    "epub reader",
    "public domain books",
    "project gutenberg",
    "free ebooks",
    "online book reader",
    "libriya",
  ],
  openGraph: {
    title: "Libriya | Public Domain Ebook Reader",
    description:
      "Read 70,000+ free public domain classics directly in your browser with offline support, bookmarks, and customizable typography.",
    type: "website",
    siteName: "Libriya",
  },
  twitter: {
    card: "summary_large_image",
    title: "Libriya | Public Domain Ebook Reader",
    description:
      "A distraction-free, mobile-first EPUB reader for public domain literature.",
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
    { media: "(prefers-color-scheme: light)", color: "#faf7f2" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1116" },
  ],
};

// Tiny synchronous FOUC-prevention script matching Modern Web Guidance
const colorSchemeInitScript = `try{var v=localStorage.getItem("color-scheme");if(v==="light"||v==="dark"){var m=document.querySelector('meta[name="color-scheme"]');if(m)m.content=v;}}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: colorSchemeInitScript }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-[var(--color-paper)] font-sans text-[var(--color-ink)] selection:bg-[#1a2b3c] selection:text-white">
        <Providers>
          <ErrorBoundary fallbackTitle="Application Error">
            {children}
          </ErrorBoundary>
        </Providers>
      </body>
    </html>
  );
}
