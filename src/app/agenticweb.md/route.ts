import { NextRequest, NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const origin = getSiteUrl(request.nextUrl.origin);
  const today = new Date().toISOString().slice(0, 10);

  const markdown = `---
agenticweb: "1"
description: "Glowmarket botanical skincare e-commerce catalog, search, MCP endpoint, and user-confirmed checkout."
updated: "${today}"

organization:
  name: "Glowmarket"
  legal_name: "Glowmarket Commerce, Inc."
  website: "${origin}"
  address:
    street: "100 Commerce Blvd"
    city: "San Francisco"
    postal_code: "94105"
    country: "US"

contacts:
  support: "mailto:support@glowmarket.example"
  security: "mailto:security@glowmarket.example"
  privacy: "mailto:privacy@glowmarket.example"
  sales: "${origin}/contact"

links:
  - name: "storefront"
    url: "${origin}/shop"
    description: "Browse Glowmarket skincare products"
  - name: "privacy"
    url: "${origin}/privacy"
  - name: "terms"
    url: "${origin}/terms"
  - name: "ai-policy"
    url: "${origin}/ai-policy"
  - name: "llms"
    url: "${origin}/llms.txt"
    permissions:
      read: true
      cite: true
      summarize: true
      train: false
      cache: true

trust:
  allowed_origins:
    - "${origin}"

capabilities:
  - kind: mcp
    id: catalog-search
    description: "Product search, filtering, and skincare catalog retrieval via HTTP JSON-RPC MCP."
    url: "${origin}/api/mcp"
    transport: "http"
    status: "active"
    pricing_model: "free"
    auth_required: false

  - kind: api
    id: catalog-api
    description: "Public skincare catalog, categories, and inventory REST API."
    url: "${origin}/api/products"
    schema: "${origin}/api/openapi.json"
    status: "active"
    pricing_model: "free"
    auth_required: false

  - kind: api
    id: orders-api
    description: "Authenticated customer orders history API."
    url: "${origin}/api/orders"
    schema: "${origin}/api/openapi.json"
    status: "active"
    pricing_model: "free"
    auth_required: true

  - kind: commerce
    id: checkout
    description: "Simulated checkout flow requiring explicit user confirmation before payment."
    url: "${origin}/checkout"
    currencies: ["USD"]
    regions: ["US"]
    requires_user_confirmation: true
    status: "active"
    pricing_model: "free"
    auth_required: true

  - kind: docs
    id: developer-docs
    description: "Machine-readable documentation and live product index."
    url: "${origin}/llms.txt"
    format: "llms.txt"
---

# Glowmarket

Botanical skincare catalog, AI assistant, MCP search endpoint, and user-confirmed checkout.

- Storefront: ${origin}
- OpenAPI 3.1 Spec: ${origin}/api/openapi.json
- MCP Endpoint: ${origin}/api/mcp
- LLMs Index: ${origin}/llms.txt
`;

  return new NextResponse(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
