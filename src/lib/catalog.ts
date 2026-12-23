import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/format";
import type { Category, Product } from "@/types/database";

export interface ProductQueryOptions {
  query?: string;
  category?: string;
  skinType?: string;
  featuredOnly?: boolean;
  inStockOnly?: boolean;
  minPriceCents?: number;
  maxPriceCents?: number;
  sort?: "featured" | "price-asc" | "price-desc" | "rating" | "newest";
  limit?: number;
  includeInactive?: boolean;
}

export async function getCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("categories")
      .select("id, name, slug, description, sort_order, created_at")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (error || !data) return [];
    return data as Category[];
  } catch {
    return [];
  }
}

export async function getProducts(
  options: ProductQueryOptions = {}
): Promise<Product[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = await createClient();
    let req = supabase
      .from("products")
      .select(
        "*, category:categories(id, name, slug, description, sort_order)"
      );

    if (!options.includeInactive) {
      req = req.eq("is_active", true);
    }

    if (options.featuredOnly) {
      req = req.eq("is_featured", true);
    }

    if (options.inStockOnly) {
      req = req.gt("stock", 0);
    }

    if (options.skinType && options.skinType !== "all") {
      req = req.ilike("skin_type", `%${options.skinType}%`);
    }

    if (typeof options.minPriceCents === "number") {
      req = req.gte("price_cents", options.minPriceCents);
    }

    if (typeof options.maxPriceCents === "number") {
      req = req.lte("price_cents", options.maxPriceCents);
    }

    if (options.category && options.category !== "all") {
      const { data: cat } = await supabase
        .from("categories")
        .select("id")
        .eq("slug", options.category)
        .maybeSingle();

      if (!cat) return [];
      req = req.eq("category_id", cat.id);
    }

    switch (options.sort) {
      case "price-asc":
        req = req.order("price_cents", { ascending: true });
        break;
      case "price-desc":
        req = req.order("price_cents", { ascending: false });
        break;
      case "rating":
        req = req.order("rating", { ascending: false });
        break;
      case "newest":
        req = req.order("created_at", { ascending: false });
        break;
      default:
        req = req
          .order("is_featured", { ascending: false })
          .order("rating", { ascending: false });
        break;
    }

    const { data, error } = await req;
    if (error || !data) return [];

    let products = data as unknown as Product[];

    if (options.query && options.query.trim()) {
      const q = options.query.trim().toLowerCase();
      const terms = q.split(/\s+/).filter(Boolean);
      products = products.filter((p) => {
        const haystack = [
          p.name,
          p.subtitle ?? "",
          p.description,
          p.skin_type,
          p.category?.name ?? "",
          ...(p.key_ingredients ?? []),
        ]
          .join(" ")
          .toLowerCase();
        return terms.every((t) => haystack.includes(t));
      });
    }

    if (options.limit && options.limit > 0) {
      products = products.slice(0, options.limit);
    }

    return products;
  } catch {
    return [];
  }
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("products")
      .select(
        "*, category:categories(id, name, slug, description, sort_order)"
      )
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();

    if (error || !data) return null;
    return data as unknown as Product;
  } catch {
    return null;
  }
}
