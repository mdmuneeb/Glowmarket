import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentUserAndProfile } from "@/lib/auth";
import { getCategories, getProducts } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import type { Order } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { user, profile } = await getCurrentUserAndProfile();

  if (!user) {
    redirect("/login?next=/admin");
  }

  if (profile?.role !== "admin") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="rounded-3xl border border-hairline bg-white p-10">
          <ShieldAlert className="mx-auto text-champagne" size={38} />
          <h1 className="mt-4 font-serif text-3xl font-semibold text-ink">
            Admin Access Required
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            You are signed in as <strong>{user.email}</strong> (role:{" "}
            <code>{profile?.role ?? "customer"}</code>).
          </p>
          <p className="mt-4 text-xs text-ink-muted">
            To promote your account to Admin for testing, run this in Supabase
            SQL Editor:
          </p>
          <pre className="mt-2 overflow-x-auto rounded-xl bg-stone-soft p-3 text-left text-xs text-ink">
            {`update public.profiles set role = 'admin' where email = '${user.email}';`}
          </pre>
          <Link
            href="/"
            className="mt-6 inline-flex rounded-full bg-sage px-6 py-2.5 text-sm font-semibold text-white hover:bg-sage-dark"
          >
            Back to Storefront
          </Link>
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  const [products, categories, ordersRes] = await Promise.all([
    getProducts({ includeInactive: true }),
    getCategories(),
    supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false }),
  ]);

  const orders = (ordersRes.data ?? []) as Order[];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-sage">
          Admin Console
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold text-ink sm:text-5xl">
          Inventory &amp; Order Management
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Manage live Glowmarket skincare SKUs, stock counts, and customer
          fulfillment statuses.
        </p>
      </div>

      <AdminDashboardClient
        initialProducts={products}
        initialOrders={orders}
        categories={categories}
      />
    </div>
  );
}
