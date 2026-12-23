"use client";

import React, { useState } from "react";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart } from "./CartContext";

interface AddToCartButtonProps {
  productId: string;
  stock: number;
}

export function AddToCartButton({ productId, stock }: AddToCartButtonProps) {
  const { addToCart, loading } = useCart();
  const [quantity, setQuantity] = useState(1);

  const outOfStock = stock <= 0;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="inline-flex w-fit items-center rounded-full border border-hairline bg-white px-1 py-1">
        <button
          type="button"
          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          disabled={quantity <= 1 || outOfStock}
          className="rounded-full p-2.5 text-ink-muted hover:bg-stone-soft hover:text-ink disabled:opacity-40"
          aria-label="Decrease quantity"
        >
          <Minus size={15} />
        </button>
        <span className="min-w-10 text-center text-sm font-semibold text-ink">
          {quantity}
        </span>
        <button
          type="button"
          onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
          disabled={quantity >= stock || outOfStock}
          className="rounded-full p-2.5 text-ink-muted hover:bg-stone-soft hover:text-ink disabled:opacity-40"
          aria-label="Increase quantity"
        >
          <Plus size={15} />
        </button>
      </div>

      <button
        type="button"
        disabled={outOfStock || loading}
        onClick={() => addToCart(productId, quantity)}
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-sage px-8 py-3.5 text-sm font-semibold text-white transition hover:bg-sage-dark disabled:cursor-not-allowed disabled:bg-hairline disabled:text-ink-muted"
      >
        <ShoppingBag size={17} />
        {outOfStock ? "Out of Stock" : "Add to Bag"}
      </button>
    </div>
  );
}
