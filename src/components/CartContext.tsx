"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import type { CartItemWithProduct } from "@/types/database";

interface CartContextValue {
  items: CartItemWithProduct[];
  itemCount: number;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  loading: boolean;
  authenticated: boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  refreshCart: () => Promise<void>;
  addToCart: (productId: string, quantity?: number) => Promise<boolean>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  toast: { message: string; tone: "success" | "error" } | null;
  clearToast: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [items, setItems] = useState<CartItemWithProduct[]>([]);
  const [itemCount, setItemCount] = useState(0);
  const [subtotalCents, setSubtotalCents] = useState(0);
  const [shippingCents, setShippingCents] = useState(0);
  const [totalCents, setTotalCents] = useState(0);
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    tone: "success" | "error";
  } | null>(null);

  const showToast = useCallback(
    (message: string, tone: "success" | "error" = "success") => {
      setToast({ message, tone });
      setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 3200);
    },
    []
  );

  const clearToast = useCallback(() => setToast(null), []);

  const applySummary = useCallback(
    (data: {
      items?: CartItemWithProduct[];
      itemCount?: number;
      subtotalCents?: number;
      shippingCents?: number;
      totalCents?: number;
      authenticated?: boolean;
    }) => {
      setItems(data.items ?? []);
      setItemCount(data.itemCount ?? 0);
      setSubtotalCents(data.subtotalCents ?? 0);
      setShippingCents(data.shippingCents ?? 0);
      setTotalCents(data.totalCents ?? 0);
      setAuthenticated(Boolean(data.authenticated));
    },
    []
  );

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      applySummary(data);
    } catch {
      // ignore transient network errors
    }
  }, [applySummary]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = useCallback(
    async (productId: string, quantity = 1) => {
      setLoading(true);
      try {
        const res = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, quantity }),
        });

        if (res.status === 401) {
          showToast("Sign in to save items to your bag.", "error");
          const currentPath =
            typeof window !== "undefined" ? window.location.pathname : "/shop";
          router.push(`/login?next=${encodeURIComponent(currentPath)}`);
          return false;
        }

        const data = await res.json();
        if (!res.ok) {
          showToast(data.error ?? "Could not add item to bag.", "error");
          return false;
        }

        applySummary(data);
        setDrawerOpen(true);
        showToast("Added to your Glowmarket bag.", "success");
        return true;
      } catch {
        showToast("Network error — please try again.", "error");
        return false;
      } finally {
        setLoading(false);
      }
    },
    [applySummary, router, showToast]
  );

  const updateQuantity = useCallback(
    async (productId: string, quantity: number) => {
      setLoading(true);
      try {
        const res = await fetch("/api/cart", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, quantity }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error ?? "Unable to update quantity.", "error");
          return;
        }
        applySummary(data);
      } catch {
        showToast("Network error — please try again.", "error");
      } finally {
        setLoading(false);
      }
    },
    [applySummary, showToast]
  );

  const removeItem = useCallback(
    async (productId: string) => {
      setLoading(true);
      try {
        const res = await fetch(`/api/cart?productId=${productId}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (res.ok) {
          applySummary(data);
          showToast("Removed from bag.", "success");
        }
      } catch {
        showToast("Network error — please try again.", "error");
      } finally {
        setLoading(false);
      }
    },
    [applySummary, showToast]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotalCents,
        shippingCents,
        totalCents,
        loading,
        authenticated,
        drawerOpen,
        setDrawerOpen,
        refreshCart,
        addToCart,
        updateQuantity,
        removeItem,
        toast,
        clearToast,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          className={`fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-medium shadow-lg transition-all ${
            toast.tone === "error"
              ? "bg-[#7f2d2d] text-white"
              : "bg-sage text-white"
          }`}
        >
          {toast.message}
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
