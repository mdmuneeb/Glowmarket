"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { Category } from "@/types/database";

interface ShopFiltersProps {
  categories: Category[];
  initialQuery?: string;
  initialCategory?: string;
  initialSkinType?: string;
  initialSort?: string;
}

const SKIN_TYPES = [
  { label: "All Skin Types", value: "all" },
  { label: "Sensitive", value: "Sensitive" },
  { label: "Dry", value: "Dry" },
  { label: "Oily", value: "Oily" },
  { label: "Combination", value: "Combination" },
];

export function ShopFilters({
  categories,
  initialQuery = "",
  initialCategory = "all",
  initialSkinType = "all",
  initialSort = "featured",
}: ShopFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(initialQuery);

  const pushFilter = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([k, v]) => {
      if (!v || v === "all" || (k === "sort" && v === "featured")) {
        params.delete(k);
      } else {
        params.set(k, v);
      }
    });
    const qs = params.toString();
    router.push(qs ? `/shop?${qs}` : "/shop");
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    pushFilter({ q: query.trim() || null });
  };

  const hasFilters =
    Boolean(initialQuery) ||
    initialCategory !== "all" ||
    initialSkinType !== "all" ||
    initialSort !== "featured";

  return (
    <div className="space-y-4 rounded-2xl border border-hairline bg-white p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <form
          onSubmit={handleSearch}
          className="flex flex-1 items-center gap-2 rounded-full border border-hairline bg-cream px-4 py-2.5 focus-within:border-sage"
        >
          <Search size={16} className="text-ink-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search serums, ceramides, niacinamide, SPF…"
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                pushFilter({ q: null });
              }}
              className="text-ink-muted hover:text-ink"
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
          <button
            type="submit"
            className="rounded-full bg-sage px-4 py-1 text-xs font-semibold text-white hover:bg-sage-dark"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
            <SlidersHorizontal size={14} />
          </div>

          <select
            value={initialSkinType}
            onChange={(e) => pushFilter({ skinType: e.target.value })}
            aria-label="Filter by skin type"
            className="rounded-full border border-hairline bg-cream px-3.5 py-2 text-xs font-medium text-ink focus:border-sage focus:outline-none"
          >
            {SKIN_TYPES.map((st) => (
              <option key={st.value} value={st.value}>
                {st.label}
              </option>
            ))}
          </select>

          <select
            value={initialSort}
            onChange={(e) => pushFilter({ sort: e.target.value })}
            aria-label="Sort products"
            className="rounded-full border border-hairline bg-cream px-3.5 py-2 text-xs font-medium text-ink focus:border-sage focus:outline-none"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="newest">Newest</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                router.push("/shop");
              }}
              className="rounded-full px-3 py-2 text-xs font-medium text-sage hover:bg-sage-light"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Category Chips */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => pushFilter({ category: null })}
          className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
            initialCategory === "all"
              ? "bg-ink text-cream"
              : "bg-stone-soft text-ink-muted hover:text-ink"
          }`}
        >
          All Products
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => pushFilter({ category: cat.slug })}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
              initialCategory === cat.slug
                ? "bg-ink text-cream"
                : "bg-stone-soft text-ink-muted hover:text-ink"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>
    </div>
  );
}
