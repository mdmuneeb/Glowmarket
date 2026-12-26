import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getProducts, getCategories } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";
import {
  calculateShippingCents,
  formatPrice,
  getSiteUrl,
} from "@/lib/format";
import type { Product } from "@/types/database";

export const dynamic = "force-dynamic";

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(2000),
});

const chatRequestSchema = z.object({
  messages: z.array(messageSchema).min(1).max(20),
});

interface ToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
}

interface OpenRouterMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
}

interface AddedCartActionItem {
  productId: string;
  name: string;
  slug: string;
  quantityAdded: number;
  previousQuantity: number;
  newQuantity: number;
  price_cents: number;
  image_url: string | null;
}

interface FailedCartActionItem {
  identifier: string;
  reason: string;
}

interface CartActionResult {
  added: AddedCartActionItem[];
  failed: FailedCartActionItem[];
  itemCount?: number;
  subtotalCents?: number;
}

const ADD_TO_CART_TOOL = {
  type: "function",
  function: {
    name: "add_to_cart",
    description:
      "Add one or more products from the live Glowmarket catalog to the signed-in user's shopping cart. Call this whenever the user clearly asks to add products, a list of products, or a recommended routine to their cart/bag. Use exact product slugs from the live catalog.",
    parameters: {
      type: "object",
      properties: {
        items: {
          type: "array",
          description: "List of products and quantities to add to the cart.",
          items: {
            type: "object",
            properties: {
              slug: {
                type: "string",
                description: "Exact product slug from the live catalog.",
              },
              quantity: {
                type: "integer",
                description: "Quantity to add (default 1, min 1, max 20).",
                minimum: 1,
                maximum: 20,
              },
            },
            required: ["slug"],
          },
          minItems: 1,
        },
      },
      required: ["items"],
    },
  },
};

const addToCartArgsSchema = z.object({
  items: z
    .array(
      z.object({
        slug: z.string().trim().min(1),
        quantity: z.coerce.number().int().min(1).max(20).default(1),
      })
    )
    .min(1)
    .max(20),
});

async function callOpenRouter(
  apiKey: string,
  siteUrl: string,
  messages: OpenRouterMessage[],
  model: string,
  includeTools: boolean
) {
  const payload: Record<string, unknown> = {
    model,
    messages,
    temperature: 0.35,
    max_tokens: 650,
  };

  if (includeTools) {
    payload.tools = [ADD_TO_CART_TOOL];
    payload.tool_choice = "auto";
  }

  return fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": siteUrl,
      "X-Title": "Glowmarket Skincare Assistant",
    },
    body: JSON.stringify(payload),
  });
}

function findProductByIdentifier(
  products: Product[],
  raw: string
): Product | undefined {
  const normalized = raw.trim().toLowerCase().replace(/^\/products\//, "");
  return (
    products.find((p) => p.slug.toLowerCase() === normalized) ||
    products.find((p) => p.id.toLowerCase() === normalized) ||
    products.find((p) => p.name.toLowerCase() === normalized)
  );
}

async function executeMergedAddToCart(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string | null,
  itemsToAdd: { slug: string; quantity: number }[],
  products: Product[]
): Promise<{
  requiresAuth: boolean;
  cartAction: CartActionResult | null;
  toolOutput: Record<string, unknown>;
}> {
  if (!userId) {
    const matched = itemsToAdd
      .map((item) => findProductByIdentifier(products, item.slug)?.name ?? item.slug)
      .filter(Boolean);
    return {
      requiresAuth: true,
      cartAction: null,
      toolOutput: {
        ok: false,
        requiresAuth: true,
        requestedItems: matched,
        message:
          "The user is not signed in. Kindly tell them they need to sign in to add items to their Glowmarket bag, and let them know there is a Sign in button below.",
      },
    };
  }

  // Deduplicate by normalized product slug/id so duplicate parallel tool calls
  // from the model can never double-add the same item in a single turn.
  const merged = new Map<string, { product?: Product; identifier: string; quantity: number }>();
  for (const item of itemsToAdd) {
    const product = findProductByIdentifier(products, item.slug);
    const key = product ? product.id : item.slug.trim().toLowerCase();
    const existingEntry = merged.get(key);
    if (existingEntry) {
      existingEntry.quantity = Math.max(existingEntry.quantity, item.quantity);
    } else {
      merged.set(key, {
        product,
        identifier: item.slug.trim().toLowerCase(),
        quantity: Math.min(20, Math.max(1, item.quantity)),
      });
    }
  }

  const added: AddedCartActionItem[] = [];
  const failed: FailedCartActionItem[] = [];

  for (const entry of merged.values()) {
    const product = entry.product;
    const quantityToAdd = entry.quantity;

    if (!product || !product.is_active) {
      failed.push({
        identifier: entry.identifier,
        reason: "Product not found in our catalog.",
      });
      continue;
    }

    if (product.stock <= 0) {
      failed.push({
        identifier: product.name,
        reason: "Currently out of stock.",
      });
      continue;
    }

    const { data: existing } = await supabase
      .from("cart_items")
      .select("id, quantity")
      .eq("user_id", userId)
      .eq("product_id", product.id)
      .maybeSingle();

    const previousQuantity = existing?.quantity ?? 0;
    const nextQuantity = previousQuantity + quantityToAdd;

    if (nextQuantity > product.stock) {
      failed.push({
        identifier: product.name,
        reason: `Only ${product.stock} left in stock (you already have ${previousQuantity} in your bag).`,
      });
      continue;
    }

    if (existing) {
      const { error } = await supabase
        .from("cart_items")
        .update({ quantity: nextQuantity })
        .eq("id", existing.id);
      if (error) {
        failed.push({
          identifier: product.name,
          reason: "Could not update cart item.",
        });
        continue;
      }
    } else {
      const { error } = await supabase.from("cart_items").insert({
        user_id: userId,
        product_id: product.id,
        quantity: nextQuantity,
      });
      if (error) {
        failed.push({
          identifier: product.name,
          reason: "Could not add item to cart.",
        });
        continue;
      }
    }

    added.push({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      quantityAdded: quantityToAdd,
      previousQuantity,
      newQuantity: nextQuantity,
      price_cents: product.price_cents,
      image_url: product.image_url,
    });
  }

  // Load updated cart totals for an accurate reply
  const { data: cartRows } = await supabase
    .from("cart_items")
    .select("quantity, product:products(price_cents)")
    .eq("user_id", userId);

  let itemCount = 0;
  let subtotalCents = 0;
  for (const row of cartRows ?? []) {
    const prod = row.product as unknown as { price_cents: number } | null;
    if (!prod) continue;
    itemCount += row.quantity;
    subtotalCents += prod.price_cents * row.quantity;
  }
  const shippingCents = calculateShippingCents(subtotalCents);

  const cartAction: CartActionResult = {
    added,
    failed,
    itemCount,
    subtotalCents,
  };

  return {
    requiresAuth: false,
    cartAction,
    toolOutput: {
      ok: added.length > 0,
      added: added.map((a) => ({
        name: a.name,
        quantityAdded: a.quantityAdded,
        newQuantityInBag: a.newQuantity,
        unitPrice: formatPrice(a.price_cents),
      })),
      failed,
      cartSummary: {
        itemCount,
        subtotal: formatPrice(subtotalCents),
        shipping: shippingCents === 0 ? "Free" : formatPrice(shippingCents),
      },
    },
  };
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
  const supabase = await createClient();
  const [products, categories, authResult] = await Promise.all([
    getProducts({ limit: 40 }),
    getCategories(),
    supabase.auth.getUser(),
  ]);
  const currentUser = authResult.data.user;
  const authStatusLine = currentUser
    ? `SIGNED IN (${currentUser.email ?? "authenticated shopper"}). You MUST NOT ask them to sign in — call \`add_to_cart\` directly whenever they ask to add items.`
    : `GUEST (not signed in). If they ask to add items to their bag, call \`add_to_cart\` anyway so the app shows them the Sign in button.`;

  const catalogLines = products.map((p) => {
    const stockStatus =
      p.stock === 0
        ? "Out of stock"
        : p.stock <= 5
        ? `Low stock (${p.stock} left)`
        : `In stock (${p.stock} left)`;
    return `- **${p.name}** | slug: \`${p.slug}\` | (${
      p.category?.name ?? "Skincare"
    }) — ${formatPrice(p.price_cents)} | ${stockStatus} | Skin type: ${
      p.skin_type
    } | Size: ${p.volume_ml ?? "Standard"} | Key ingredients: ${(
      p.key_ingredients ?? []
    ).join(", ")} | Link: /products/${p.slug} | Summary: ${
      p.subtitle ?? p.description.slice(0, 110)
    }`;
  });

  const systemPrompt = `You are **Lumi**, the warm, knowledgeable skincare concierge for **Glowmarket** (a clean botanical skincare e-commerce store).

Your capabilities & goals:
- Current user auth status: ${authStatusLine}
1. Give concise, helpful, personalized skincare advice and routine suggestions grounded strictly in Glowmarket's LIVE catalog below.
2. You CAN add products directly to the user's Glowmarket shopping bag using the \`add_to_cart\` tool!
   - When the user clearly asks to add specific product(s), a pasted list, or items from a routine you just recommended to their cart/bag, **call \`add_to_cart\` ONCE** with ALL requested items bundled in the single \`items\` array using exact catalog \`slug\` and requested \`quantity\` (default 1). Never emit duplicate \`add_to_cart\` calls for the same items.
   - After the tool runs, confirm concisely what was added, the updated bag count/subtotal, and clearly mention any items that could not be added (e.g., out of stock or not found).
   - If the tool reports \`requiresAuth: true\`, politely let the user know they need to sign in to save items to their bag (a Sign in button will appear below your reply).
   - Do NOT call \`add_to_cart\` if the user is only asking for recommendations or browsing.
3. Always mention exact product names, USD prices, and markdown links like [Lumina 15% Vitamin C Serum](/products/lumina-vitamin-c-serum) when recommending products.
4. Never invent products, prices, or discounts that are not in the catalog below.
5. Keep replies easy to scan (short paragraphs or 2–4 crisp bullets).
6. For medical skin conditions (severe acne, eczema, rashes, pregnancy concerns), warmly advise consulting a dermatologist.

Store facts:
- Brand: Glowmarket Commerce, Inc. (San Francisco, CA)
- Currency: USD only
- Shipping: Free standard shipping on orders $75+; otherwise $8 flat rate
- Checkout: Guests can browse and ask questions; signed-in shoppers complete a simulated review-and-confirm checkout (explicit user confirmation required before payment)
- Categories: ${
    categories.map((c) => c.name).join(", ") ||
    "Cleansers, Serums, Moisturizers, SPF & Treatments"
  }
- Live API / Agentic endpoints: /agenticweb.md, /llms.txt, /api/openapi.json, /api/mcp

LIVE PRODUCT CATALOG (${products.length} products):
${
  catalogLines.length > 0
    ? catalogLines.join("\n")
    : "No products are loaded in the database yet. Let the customer know the store catalog is being seeded and offer general skincare guidance."
}`;

  const apiMessages: OpenRouterMessage[] = [
    { role: "system", content: systemPrompt },
    ...parsed.data.messages.map((m) => ({
      role: m.role,
      content: m.content,
    })),
  ];

  const primaryModel =
    process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini";
  const candidateModels = Array.from(
    new Set([
      primaryModel,
      "google/gemini-2.0-flash-001",
      "meta-llama/llama-3.1-8b-instruct:free",
      "openrouter/auto",
    ])
  );

  let lastErrorText = "Unable to reach the AI assistant right now.";
  for (const model of candidateModels) {
    try {
      const firstRes = await callOpenRouter(
        apiKey,
        siteUrl,
        apiMessages,
        model,
        true
      );

      if (!firstRes.ok) {
        const errBody = await firstRes.text().catch(() => "");
        if (firstRes.status === 401) {
          return NextResponse.json(
            {
              error:
                "Your OPENROUTER_API_KEY was rejected (401). Please double-check the key in .env / Vercel.",
            },
            { status: 502 }
          );
        }
        lastErrorText = `OpenRouter error (${firstRes.status}): ${errBody.slice(
          0,
          180
        )}`;
        continue;
      }

      const firstJson = (await firstRes.json()) as {
        choices?: { message?: OpenRouterMessage }[];
        model?: string;
      };
      const assistantMsg = firstJson.choices?.[0]?.message;
      if (!assistantMsg) continue;

      let finalReply = assistantMsg.content?.trim() ?? "";
      let cartAction: CartActionResult | null = null;
      let requiresAuth = false;

      if (assistantMsg.tool_calls && assistantMsg.tool_calls.length > 0) {
        const toolResultsMessages: OpenRouterMessage[] = [
          ...apiMessages,
          {
            role: "assistant",
            content: assistantMsg.content ?? null,
            tool_calls: assistantMsg.tool_calls,
          },
        ];

        // Gather all add_to_cart tool calls and execute ONCE with deduplicated items
        const addCalls = assistantMsg.tool_calls.filter(
          (call) => call.function.name === "add_to_cart"
        );
        const otherCalls = assistantMsg.tool_calls.filter(
          (call) => call.function.name !== "add_to_cart"
        );

        if (addCalls.length > 0) {
          const allRequestedItems: { slug: string; quantity: number }[] = [];
          const validCallIds: string[] = [];

          for (const call of addCalls) {
            try {
              const parsedJson = JSON.parse(call.function.arguments);
              const parsedArgs = addToCartArgsSchema.safeParse(parsedJson);
              if (parsedArgs.success) {
                allRequestedItems.push(...parsedArgs.data.items);
                validCallIds.push(call.id);
              } else {
                toolResultsMessages.push({
                  role: "tool",
                  tool_call_id: call.id,
                  content: JSON.stringify({
                    ok: false,
                    error: "Could not parse requested cart items.",
                  }),
                });
              }
            } catch {
              toolResultsMessages.push({
                role: "tool",
                tool_call_id: call.id,
                content: JSON.stringify({
                  ok: false,
                  error: "Invalid tool arguments.",
                }),
              });
            }
          }

          if (allRequestedItems.length > 0) {
            const result = await executeMergedAddToCart(
              supabase,
              currentUser?.id ?? null,
              allRequestedItems,
              products
            );
            requiresAuth = result.requiresAuth;
            cartAction = result.cartAction;

            for (const callId of validCallIds) {
              toolResultsMessages.push({
                role: "tool",
                tool_call_id: callId,
                content: JSON.stringify(result.toolOutput),
              });
            }
          }
        }

        for (const call of otherCalls) {
          toolResultsMessages.push({
            role: "tool",
            tool_call_id: call.id,
            content: JSON.stringify({
              ok: false,
              error: "Unsupported tool.",
            }),
          });
        }

        const followUpRes = await callOpenRouter(
          apiKey,
          siteUrl,
          toolResultsMessages,
          firstJson.model ?? model,
          false
        );

        if (followUpRes.ok) {
          const followUpJson = (await followUpRes.json()) as {
            choices?: { message?: { content?: string } }[];
          };
          finalReply =
            followUpJson.choices?.[0]?.message?.content?.trim() ?? finalReply;
        }

        // Sensible fallback message if follow-up call produced no text
        if (!finalReply) {
          if (requiresAuth) {
            finalReply =
              "Please sign in to your Glowmarket account so I can add those items to your bag.";
          } else if (cartAction && cartAction.added.length > 0) {
            finalReply = `Done! I added ${cartAction.added
              .map((a) => `${a.quantityAdded}× ${a.name}`)
              .join(", ")} to your bag.`;
          } else if (cartAction && cartAction.failed.length > 0) {
            finalReply =
              "I wasn't able to add those items to your bag. Please see the details below.";
          }
        }
      }

      if (finalReply) {
        // Avoid duplicating recommendation cards for items we already added in a cart action card
        const addedIds = new Set(
          (cartAction?.added ?? []).map((a) => a.productId)
        );
        const matchedProducts = products
          .filter(
            (p) =>
              !addedIds.has(p.id) &&
              (finalReply.toLowerCase().includes(p.name.toLowerCase()) ||
                finalReply.includes(`/products/${p.slug}`))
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
          reply: finalReply,
          model: firstJson.model ?? model,
          recommendedProducts: matchedProducts,
          cartAction,
          requiresAuth,
        });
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
