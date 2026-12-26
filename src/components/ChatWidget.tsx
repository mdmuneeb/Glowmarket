"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sparkles,
  X,
  Send,
  RotateCcw,
  ArrowUpRight,
  Loader2,
  ShoppingBag,
  CheckCircle2,
  AlertCircle,
  Undo2,
  LogIn,
} from "lucide-react";
import { formatPrice } from "@/lib/format";
import { useCart } from "@/components/CartContext";

interface RecommendedProduct {
  id: string;
  name: string;
  slug: string;
  price_cents: number;
  image_url: string | null;
  skin_type: string;
  stock: number;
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

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendedProducts?: RecommendedProduct[];
  cartAction?: CartActionResult | null;
  requiresAuth?: boolean;
  undone?: boolean;
}

const STARTER_PROMPTS = [
  "Build me a simple routine for oily skin",
  "Which products are best for dry, sensitive skin?",
  "Add a gentle cleanser and moisturizer to my bag",
  "What do you have under $50?",
];

function renderFormattedText(text: string) {
  // Lightweight safe renderer for **bold** and [label](/path) links
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(\/[^)]+\))/g);
  return parts.map((part, idx) => {
    const boldMatch = part.match(/^\*\*([^*]+)\*\*$/);
    if (boldMatch) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {boldMatch[1]}
        </strong>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\((\/[^)]+)\)$/);
    if (linkMatch) {
      return (
        <Link
          key={idx}
          href={linkMatch[2]}
          className="font-medium text-sage underline underline-offset-2 hover:text-sage-dark"
        >
          {linkMatch[1]}
        </Link>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const INITIAL_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! I’m **Lumi**, your Glowmarket skincare concierge. Tell me your skin goals, ask for a routine, or ask me to **add products straight to your bag**.",
};

export function ChatWidget() {
  const pathname = usePathname();
  const { refreshCart, setDrawerOpen } = useCart();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [undoingId, setUndoingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sendingRef = useRef(false);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending, open]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sendingRef.current) return;

    sendingRef.current = true;
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
    };
    const nextMessages: ChatMessage[] = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setError(null);
    setSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to get a response right now.");
      } else {
        const cartAction: CartActionResult | null = data.cartAction ?? null;
        const assistantMsg: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: data.reply,
          recommendedProducts: data.recommendedProducts ?? [],
          cartAction,
          requiresAuth: Boolean(data.requiresAuth),
        };
        setMessages((prev) => [...prev, assistantMsg]);

        if (cartAction && cartAction.added.length > 0) {
          await refreshCart();
          setDrawerOpen(true);
        }
      }
    } catch {
      setError("Network error while reaching the AI assistant.");
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const handleUndo = async (messageId: string, items: AddedCartActionItem[]) => {
    if (undoingId) return;
    setUndoingId(messageId);
    setError(null);

    try {
      for (const item of items) {
        if (item.previousQuantity <= 0) {
          await fetch(`/api/cart?productId=${encodeURIComponent(item.productId)}`, {
            method: "DELETE",
          });
        } else {
          await fetch("/api/cart", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              productId: item.productId,
              quantity: item.previousQuantity,
            }),
          });
        }
      }

      await refreshCart();
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, undone: true } : m))
      );
    } catch {
      setError("Could not undo the cart update. Please adjust it in your bag.");
    } finally {
      setUndoingId(null);
    }
  };

  const resetChat = () => {
    setMessages([INITIAL_MESSAGE]);
    setError(null);
    setInput("");
  };

  const loginHref = `/login?next=${encodeURIComponent(pathname || "/shop")}`;

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-sage px-5 py-3.5 text-sm font-semibold text-white shadow-xl shadow-ink/20 transition hover:-translate-y-0.5 hover:bg-sage-dark"
          aria-label="Open Glowmarket AI Skincare Assistant"
        >
          <Sparkles size={18} className="text-champagne" />
          <span>Ask Lumi AI</span>
        </button>
      )}

      {open && (
        <section
          aria-label="Glowmarket AI Skincare Assistant"
          className="fixed bottom-5 right-5 z-40 flex h-[540px] max-h-[82vh] w-[calc(100vw-2.5rem)] max-w-[390px] flex-col overflow-hidden rounded-3xl border border-hairline bg-cream shadow-2xl shadow-ink/20 animate-fade-in-up"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-sage px-5 py-4 text-cream">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
                <Sparkles size={18} className="text-champagne" />
              </div>
              <div>
                <h2 className="font-serif text-lg font-semibold leading-tight">
                  Lumi Skincare AI
                </h2>
                <p className="text-[11px] text-cream/80">
                  Powered by OpenRouter · Can add items to bag
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={resetChat}
                className="rounded-full p-1.5 text-cream/80 transition hover:bg-white/15 hover:text-white"
                title="Reset conversation"
              >
                <RotateCcw size={16} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full p-1.5 text-cream/80 transition hover:bg-white/15 hover:text-white"
                aria-label="Close chat"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "rounded-br-sm bg-sage text-white"
                      : "rounded-bl-sm border border-hairline bg-white text-ink"
                  }`}
                >
                  {msg.role === "assistant"
                    ? renderFormattedText(msg.content)
                    : msg.content}
                </div>

                {/* Guest Sign-In Action Card */}
                {msg.requiresAuth && (
                  <div className="mt-2 w-full max-w-[92%] rounded-2xl border border-hairline bg-white p-3">
                    <p className="text-xs text-ink-muted">
                      Sign in to save items directly to your Glowmarket bag.
                    </p>
                    <Link
                      href={loginHref}
                      onClick={() => setOpen(false)}
                      className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-sage px-4 py-2 text-xs font-semibold text-white transition hover:bg-sage-dark"
                    >
                      <LogIn size={14} />
                      Sign in to add
                    </Link>
                  </div>
                )}

                {/* Cart Action Summary Card */}
                {msg.cartAction &&
                  (msg.cartAction.added.length > 0 ||
                    msg.cartAction.failed.length > 0) && (
                    <div className="mt-2 w-full max-w-[92%] rounded-2xl border border-sage/30 bg-white p-3 shadow-sm">
                      {msg.cartAction.added.length > 0 && (
                        <>
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-dark">
                              <CheckCircle2 size={14} className="text-sage" />
                              {msg.undone
                                ? "Action undone"
                                : `Added ${msg.cartAction.added.reduce(
                                    (s, a) => s + a.quantityAdded,
                                    0
                                  )} item${
                                    msg.cartAction.added.reduce(
                                      (s, a) => s + a.quantityAdded,
                                      0
                                    ) === 1
                                      ? ""
                                      : "s"
                                  } to bag`}
                            </span>
                            {typeof msg.cartAction.subtotalCents === "number" &&
                              !msg.undone && (
                                <span className="text-[11px] font-medium text-ink-muted">
                                  Bag: {formatPrice(msg.cartAction.subtotalCents)}
                                </span>
                              )}
                          </div>

                          <ul
                            className={`mt-2 space-y-1.5 ${
                              msg.undone ? "opacity-50 line-through" : ""
                            }`}
                          >
                            {msg.cartAction.added.map((item) => (
                              <li
                                key={item.productId}
                                className="flex items-center gap-2.5 rounded-xl bg-cream/60 p-1.5"
                              >
                                <img
                                  src={
                                    item.image_url ||
                                    "/images/products/cleanser-gel.jpg"
                                  }
                                  alt={item.name}
                                  className="h-9 w-9 rounded-lg object-cover"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-semibold text-ink">
                                    {item.name}
                                  </p>
                                  <p className="text-[11px] text-ink-muted">
                                    Qty +{item.quantityAdded} ·{" "}
                                    {formatPrice(item.price_cents)} each
                                  </p>
                                </div>
                              </li>
                            ))}
                          </ul>

                          <div className="mt-2.5 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setDrawerOpen(true)}
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-sage px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sage-dark"
                            >
                              <ShoppingBag size={13} />
                              View Bag
                            </button>
                            {!msg.undone && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUndo(msg.id, msg.cartAction!.added)
                                }
                                disabled={undoingId === msg.id}
                                className="inline-flex items-center justify-center gap-1 rounded-full border border-hairline bg-cream px-3 py-1.5 text-xs font-medium text-ink-muted transition hover:border-sage hover:text-ink disabled:opacity-50"
                              >
                                {undoingId === msg.id ? (
                                  <Loader2 size={12} className="animate-spin" />
                                ) : (
                                  <Undo2 size={12} />
                                )}
                                Undo
                              </button>
                            )}
                          </div>
                        </>
                      )}

                      {msg.cartAction.failed.length > 0 && (
                        <div
                          className={`${
                            msg.cartAction.added.length > 0
                              ? "mt-2.5 border-t border-hairline pt-2"
                              : ""
                          } space-y-1`}
                        >
                          {msg.cartAction.failed.map((fail, fIdx) => (
                            <p
                              key={`${fail.identifier}-${fIdx}`}
                              className="flex items-start gap-1.5 text-[11px] text-[#7f2d2d]"
                            >
                              <AlertCircle
                                size={13}
                                className="mt-0.5 shrink-0"
                              />
                              <span>
                                <strong>{fail.identifier}:</strong> {fail.reason}
                              </span>
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                {/* Recommended Product Cards */}
                {msg.recommendedProducts &&
                  msg.recommendedProducts.length > 0 && (
                    <div className="mt-2 flex w-full max-w-[92%] flex-col gap-2">
                      {msg.recommendedProducts.map((prod) => (
                        <Link
                          key={prod.id}
                          href={`/products/${prod.slug}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-3 rounded-xl border border-hairline bg-white p-2 transition hover:border-sage"
                        >
                          <img
                            src={
                              prod.image_url ||
                              "/images/products/cleanser-gel.jpg"
                            }
                            alt={prod.name}
                            className="h-12 w-12 rounded-lg object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-ink">
                              {prod.name}
                            </p>
                            <p className="text-[11px] text-ink-muted">
                              {formatPrice(prod.price_cents)} · {prod.skin_type}
                            </p>
                          </div>
                          <ArrowUpRight
                            size={15}
                            className="shrink-0 text-sage"
                          />
                        </Link>
                      ))}
                    </div>
                  )}
              </div>
            ))}

            {messages.length === 1 && !sending && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="rounded-full border border-hairline bg-white px-3 py-1.5 text-left text-xs font-medium text-ink-muted transition hover:border-sage hover:text-sage"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {sending && (
              <div className="flex w-fit items-center gap-2 rounded-2xl border border-hairline bg-white px-4 py-2.5 text-xs text-ink-muted">
                <Loader2 size={14} className="animate-spin text-sage" />
                Lumi is checking the catalog…
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-[#e3baba] bg-[#fff5f5] px-3.5 py-2.5 text-xs text-[#7f2d2d]">
                {error}
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="border-t border-hairline bg-white p-3"
          >
            <div className="flex items-center gap-2 rounded-full border border-hairline bg-cream px-4 py-2 focus-within:border-sage">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask or say “add these to my bag”…"
                className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none"
                disabled={sending}
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-sage text-white transition hover:bg-sage-dark disabled:opacity-40"
                aria-label="Send message"
              >
                <Send size={14} />
              </button>
            </div>
          </form>
        </section>
      )}
    </>
  );
}
