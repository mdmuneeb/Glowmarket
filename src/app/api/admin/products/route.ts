import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserAndProfile } from "@/lib/auth";
import { slugify } from "@/lib/format";

export const dynamic = "force-dynamic";

const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().optional(),
  subtitle: z.string().trim().max(180).optional().nullable(),
  description: z.string().trim().min(5).max(3000),
  category_id: z.string().uuid().optional().nullable(),
  price_cents: z.number().int().min(100).max(500000),
  stock: z.number().int().min(0).max(10000),
  volume_ml: z.string().trim().max(40).optional().nullable(),
  skin_type: z.string().trim().default("All Skin Types"),
  key_ingredients: z.array(z.string().trim().min(1)).default([]),
  how_to_use: z.string().trim().max(1000).optional().nullable(),
  image_url: z.string().trim().optional().nullable(),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
});

async function requireAdmin() {
  const { user, profile } = await getCurrentUserAndProfile();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (profile?.role !== "admin") {
    return {
      error: NextResponse.json(
        { error: "Admin privileges required." },
        { status: 403 }
      ),
    };
  }
  return { user, profile };
}

export async function GET() {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("*, category:categories(id, name, slug)")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ products: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const parsed = productSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid product data",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const slug = input.slug && input.slug.length > 0 ? slugify(input.slug) : slugify(input.name);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .insert({
      ...input,
      slug,
      subtitle: input.subtitle || null,
      category_id: input.category_id || null,
      volume_ml: input.volume_ml || null,
      how_to_use: input.how_to_use || null,
      image_url: input.image_url || "/images/products/niacinamide-serum.jpg",
    })
    .select("*, category:categories(id, name, slug)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ product: data }, { status: 201 });
}
