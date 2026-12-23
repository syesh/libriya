import Providers from "@/components/Providers";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import "./globals.css";
export const metadata = {
    title: {
        default: "Libriya | Public Domain Ebook Reader",
        template: "%s | Libriya",
    },
    description: "A scholarly, distraction-free in-browser EPUB reader for public domain literature.",
};
export default function RootLayout({ children, }) {
    return (<html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-[var(--color-paper)] font-sans text-[var(--color-ink)] selection:bg-[#1a2b3c] selection:text-white">
        <Providers>
          <ErrorBoundary fallbackTitle="Application Error">
            {children}
          </ErrorBoundary>
        </Providers>
      </body>
    </html>);
}
