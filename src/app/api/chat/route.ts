import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getProducts, getCategories } from "@/lib/catalog";
import { formatPrice, getSiteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(2000),
});

const chatRequestSchema = z.object({
  messages: z.array(messageSchema).min(1).max(20),
});

async function callOpenRouter(
  apiKey: string,
  siteUrl: string,
  messages: { role: string; content: string }[],
  model: string
) {
  return fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": siteUrl,
      "X-Title": "Glowmarket Skincare Assistant",
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.45,
      max_tokens: 550,
    }),
  });
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey || apiKey.includes("your_openrouter")) {
    return NextResponse.json(
      {
        error:
          "The AI assistant is not configured yet. Please add OPENROUTER_API_KEY to your environment variables.",
      },
      { status: 503 }
    );
  }

  const parsed = chatRequestSchema.safeParse(
    await request.json().catch(() => ({}))
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid message." },
      { status: 400 }
    );
  }

  const siteUrl = getSiteUrl(request.nextUrl.origin);
  const [products, categories] = await Promise.all([
    getProducts({ limit: 40 }),
    getCategories(),
  ]);

  const catalogLines = products.map((p) => {
    const stockStatus =
      p.stock === 0
        ? "Out of stock"
        : p.stock <= 5
        ? `Low stock (${p.stock} left)`
        : `In stock (${p.stock} left)`;
    return `- **${p.name}** (${p.category?.name ?? "Skincare"}) — ${formatPrice(
      p.price_cents
    )} | ${stockStatus} | Skin type: ${p.skin_type} | Size: ${
      p.volume_ml ?? "Standard"
    } | Key ingredients: ${(p.key_ingredients ?? []).join(", ")} | Link: /products/${
      p.slug
    } | Summary: ${p.subtitle ?? p.description.slice(0, 110)}`;
  });

  const systemPrompt = `You are **Lumi**, the warm, knowledgeable skincare concierge for **Glowmarket** (a clean botanical skincare e-commerce store).

Your goals:
1. Give concise, helpful, personalized skincare advice and routine suggestions grounded strictly in Glowmarket's LIVE catalog below.
2. Always mention exact product names, USD prices, and markdown links like [Lumina 15% Vitamin C Serum](/products/lumina-vitamin-c-serum) when recommending products.
3. Never invent products, prices, or discounts that are not in the catalog below.
4. Keep replies easy to scan (short paragraphs or 2–4 crisp bullets).
5. For medical skin conditions (severe acne, eczema, rashes, pregnancy concerns), warmly advise consulting a dermatologist.

Store facts:
- Brand: Glowmarket Commerce, Inc. (San Francisco, CA)
- Currency: USD only
- Shipping: Free standard shipping on orders $75+; otherwise $8 flat rate
- Checkout: Guests can browse and ask questions; signed-in shoppers complete a simulated review-and-confirm checkout (explicit user confirmation required before payment)
- Categories: ${categories.map((c) => c.name).join(", ") || "Cleansers, Serums, Moisturizers, SPF & Treatments"}
- Live API / Agentic endpoints: /agenticweb.md, /llms.txt, /api/openapi.json, /api/mcp

LIVE PRODUCT CATALOG (${products.length} products):
${
  catalogLines.length > 0
    ? catalogLines.join("\n")
    : "No products are loaded in the database yet. Let the customer know the store catalog is being seeded and offer general skincare guidance."
}`;

  const apiMessages = [
    { role: "system", content: systemPrompt },
    ...parsed.data.messages.map((m) => ({
      role: m.role,
      content: m.content,
    })),
  ];

  const primaryModel =
    process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini";
  const candidateModels = [
    primaryModel,
    "google/gemini-2.0-flash-001",
    "meta-llama/llama-3.1-8b-instruct:free",
    "openrouter/auto",
  ];

  let lastErrorText = "Unable to reach the AI assistant right now.";
  for (const model of candidateModels) {
    try {
      const response = await callOpenRouter(apiKey, siteUrl, apiMessages, model);
      if (response.ok) {
        const json = (await response.json()) as {
          choices?: { message?: { content?: string } }[];
          model?: string;
        };
        const reply = json.choices?.[0]?.message?.content?.trim();
        if (reply) {
          // Return matched product cards mentioned in the reply for rich UI
          const matchedProducts = products
            .filter(
              (p) =>
                reply.toLowerCase().includes(p.name.toLowerCase()) ||
                reply.includes(`/products/${p.slug}`)
            )
            .slice(0, 3)
            .map((p) => ({
              id: p.id,
              name: p.name,
              slug: p.slug,
              price_cents: p.price_cents,
              image_url: p.image_url,
              skin_type: p.skin_type,
              stock: p.stock,
            }));

          return NextResponse.json({
            reply,
            model: json.model ?? model,
            recommendedProducts: matchedProducts,
          });
        }
      } else {
        const errBody = await response.text().catch(() => "");
        if (response.status === 401) {
          return NextResponse.json(
            {
              error:
                "Your OPENROUTER_API_KEY was rejected (401). Please double-check the key in .env / Vercel.",
            },
            { status: 502 }
          );
        }
        lastErrorText = `OpenRouter error (${response.status}): ${errBody.slice(
          0,
          180
        )}`;
      }
    } catch (err) {
      lastErrorText =
        err instanceof Error ? err.message : "Network error calling OpenRouter";
    }
  }

  return NextResponse.json(
    {
      error:
        "I had trouble connecting to the AI model just now. Please try again in a moment.",
      details: lastErrorText,
    },
    { status: 502 }
  );
}
