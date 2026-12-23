"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  X,
  Send,
  RotateCcw,
  ArrowUpRight,
  Loader2,
} from "lucide-react";
import { formatPrice } from "@/lib/format";

interface RecommendedProduct {
  id: string;
  name: string;
  slug: string;
  price_cents: number;
  image_url: string | null;
  skin_type: string;
  stock: number;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  recommendedProducts?: RecommendedProduct[];
}

const STARTER_PROMPTS = [
  "Build me a simple routine for oily skin",
  "Which products are best for dry, sensitive skin?",
  "What do you have under $50?",
  "Do you offer free shipping?",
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
  role: "assistant",
  content:
    "Hi! I’m **Lumi**, your Glowmarket skincare concierge. Tell me your skin type, goals, or budget and I’ll recommend products directly from our live catalog.",
};

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending, open]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: text },
    ];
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
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.reply,
            recommendedProducts: data.recommendedProducts ?? [],
          },
        ]);
      }
    } catch {
      setError("Network error while reaching the AI assistant.");
    } finally {
      setSending(false);
    }
  };

  const resetChat = () => {
    setMessages([INITIAL_MESSAGE]);
    setError(null);
    setInput("");
  };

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
          className="fixed bottom-5 right-5 z-50 flex h-[540px] max-h-[82vh] w-[calc(100vw-2.5rem)] max-w-[390px] flex-col overflow-hidden rounded-3xl border border-hairline bg-cream shadow-2xl shadow-ink/20 animate-fade-in-up"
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
                  Powered by OpenRouter · Live catalog context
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
            {messages.map((msg, idx) => (
              <div
                key={idx}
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
              <div className="flex items-center gap-2 rounded-2xl border border-hairline bg-white px-4 py-2.5 text-xs text-ink-muted w-fit">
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
                placeholder="Ask about routines, ingredients, prices…"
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
