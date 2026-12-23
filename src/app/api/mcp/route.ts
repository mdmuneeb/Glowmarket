import { NextRequest, NextResponse } from "next/server";
import { getCategories, getProductBySlug, getProducts } from "@/lib/catalog";
import { formatPrice, getSiteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

const MCP_TOOLS = [
  {
    name: "search_products",
    description:
      "Search and filter Glowmarket botanical skincare products by keyword, category slug, skin type, stock availability, or max USD price.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search term (e.g. 'vitamin c', 'hydrating', 'niacinamide')" },
        category: { type: "string", description: "Category slug (cleansers, serums, moisturizers, spf-treatments)" },
        skin_type: { type: "string", description: "Skin type (Dry, Oily, Sensitive, Combination, All Skin Types)" },
        max_price_usd: { type: "number", description: "Maximum price in USD" },
        in_stock_only: { type: "boolean", description: "Return only in-stock products" },
        limit: { type: "integer", description: "Max results (default 10)" },
      },
    },
  },
  {
    name: "get_product",
    description: "Get full details for a single Glowmarket product by its slug.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Product slug (e.g. 'lumina-vitamin-c-serum')" },
      },
      required: ["slug"],
    },
  },
  {
    name: "list_categories",
    description: "List all Glowmarket skincare categories.",
    inputSchema: { type: "object", properties: {} },
  },
];

export async function GET(request: NextRequest) {
  const origin = getSiteUrl(request.nextUrl.origin);
  return NextResponse.json({
    name: "glowmarket-catalog-search",
    version: "1.0.0",
    protocol: "mcp-http-jsonrpc-2.0",
    endpoint: `${origin}/api/mcp`,
    description:
      "HTTP MCP server providing product search, category discovery, and SKU details for Glowmarket skincare.",
    tools: MCP_TOOLS,
  });
}

export async function POST(request: NextRequest) {
  const origin = getSiteUrl(request.nextUrl.origin);
  const body = (await request.json().catch(() => null)) as {
    jsonrpc?: string;
    id?: string | number | null;
    method?: string;
    params?: Record<string, unknown>;
  } | null;

  if (!body || !body.method) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32600, message: "Invalid JSON-RPC request" },
      },
      { status: 400 }
    );
  }

  const id = body.id ?? null;

  if (body.method === "initialize") {
    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: {
          name: "glowmarket-catalog-search",
          version: "1.0.0",
        },
      },
    });
  }

  if (body.method === "tools/list") {
    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      result: { tools: MCP_TOOLS },
    });
  }

  if (body.method === "tools/call") {
    const toolName = String(body.params?.name ?? "");
    const args = (body.params?.arguments ?? {}) as Record<string, unknown>;

    if (toolName === "list_categories") {
      const categories = await getCategories();
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [
            {
              type: "text",
              text: JSON.stringify(categories, null, 2),
            },
          ],
        },
      });
    }

    if (toolName === "get_product") {
      const slug = String(args.slug ?? "");
      const product = await getProductBySlug(slug);
      if (!product) {
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: {
            isError: true,
            content: [{ type: "text", text: `Product '${slug}' not found.` }],
          },
        });
      }
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  ...product,
                  price_usd: formatPrice(product.price_cents),
                  url: `${origin}/products/${product.slug}`,
                },
                null,
                2
              ),
            },
          ],
        },
      });
    }

    if (toolName === "search_products") {
      const products = await getProducts({
        query: typeof args.query === "string" ? args.query : undefined,
        category: typeof args.category === "string" ? args.category : undefined,
        skinType: typeof args.skin_type === "string" ? args.skin_type : undefined,
        maxPriceCents:
          typeof args.max_price_usd === "number"
            ? Math.round(args.max_price_usd * 100)
            : undefined,
        inStockOnly: args.in_stock_only === true,
        limit:
          typeof args.limit === "number" ? Math.min(args.limit, 25) : 10,
      });

      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  count: products.length,
                  currency: "USD",
                  products: products.map((p) => ({
                    id: p.id,
                    name: p.name,
                    slug: p.slug,
                    category: p.category?.name ?? null,
                    price_usd: formatPrice(p.price_cents),
                    stock: p.stock,
                    skin_type: p.skin_type,
                    key_ingredients: p.key_ingredients,
                    rating: p.rating,
                    url: `${origin}/products/${p.slug}`,
                  })),
                },
                null,
                2
              ),
            },
          ],
        },
      });
    }

    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Unknown tool: ${toolName}` },
    });
  }

  return NextResponse.json({
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Unknown method: ${body.method}` },
  });
}
