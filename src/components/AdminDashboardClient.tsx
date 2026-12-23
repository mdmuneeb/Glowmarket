"use client";

import React, { useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Package,
  DollarSign,
  ShoppingBag,
  AlertTriangle,
  X,
  Loader2,
} from "lucide-react";
import type { Category, Order, OrderStatus, Product } from "@/types/database";
import { formatDate, formatPrice } from "@/lib/format";

interface AdminDashboardClientProps {
  initialProducts: Product[];
  initialOrders: Order[];
  categories: Category[];
}

const IMAGE_PRESETS = [
  { label: "Oat Gel Cleanser", value: "/images/products/cleanser-gel.jpg" },
  { label: "Niacinamide Serum", value: "/images/products/niacinamide-serum.jpg" },
  { label: "Peptide Essence", value: "/images/products/peptide-serum.jpg" },
  { label: "Ceramide Cream", value: "/images/products/ceramide-cream.jpg" },
  { label: "SPF 50 Fluid", value: "/images/products/spf-fluid.jpg" },
  { label: "Retinal Night Balm", value: "/images/products/night-balm.jpg" },
];

const EMPTY_FORM = {
  id: "",
  name: "",
  subtitle: "",
  description: "",
  category_id: "",
  price_usd: "42.00",
  stock: "25",
  volume_ml: "30 ml",
  skin_type: "All Skin Types",
  key_ingredients: "Niacinamide, Hyaluronic Acid",
  how_to_use: "Apply evenly onto clean skin morning and evening.",
  image_url: "/images/products/niacinamide-serum.jpg",
  is_featured: false,
  is_active: true,
};

const ORDER_STATUSES: OrderStatus[] = [
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

export function AdminDashboardClient({
  initialProducts,
  initialOrders,
  categories,
}: AdminDashboardClientProps) {
  const [tab, setTab] = useState<"products" | "orders">("products");
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [orders, setOrders] = useState<Order[]>(initialOrders);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "ok" | "err";
    text: string;
  } | null>(null);

  const totalRevenueCents = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.total_cents, 0);
  const lowStockCount = products.filter((p) => p.stock <= 10).length;

  const openCreate = () => {
    setForm({
      ...EMPTY_FORM,
      category_id: categories[0]?.id ?? "",
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setForm({
      id: p.id,
      name: p.name,
      subtitle: p.subtitle ?? "",
      description: p.description,
      category_id: p.category_id ?? categories[0]?.id ?? "",
      price_usd: (p.price_cents / 100).toFixed(2),
      stock: String(p.stock),
      volume_ml: p.volume_ml ?? "",
      skin_type: p.skin_type,
      key_ingredients: (p.key_ingredients ?? []).join(", "),
      how_to_use: p.how_to_use ?? "",
      image_url: p.image_url ?? "/images/products/niacinamide-serum.jpg",
      is_featured: p.is_featured,
      is_active: p.is_active,
    });
    setModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload = {
      name: form.name.trim(),
      subtitle: form.subtitle.trim() || null,
      description: form.description.trim(),
      category_id: form.category_id || null,
      price_cents: Math.round(Number(form.price_usd) * 100),
      stock: Math.max(0, Math.round(Number(form.stock))),
      volume_ml: form.volume_ml.trim() || null,
      skin_type: form.skin_type,
      key_ingredients: form.key_ingredients
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      how_to_use: form.how_to_use.trim() || null,
      image_url: form.image_url.trim() || "/images/products/niacinamide-serum.jpg",
      is_featured: form.is_featured,
      is_active: form.is_active,
    };

    try {
      const isEdit = Boolean(form.id);
      const res = await fetch(
        isEdit ? `/api/admin/products/${form.id}` : "/api/admin/products",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "err", text: data.error ?? "Save failed." });
        return;
      }

      if (isEdit) {
        setProducts((prev) =>
          prev.map((p) => (p.id === form.id ? data.product : p))
        );
        setFeedback({ tone: "ok", text: `Updated "${data.product.name}".` });
      } else {
        setProducts((prev) => [data.product, ...prev]);
        setFeedback({ tone: "ok", text: `Created "${data.product.name}".` });
      }
      setModalOpen(false);
    } catch {
      setFeedback({ tone: "err", text: "Network error while saving product." });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!confirm(`Delete "${product.name}" permanently?`)) return;
    setFeedback(null);
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      setFeedback({ tone: "ok", text: `Deleted "${product.name}".` });
    } else {
      const data = await res.json().catch(() => ({}));
      setFeedback({ tone: "err", text: data.error ?? "Delete failed." });
    }
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    setFeedback(null);
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status }),
    });
    const data = await res.json();
    if (res.ok) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? data.order : o))
      );
      setFeedback({
        tone: "ok",
        text: `Order ${data.order.order_number} marked as ${status}.`,
      });
    } else {
      setFeedback({ tone: "err", text: data.error ?? "Status update failed." });
    }
  };

  return (
    <div className="space-y-8">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-hairline bg-white p-5">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-medium uppercase tracking-wider">
              Revenue
            </span>
            <DollarSign size={16} className="text-sage" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold text-ink">
            {formatPrice(totalRevenueCents)}
          </p>
        </div>

        <div className="rounded-2xl border border-hairline bg-white p-5">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-medium uppercase tracking-wider">
              Orders
            </span>
            <ShoppingBag size={16} className="text-sage" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold text-ink">
            {orders.length}
          </p>
        </div>

        <div className="rounded-2xl border border-hairline bg-white p-5">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-medium uppercase tracking-wider">
              Products
            </span>
            <Package size={16} className="text-sage" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold text-ink">
            {products.length}
          </p>
        </div>

        <div className="rounded-2xl border border-hairline bg-white p-5">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="text-xs font-medium uppercase tracking-wider">
              Low Stock
            </span>
            <AlertTriangle size={16} className="text-champagne" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold text-ink">
            {lowStockCount}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-2xl px-4 py-3 text-sm font-medium ${
            feedback.tone === "ok"
              ? "border border-sage/30 bg-sage-light text-sage"
              : "border border-[#e3baba] bg-[#fff5f5] text-[#7f2d2d]"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("products")}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
              tab === "products"
                ? "bg-sage text-white"
                : "bg-stone-soft text-ink-muted hover:text-ink"
            }`}
          >
            Products ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("orders")}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
              tab === "orders"
                ? "bg-sage text-white"
                : "bg-stone-soft text-ink-muted hover:text-ink"
            }`}
          >
            Orders ({orders.length})
          </button>
        </div>

        {tab === "products" && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-cream transition hover:bg-sage"
          >
            <Plus size={16} />
            Add Product
          </button>
        )}
      </div>

      {/* Products Table */}
      {tab === "products" && (
        <div className="overflow-x-auto rounded-2xl border border-hairline bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-hairline bg-stone-soft/60 text-xs uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="px-5 py-3.5">Product</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Stock</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-cream/60">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.image_url || "/images/products/cleanser-gel.jpg"}
                        alt={p.name}
                        className="h-11 w-11 rounded-lg border border-hairline object-cover"
                      />
                      <div>
                        <p className="font-semibold text-ink">{p.name}</p>
                        <p className="text-xs text-ink-muted">
                          {p.skin_type}
                          {p.is_featured ? " · Featured" : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-ink-muted">
                    {p.category?.name ?? "—"}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-ink">
                    {formatPrice(p.price_cents)}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        p.stock === 0
                          ? "bg-[#fbe9e9] text-[#7f2d2d]"
                          : p.stock <= 10
                          ? "bg-blush text-[#7c4d2d]"
                          : "bg-sage-light text-sage"
                      }`}
                    >
                      {p.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-medium">
                    {p.is_active ? (
                      <span className="text-sage">Active</span>
                    ) : (
                      <span className="text-ink-muted">Hidden</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="rounded-lg p-2 text-ink-muted hover:bg-stone-soft hover:text-ink"
                        aria-label={`Edit ${p.name}`}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p)}
                        className="rounded-lg p-2 text-ink-muted hover:bg-[#fff0f0] hover:text-[#7f2d2d]"
                        aria-label={`Delete ${p.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Orders Table */}
      {tab === "orders" && (
        <div className="overflow-x-auto rounded-2xl border border-hairline bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-hairline bg-stone-soft/60 text-xs uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="px-5 py-3.5">Order #</th>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Items</th>
                <th className="px-4 py-3.5">Total</th>
                <th className="px-5 py-3.5">Fulfillment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {orders.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-ink-muted"
                  >
                    No customer orders placed yet.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id} className="hover:bg-cream/60">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-ink">
                      {order.order_number}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-ink">
                        {order.customer_name}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {order.customer_email}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-muted">
                      {formatDate(order.created_at)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-muted">
                      {(order.order_items ?? []).reduce(
                        (s, i) => s + i.quantity,
                        0
                      )}{" "}
                      items
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-ink">
                      {formatPrice(order.total_cents)}
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          handleOrderStatus(
                            order.id,
                            e.target.value as OrderStatus
                          )
                        }
                        className="rounded-full border border-hairline bg-cream px-3 py-1.5 text-xs font-semibold capitalize text-ink focus:border-sage focus:outline-none"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-hairline bg-cream p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-3xl font-semibold text-ink">
                {form.id ? "Edit Product" : "Add New Product"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-2 text-ink-muted hover:bg-stone-soft"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Product Name
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Category
                  </label>
                  <select
                    value={form.category_id}
                    onChange={(e) =>
                      setForm({ ...form, category_id: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Short Subtitle
                </label>
                <input
                  value={form.subtitle}
                  onChange={(e) =>
                    setForm({ ...form, subtitle: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Description
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Price (USD)
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="1"
                    value={form.price_usd}
                    onChange={(e) =>
                      setForm({ ...form, price_usd: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Stock
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) =>
                      setForm({ ...form, stock: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Size
                  </label>
                  <input
                    value={form.volume_ml}
                    onChange={(e) =>
                      setForm({ ...form, volume_ml: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Skin Type
                  </label>
                  <select
                    value={form.skin_type}
                    onChange={(e) =>
                      setForm({ ...form, skin_type: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm"
                  >
                    <option>All Skin Types</option>
                    <option>Sensitive</option>
                    <option>Dry</option>
                    <option>Oily</option>
                    <option>Combination</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Key Ingredients (comma-separated)
                </label>
                <input
                  value={form.key_ingredients}
                  onChange={(e) =>
                    setForm({ ...form, key_ingredients: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Image URL
                  </label>
                  <input
                    value={form.image_url}
                    onChange={(e) =>
                      setForm({ ...form, image_url: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Or Pick Studio Preset
                  </label>
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value)
                        setForm({ ...form, image_url: e.target.value });
                    }}
                    className="mt-1 w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm"
                  >
                    <option value="">Choose image…</option>
                    {IMAGE_PRESETS.map((img) => (
                      <option key={img.value} value={img.value}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-2 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) =>
                      setForm({ ...form, is_featured: e.target.checked })
                    }
                    className="accent-sage"
                  />
                  Featured on homepage
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) =>
                      setForm({ ...form, is_active: e.target.checked })
                    }
                    className="accent-sage"
                  />
                  Active (visible in shop)
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-hairline px-5 py-2.5 text-sm font-medium text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-full bg-sage px-7 py-2.5 text-sm font-semibold text-white hover:bg-sage-dark disabled:opacity-50"
                >
                  {saving && <Loader2 size={14} className="animate-spin" />}
                  {form.id ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
