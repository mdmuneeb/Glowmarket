import { NextRequest, NextResponse } from "next/server";
import { getProducts, getCategories } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const query = sp.get("q") ?? undefined;
  const category = sp.get("category") ?? undefined;
  const skinType = sp.get("skinType") ?? undefined;
  const sort = sp.get("sort") as
    | "featured"
    | "price-asc"
    | "price-desc"
    | "rating"
    | "newest"
    | null;
  const inStockOnly = sp.get("inStock") === "true";
  const featuredOnly = sp.get("featured") === "true";
  const minPrice = sp.get("minPrice");
  const maxPrice = sp.get("maxPrice");
  const limit = sp.get("limit");

  const [products, categories] = await Promise.all([
    getProducts({
      query,
      category,
      skinType,
      inStockOnly,
      featuredOnly,
      minPriceCents: minPrice ? Math.round(Number(minPrice) * 100) : undefined,
      maxPriceCents: maxPrice ? Math.round(Number(maxPrice) * 100) : undefined,
      sort: sort ?? "featured",
      limit: limit ? Math.min(Number(limit), 100) : undefined,
    }),
    getCategories(),
  ]);

  return NextResponse.json({
    products,
    categories,
    count: products.length,
    currency: "USD",
  });
}
