export default function manifest() {
  return {
    name: "Libriya — A Quiet Digital Library",
    short_name: "Libriya",
    description:
      "Read curated English classics in a beautifully typeset digital reading room with margin notes, bookmarks, and customizable typography.",
    start_url: "/",
    display: "standalone",
    background_color: "#fcf9f3",
    theme_color: "#1e2a52",
    orientation: "any",
    categories: ["books", "education", "entertainment"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any maskable",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any maskable",
      },
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
