import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserAndProfile } from "@/lib/auth";
import { slugify } from "@/lib/format";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  slug: z.string().trim().optional(),
  subtitle: z.string().trim().max(180).optional().nullable(),
  description: z.string().trim().min(5).max(3000).optional(),
  category_id: z.string().uuid().optional().nullable(),
  price_cents: z.number().int().min(100).max(500000).optional(),
  stock: z.number().int().min(0).max(10000).optional(),
  volume_ml: z.string().trim().max(40).optional().nullable(),
  skin_type: z.string().trim().optional(),
  key_ingredients: z.array(z.string().trim().min(1)).optional(),
  how_to_use: z.string().trim().max(1000).optional().nullable(),
  image_url: z.string().trim().optional().nullable(),
  is_featured: z.boolean().optional(),
  is_active: z.boolean().optional(),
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

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const parsed = patchSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid product update" },
      { status: 400 }
    );
  }

  const payload = { ...parsed.data };
  if (payload.slug) {
    payload.slug = slugify(payload.slug);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .update(payload)
    .eq("id", id)
    .select("*, category:categories(id, name, slug)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ product: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const supabase = await createClient();
  const { error } = await supabase.from("products").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
