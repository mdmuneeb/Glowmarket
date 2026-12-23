import { NextRequest, NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const origin = getSiteUrl(request.nextUrl.origin);

  const spec = {
    openapi: "3.1.0",
    info: {
      title: "Glowmarket Skincare Commerce API",
      version: "1.0.0",
      description:
        "REST API for Glowmarket botanical skincare catalog discovery, cart management, user-confirmed checkout, orders, admin management, and OpenRouter AI skincare assistant.",
      contact: {
        name: "Glowmarket Support",
        url: `${origin}/contact`,
      },
    },
    servers: [{ url: origin, description: "Live Glowmarket deployment" }],
    paths: {
      "/api/products": {
        get: {
          summary: "Search and filter active skincare products",
          parameters: [
            { name: "q", in: "query", schema: { type: "string" }, description: "Keyword search across name, description, and ingredients" },
            { name: "category", in: "query", schema: { type: "string" }, description: "Category slug" },
            { name: "skinType", in: "query", schema: { type: "string" }, description: "Skin type filter (Dry, Oily, Sensitive, Combination, All Skin Types)" },
            { name: "inStock", in: "query", schema: { type: "boolean" } },
            { name: "minPrice", in: "query", schema: { type: "number" } },
            { name: "maxPrice", in: "query", schema: { type: "number" } },
            { name: "sort", in: "query", schema: { type: "string", enum: ["featured", "price-asc", "price-desc", "rating", "newest"] } },
            { name: "limit", in: "query", schema: { type: "integer" } },
          ],
          responses: {
            "200": { description: "List of matching products and categories" },
          },
        },
      },
      "/api/products/{slug}": {
        get: {
          summary: "Retrieve a single product by slug",
          parameters: [
            { name: "slug", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": { description: "Product details" },
            "404": { description: "Product not found" },
          },
        },
      },
      "/api/cart": {
        get: { summary: "Get the authenticated user's cart summary", responses: { "200": { description: "Cart items and USD totals" } } },
        post: { summary: "Add an item to the authenticated user's cart", responses: { "200": { description: "Updated cart" }, "401": { description: "Authentication required" } } },
        patch: { summary: "Update item quantity (0 removes item)", responses: { "200": { description: "Updated cart" } } },
        delete: { summary: "Remove item or clear cart", responses: { "200": { description: "Updated cart" } } },
      },
      "/api/checkout": {
        post: {
          summary: "Complete a user-confirmed simulated order from the active cart",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: [
                    "customerName",
                    "customerEmail",
                    "shippingAddress",
                    "shippingCity",
                    "shippingPostalCode",
                    "userConfirmed",
                  ],
                  properties: {
                    customerName: { type: "string" },
                    customerEmail: { type: "string", format: "email" },
                    shippingAddress: { type: "string" },
                    shippingCity: { type: "string" },
                    shippingPostalCode: { type: "string" },
                    shippingCountry: { type: "string", default: "United States" },
                    paymentMethod: { type: "string", default: "Simulated Card" },
                    userConfirmed: { type: "boolean", const: true },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Order created and stock decremented atomically" },
            "400": { description: "Validation or stock error" },
            "401": { description: "Authentication required" },
          },
        },
      },
      "/api/orders": {
        get: {
          summary: "List the authenticated user's orders",
          responses: {
            "200": { description: "Orders with line items" },
            "401": { description: "Authentication required" },
          },
        },
      },
      "/api/chat": {
        post: {
          summary: "Send conversation history to Glowmarket's OpenRouter AI skincare assistant",
          responses: {
            "200": { description: "Context-aware assistant reply and matched products" },
          },
        },
      },
      "/api/mcp": {
        get: { summary: "Inspect MCP server metadata and available tools", responses: { "200": { description: "MCP tool manifest" } } },
        post: { summary: "HTTP JSON-RPC 2.0 MCP endpoint (initialize, tools/list, tools/call)", responses: { "200": { description: "JSON-RPC response" } } },
      },
    },
  };

  return NextResponse.json(spec, {
    headers: { "Cache-Control": "no-store" },
  });
}
