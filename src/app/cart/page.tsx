"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/components/CartContext";
import { formatPrice, FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/format";

export default function CartPage() {
  const {
    items,
    itemCount,
    subtotalCents,
    shippingCents,
    totalCents,
    updateQuantity,
    removeItem,
    loading,
  } = useCart();

  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD_CENTS - subtotalCents);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-sage">
          Shopping Bag
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold text-ink sm:text-5xl">
          Your Glowmarket Bag ({itemCount})
        </h1>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-hairline bg-white px-6 py-20 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-stone-soft text-sage">
            <ShoppingBag size={28} strokeWidth={1.5} />
          </div>
          <h2 className="mt-4 font-serif text-2xl font-semibold text-ink">
            Your bag is empty
          </h2>
          <p className="mt-2 text-sm text-ink-muted">
            Add your favorite botanical essentials to get started.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-sage px-7 py-3 text-sm font-semibold text-white transition hover:bg-sage-dark"
          >
            Shop Skincare
            <ArrowRight size={15} />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="overflow-hidden rounded-2xl border border-hairline bg-white">
              <ul className="divide-y divide-hairline">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"
                  >
                    <Link
                      href={`/products/${item.product.slug}`}
                      className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-hairline bg-stone-soft"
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

                    <div className="flex-1">
                      <Link
                        href={`/products/${item.product.slug}`}
                        className="font-serif text-xl font-semibold text-ink hover:text-sage"
                      >
                        {item.product.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {item.product.skin_type}
                        {item.product.volume_ml
                          ? ` · ${item.product.volume_ml}`
                          : ""}
                      </p>
                      <p className="mt-1 text-sm font-medium text-ink">
                        {formatPrice(item.product.price_cents)} each
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <div className="inline-flex items-center rounded-full border border-hairline bg-cream">
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() =>
                            updateQuantity(item.product_id, item.quantity - 1)
                          }
                          className="p-2 text-ink-muted hover:text-ink"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="min-w-8 text-center text-sm font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={
                            loading || item.quantity >= item.product.stock
                          }
                          onClick={() =>
                            updateQuantity(item.product_id, item.quantity + 1)
                          }
                          className="p-2 text-ink-muted hover:text-ink disabled:opacity-40"
                          aria-label="Increase quantity"
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-base font-semibold text-ink">
                          {formatPrice(item.product.price_cents * item.quantity)}
                        </span>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => removeItem(item.product_id)}
                          className="text-ink-muted hover:text-[#8b2c2c]"
                          aria-label="Remove item"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-hairline bg-white p-6">
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Order Summary
              </h2>

              <p className="mt-2 rounded-xl bg-sage-light/70 px-3.5 py-2 text-xs font-medium text-sage">
                {remaining === 0
                  ? "Complimentary standard shipping unlocked!"
                  : `Add ${formatPrice(remaining)} more for free shipping.`}
              </p>

              <div className="mt-5 space-y-2.5 text-sm">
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
                <div className="flex justify-between border-t border-hairline pt-3 text-lg font-semibold text-ink">
                  <span>Total (USD)</span>
                  <span>{formatPrice(totalCents)}</span>
                </div>
              </div>

              <Link
                href="/checkout"
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-sage px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-sage-dark"
              >
                Proceed to Checkout
                <ArrowRight size={16} />
              </Link>
              <Link
                href="/shop"
                className="mt-2.5 inline-flex w-full items-center justify-center rounded-full border border-hairline px-6 py-2.5 text-sm font-medium text-ink transition hover:bg-stone-soft"
              >
                Continue Shopping
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
