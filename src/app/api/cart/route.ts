import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { calculateShippingCents } from "@/lib/format";

export const dynamic = "force-dynamic";

const addSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(20).default(1),
});

const updateSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(0).max(20),
});

async function loadCartSummary(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data, error } = await supabase
    .from("cart_items")
    .select(
      "id, user_id, product_id, quantity, created_at, product:products(id, name, slug, subtitle, price_cents, stock, volume_ml, skin_type, image_url, is_active, category:categories(id, name, slug))"
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  const items = (data ?? []).filter((row) => row.product);
  const subtotalCents = items.reduce((sum, item) => {
    const prod = item.product as unknown as { price_cents: number };
    return sum + prod.price_cents * item.quantity;
  }, 0);
  const shippingCents = calculateShippingCents(subtotalCents);
  const totalCents = subtotalCents + shippingCents;
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items,
    itemCount,
    subtotalCents,
    shippingCents,
    totalCents,
    currency: "USD",
  };
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({
      items: [],
      itemCount: 0,
      subtotalCents: 0,
      shippingCents: 0,
      totalCents: 0,
      currency: "USD",
      authenticated: false,
    });
  }

  try {
    const summary = await loadCartSummary(supabase, user.id);
    return NextResponse.json({ ...summary, authenticated: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load cart" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to add items to your cart." },
      { status: 401 }
    );
  }

  const parsed = addSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid cart request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { productId, quantity } = parsed.data;

  const { data: product, error: prodErr } = await supabase
    .from("products")
    .select("id, name, stock, is_active")
    .eq("id", productId)
    .maybeSingle();

  if (prodErr || !product || !product.is_active) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const { data: existing } = await supabase
    .from("cart_items")
    .select("id, quantity")
    .eq("user_id", user.id)
    .eq("product_id", productId)
    .maybeSingle();

  const nextQty = (existing?.quantity ?? 0) + quantity;
  if (nextQty > product.stock) {
    return NextResponse.json(
      {
        error: `Only ${product.stock} left in stock for ${product.name}.`,
      },
      { status: 409 }
    );
  }

  if (existing) {
    const { error } = await supabase
      .from("cart_items")
      .update({ quantity: nextQty })
      .eq("id", existing.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  } else {
    const { error } = await supabase.from("cart_items").insert({
      user_id: user.id,
      product_id: productId,
      quantity: nextQty,
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  const summary = await loadCartSummary(supabase, user.id);
  return NextResponse.json({ ...summary, authenticated: true });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = updateSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid update payload" },
      { status: 400 }
    );
  }

  const { productId, quantity } = parsed.data;

  if (quantity === 0) {
    const { error } = await supabase
      .from("cart_items")
      .delete()
      .eq("user_id", user.id)
      .eq("product_id", productId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  } else {
    const { data: product } = await supabase
      .from("products")
      .select("stock, name")
      .eq("id", productId)
      .maybeSingle();

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    if (quantity > product.stock) {
      return NextResponse.json(
        { error: `Only ${product.stock} left in stock for ${product.name}.` },
        { status: 409 }
      );
    }

    const { error } = await supabase
      .from("cart_items")
      .update({ quantity })
      .eq("user_id", user.id)
      .eq("product_id", productId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  const summary = await loadCartSummary(supabase, user.id);
  return NextResponse.json({ ...summary, authenticated: true });
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const productId = request.nextUrl.searchParams.get("productId");
  if (productId) {
    await supabase
      .from("cart_items")
      .delete()
      .eq("user_id", user.id)
      .eq("product_id", productId);
  } else {
    await supabase.from("cart_items").delete().eq("user_id", user.id);
  }

  const summary = await loadCartSummary(supabase, user.id);
  return NextResponse.json({ ...summary, authenticated: true });
}
