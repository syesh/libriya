import CatalogClient from "@/components/catalog/CatalogClient";
import { fetchMultiSourceCatalog } from "@/lib/server/bookSources";

export default async function CatalogPage({ searchParams }) {
  const resolved = await searchParams;
  const rawPage = Number.parseInt(resolved.page || "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const search = resolved.search || "";
  const topic = resolved.topic || "";
  const languages = resolved.languages || "";
  const sort = resolved.sort || "popular";
  const source = resolved.source || "all";

  const params = new URLSearchParams({ page: String(page) });
  if (search.trim()) {
    params.set("search", search.trim());
  } else if (topic.trim()) {
    params.set("topic", topic.trim());
  }
  if (languages.trim()) {
    params.set("languages", languages.trim());
  }
  if (sort && sort !== "popular") {
    params.set("sort", sort);
  }
  if (source && source !== "all") {
    params.set("source", source);
  }
  const cacheKey = `/api/catalog?${params.toString()}`;

  let initialCatalog = null;
  try {
    const data = await fetchMultiSourceCatalog({
      page,
      search,
      topic,
      languages,
      sort,
      source,
      timeoutMs: 2500,
    });
    initialCatalog = { key: cacheKey, data };
  } catch {
    initialCatalog = null;
  }

  return <CatalogClient initialCatalog={initialCatalog} />;
}
