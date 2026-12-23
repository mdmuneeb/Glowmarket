"use client";

import React from "react";
import Link from "next/link";
import { Plus, Star } from "lucide-react";
import type { Product } from "@/types/database";
import { formatPrice } from "@/lib/format";
import { useCart } from "./CartContext";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, loading } = useCart();
  const outOfStock = product.stock <= 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-hairline bg-white transition-all duration-300 hover:-translate-y-0.5 hover:border-champagne/60 hover:shadow-lg hover:shadow-ink/5">
      <div className="relative aspect-square overflow-hidden bg-stone-soft">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={product.image_url || "/images/products/cleanser-gel.jpg"}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.category && (
            <span className="rounded-full bg-cream/90 px-2.5 py-1 text-[11px] font-medium text-ink backdrop-blur-sm">
              {product.category.name}
            </span>
          )}
          {outOfStock ? (
            <span className="rounded-full bg-[#7f2d2d] px-2.5 py-1 text-[11px] font-medium text-white">
              Sold Out
            </span>
          ) : product.stock <= 8 ? (
            <span className="rounded-full bg-champagne px-2.5 py-1 text-[11px] font-medium text-ink">
              Only {product.stock} left
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
          <span>{product.skin_type}</span>
          <span className="inline-flex items-center gap-1 font-medium text-ink">
            <Star size={12} className="fill-champagne text-champagne" />
            {Number(product.rating).toFixed(1)}
          </span>
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="mt-1.5 font-serif text-xl font-semibold leading-snug text-ink transition hover:text-sage"
        >
          {product.name}
        </Link>

        {product.subtitle && (
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted">
            {product.subtitle}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <div>
            <p className="text-base font-semibold text-ink">
              {formatPrice(product.price_cents)}
            </p>
            {product.volume_ml && (
              <p className="text-[11px] text-ink-muted">{product.volume_ml}</p>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock || loading}
            onClick={() => addToCart(product.id, 1)}
            className="inline-flex items-center gap-1.5 rounded-full bg-sage px-4 py-2 text-xs font-semibold text-white transition hover:bg-sage-dark disabled:cursor-not-allowed disabled:bg-hairline disabled:text-ink-muted"
          >
            <Plus size={14} />
            {outOfStock ? "Out of Stock" : "Add to Bag"}
          </button>
        </div>
      </div>
    </article>
  );
}
