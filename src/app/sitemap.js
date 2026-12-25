import { DAILY_FEATURED_CLASSICS } from "@/lib/bookUtils";

export default function sitemap() {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "https://libriya.vercel.app");
  const now = new Date();

  const staticRoutes = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/library`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
  ];

  const featuredBookRoutes = DAILY_FEATURED_CLASSICS.map((book) => ({
    url: `${baseUrl}/read/${book.id}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...featuredBookRoutes];
}
