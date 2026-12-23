"use client";

import React from "react";
import Link from "next/link";
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useCart } from "./CartContext";
import { formatPrice, FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/format";

export function CartDrawer() {
  const {
    items,
    itemCount,
    subtotalCents,
    shippingCents,
    totalCents,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeItem,
    loading,
  } = useCart();

  if (!drawerOpen) return null;

  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_CENTS - subtotalCents
  );
  const progressPct = Math.min(
    100,
    (subtotalCents / FREE_SHIPPING_THRESHOLD_CENTS) * 100
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-ink/35 backdrop-blur-[2px]"
        onClick={() => setDrawerOpen(false)}
      />

      <aside
        className="relative flex h-full w-full max-w-md flex-col bg-cream shadow-2xl"
        aria-label="Shopping bag"
      >
        <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag size={19} className="text-sage" />
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Your Bag ({itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="rounded-full p-2 text-ink-muted hover:bg-stone-soft hover:text-ink"
            aria-label="Close bag"
          >
            <X size={20} />
          </button>
        </div>

        {items.length > 0 && (
          <div className="border-b border-hairline bg-stone-soft/60 px-6 py-3">
            <p className="text-xs font-medium text-ink-muted">
              {remainingForFreeShipping === 0
                ? "You unlocked complimentary standard shipping!"
                : `Add ${formatPrice(remainingForFreeShipping)} more for free shipping`}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-hairline">
              <div
                className="h-full rounded-full bg-sage transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-stone-soft text-sage">
                <ShoppingBag size={28} strokeWidth={1.5} />
              </div>
              <p className="font-serif text-xl text-ink">Your bag is empty</p>
              <p className="mt-1 max-w-xs text-sm text-ink-muted">
                Explore gentle cleansers, luminous serums, and barrier creams
                crafted for daily glow.
              </p>
              <Link
                href="/shop"
                onClick={() => setDrawerOpen(false)}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-sage px-6 py-2.5 text-sm font-medium text-white transition hover:bg-sage-dark"
              >
                Explore Skincare
                <ArrowRight size={15} />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-hairline">
              {items.map((item) => (
                <li key={item.id} className="flex gap-4 py-4 first:pt-0">
                  <Link
                    href={`/products/${item.product.slug}`}
                    onClick={() => setDrawerOpen(false)}
                    className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-hairline bg-stone-soft"
                  >
                    <img
                      src={
                        item.product.image_url ||
                        "/images/products/cleanser-gel.jpg"
                      }
                      alt={item.product.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          href={`/products/${item.product.slug}`}
                          onClick={() => setDrawerOpen(false)}
                          className="text-sm font-semibold text-ink hover:text-sage"
                        >
                          {item.product.name}
                        </Link>
                        <p className="text-xs text-ink-muted">
                          {item.product.volume_ml || item.product.skin_type}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => removeItem(item.product_id)}
                        className="text-ink-muted transition hover:text-[#8b2c2c]"
                        aria-label={`Remove ${item.product.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-hairline bg-white">
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() =>
                            updateQuantity(item.product_id, item.quantity - 1)
                          }
                          className="px-2.5 py-1 text-ink-muted hover:text-ink"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={13} />
                        </button>
                        <span className="min-w-6 text-center text-xs font-semibold text-ink">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={loading || item.quantity >= item.product.stock}
                          onClick={() =>
                            updateQuantity(item.product_id, item.quantity + 1)
                          }
                          className="px-2.5 py-1 text-ink-muted hover:text-ink disabled:opacity-40"
                          aria-label="Increase quantity"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-ink">
                        {formatPrice(item.product.price_cents * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-hairline bg-white px-6 py-5">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-ink-muted">
                <span>Subtotal</span>
                <span>{formatPrice(subtotalCents)}</span>
              </div>
              <div className="flex justify-between text-ink-muted">
                <span>Shipping</span>
                <span>
                  {shippingCents === 0 ? "Free" : formatPrice(shippingCents)}
                </span>
              </div>
              <div className="flex justify-between border-t border-hairline pt-2 text-base font-semibold text-ink">
                <span>Total</span>
                <span>{formatPrice(totalCents)}</span>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <Link
                href="/checkout"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-sage px-6 py-3 text-sm font-semibold text-white transition hover:bg-sage-dark"
              >
                Proceed to Checkout
                <ArrowRight size={16} />
              </Link>
              <Link
                href="/cart"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex w-full items-center justify-center rounded-full border border-hairline px-6 py-2.5 text-sm font-medium text-ink transition hover:bg-stone-soft"
              >
                View Full Bag
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
