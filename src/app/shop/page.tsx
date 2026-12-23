import { Suspense } from "react";
import { getCategories, getProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";
import { ShopFilters } from "@/components/ShopFilters";

export const dynamic = "force-dynamic";

interface ShopPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    skinType?: string;
    sort?: string;
  }>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const sp = await searchParams;
  const query = sp.q ?? "";
  const category = sp.category ?? "all";
  const skinType = sp.skinType ?? "all";
  const sort = (sp.sort ?? "featured") as
    | "featured"
    | "price-asc"
    | "price-desc"
    | "rating"
    | "newest";

  const [categories, products] = await Promise.all([
    getCategories(),
    getProducts({ query, category, skinType, sort }),
  ]);

  const activeCategory = categories.find((c) => c.slug === category);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-sage">
          Glowmarket Catalog
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold text-ink sm:text-5xl">
          {activeCategory ? activeCategory.name : "All Skincare"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">
          {activeCategory?.description ??
            "Explore dermatologist-inspired botanical formulas designed to calm, hydrate, and brighten your skin barrier."}
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-28 animate-pulse rounded-2xl border border-hairline bg-white" />
        }
      >
        <ShopFilters
          categories={categories}
          initialQuery={query}
          initialCategory={category}
          initialSkinType={skinType}
          initialSort={sort}
        />
      </Suspense>

      <div className="mt-6 flex items-center justify-between text-xs text-ink-muted">
        <p>
          Showing <span className="font-semibold text-ink">{products.length}</span>{" "}
          {products.length === 1 ? "product" : "products"}
          {query ? ` for “${query}”` : ""}
        </p>
        <p>All prices in USD</p>
      </div>

      {products.length > 0 ? (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-2xl border border-hairline bg-white px-6 py-16 text-center">
          <p className="font-serif text-2xl text-ink">No matching products found</p>
          <p className="mt-2 text-sm text-ink-muted">
            Try clearing a filter or searching for another ingredient like
            “niacinamide”, “ceramide”, or “SPF”.
          </p>
        </div>
      )}
    </div>
  );
}
