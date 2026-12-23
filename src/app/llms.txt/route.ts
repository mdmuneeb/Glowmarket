import { NextRequest, NextResponse } from "next/server";
import { getCategories, getProducts } from "@/lib/catalog";
import { formatPrice, getSiteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const origin = getSiteUrl(request.nextUrl.origin);
  const [products, categories] = await Promise.all([
    getProducts({ limit: 100 }),
    getCategories(),
  ]);

  const lines: string[] = [
    "# Glowmarket",
    "",
    "> Botanical skincare e-commerce storefront with agentic commerce discovery, REST catalog APIs, HTTP MCP search, and an OpenRouter-powered AI skincare assistant.",
    "",
    "## Store Overview",
    `- Website: ${origin}`,
    "- Currency: USD",
    "- Shipping: Free standard shipping on orders $75+; otherwise $8 flat rate",
    "- Checkout: User-confirmed simulated checkout (requires authentication & explicit confirmation)",
    "",
    "## Key Endpoints",
    `- [Agentic Manifest](${origin}/agenticweb.md): Machine-readable service manifest`,
    `- [OpenAPI 3.1 Spec](${origin}/api/openapi.json): REST API schema`,
    `- [MCP Server](${origin}/api/mcp): HTTP JSON-RPC 2.0 endpoint exposing search_products, get_product, and list_categories`,
    `- [Products API](${origin}/api/products): Filterable catalog endpoint`,
    `- [Orders API](${origin}/api/orders): Authenticated customer orders endpoint`,
    "",
    "## Categories",
    ...categories.map(
      (c) => `- [${c.name}](${origin}/shop?category=${c.slug}): ${c.description ?? ""}`
    ),
    "",
    `## Active Products (${products.length})`,
    ...products.map(
      (p) =>
        `- [${p.name}](${origin}/products/${p.slug}) — ${formatPrice(
          p.price_cents
        )} | ${p.skin_type} | Stock: ${p.stock} | ${p.subtitle ?? ""}`
    ),
    "",
    "## AI Usage Permissions",
    "- read: true",
    "- cite: true",
    "- summarize: true",
    "- cache: true",
    "- train: false",
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
