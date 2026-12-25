import CatalogClient from "@/components/catalog/CatalogClient";
import { fetchGutendexCatalog } from "@/lib/server/gutendex";
export default async function CatalogPage({ searchParams }) {
    const resolved = await searchParams;
    const rawPage = Number.parseInt(resolved.page || "1", 10);
    const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
    const search = resolved.search || "";
    const topic = resolved.topic || "";
    const params = new URLSearchParams({ page: String(page) });
    if (search.trim()) {
        params.set("search", search.trim());
    }
    else if (topic.trim()) {
        params.set("topic", topic.trim());
    }
    const cacheKey = `/api/catalog?${params.toString()}`;
    let initialCatalog = null;
    try {
        // Keep SSR timeout short so Vercel page loads never stall if Gutendex throttles cloud IPs
        const data = await fetchGutendexCatalog({ page, search, topic, timeoutMs: 2500 });
        initialCatalog = { key: cacheKey, data };
    }
    catch {
        // Graceful fallback: client will fetch directly from Gutendex or curated fallback
        initialCatalog = null;
    }
    return <CatalogClient initialCatalog={initialCatalog}/>;
}
