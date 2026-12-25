export default function manifest() {
  return {
    name: "Libriya — Public Domain Ebook Reader",
    short_name: "Libriya",
    description:
      "Read 70,000+ free public domain classics from Project Gutenberg with offline support, bookmarks, and customizable typography.",
    start_url: "/",
    display: "standalone",
    background_color: "#0e1116",
    theme_color: "#0f1f33",
    orientation: "any",
    categories: ["books", "education", "entertainment"],
    icons: [
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any maskable",
      },
    ],
  };
}
