import Link from "next/link";
import { redirect } from "next/navigation";
import { Package, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatPrice } from "@/lib/format";
import type { Order } from "@/types/database";

export const dynamic = "force-dynamic";

const STATUS_BADGES: Record<string, string> = {
  paid: "bg-sage-light text-sage",
  processing: "bg-[#f6eddc] text-[#7c5a18]",
  shipped: "bg-[#e3eef8] text-[#1f4d78]",
  delivered: "bg-sage text-white",
  cancelled: "bg-[#fbe9e9] text-[#7f2d2d]",
};

export default async function OrdersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/orders");
  }

  const { data } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const orders = (data ?? []) as Order[];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-sage">
          Account
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold text-ink sm:text-5xl">
          Your Orders
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Signed in as <span className="font-medium text-ink">{user.email}</span>
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-3xl border border-hairline bg-white px-6 py-20 text-center">
          <Package className="mx-auto text-sage" size={34} strokeWidth={1.5} />
          <h2 className="mt-4 font-serif text-2xl font-semibold text-ink">
            No orders yet
          </h2>
          <p className="mt-2 text-sm text-ink-muted">
            Once you complete your first Glowmarket order, it will appear here.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-sage px-7 py-3 text-sm font-semibold text-white hover:bg-sage-dark"
          >
            Start Shopping
            <ArrowRight size={15} />
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <div
              key={order.id}
              className="overflow-hidden rounded-2xl border border-hairline bg-white"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline bg-stone-soft/60 px-6 py-4 text-sm">
                <div className="flex flex-wrap items-center gap-6">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-ink-muted">
                      Order #
                    </p>
                    <p className="font-mono font-semibold text-ink">
                      {order.order_number}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-ink-muted">
                      Date
                    </p>
                    <p className="font-medium text-ink">
                      {formatDate(order.created_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-ink-muted">
                      Total
                    </p>
                    <p className="font-semibold text-ink">
                      {formatPrice(order.total_cents)}
                    </p>
                  </div>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    STATUS_BADGES[order.status] ?? "bg-stone-soft text-ink"
                  }`}
                >
                  {order.status}
                </span>
              </div>

              <div className="p-6">
                <ul className="divide-y divide-hairline">
                  {(order.order_items ?? []).map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            item.product_image ||
                            "/images/products/cleanser-gel.jpg"
                          }
                          alt={item.product_name}
                          className="h-12 w-12 rounded-lg border border-hairline object-cover"
                        />
                        <div>
                          {item.product_slug ? (
                            <Link
                              href={`/products/${item.product_slug}`}
                              className="text-sm font-semibold text-ink hover:text-sage"
                            >
                              {item.product_name}
                            </Link>
                          ) : (
                            <p className="text-sm font-semibold text-ink">
                              {item.product_name}
                            </p>
                          )}
                          <p className="text-xs text-ink-muted">
                            Qty {item.quantity} ×{" "}
                            {formatPrice(item.unit_price_cents)}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-ink">
                        {formatPrice(item.unit_price_cents * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <p className="mt-4 border-t border-hairline pt-3 text-xs text-ink-muted">
                  Shipping to: {order.customer_name}, {order.shipping_address},{" "}
                  {order.shipping_city} {order.shipping_postal_code},{" "}
                  {order.shipping_country} · {order.payment_method}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
