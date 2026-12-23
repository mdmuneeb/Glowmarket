"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingBag,
  Menu,
  X,
  User,
  LogOut,
  ShieldCheck,
  Search,
  Package,
} from "lucide-react";
import { useCart } from "./CartContext";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/types/database";

interface HeaderProps {
  userEmail: string | null;
  profile: Profile | null;
}

export function Header({ userEmail, profile }: HeaderProps) {
  const { itemCount, setDrawerOpen, refreshCart } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    await refreshCart();
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-cream/90 backdrop-blur-md">
      <div className="bg-sage py-1.5 text-center text-xs tracking-wide text-cream">
        Complimentary US shipping on orders $75+ · Botanically formulated in San
        Francisco
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg p-2 text-ink hover:bg-stone-soft lg:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <Link
            href="/"
            className="font-serif text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
          >
            Glowmarket<span className="text-champagne">.</span>
          </Link>
        </div>

        <nav className="hidden items-center gap-7 text-sm font-medium text-ink-muted lg:flex">
          <Link href="/shop" className="transition hover:text-ink">
            Shop All
          </Link>
          <Link
            href="/shop?category=cleansers"
            className="transition hover:text-ink"
          >
            Cleansers
          </Link>
          <Link
            href="/shop?category=serums"
            className="transition hover:text-ink"
          >
            Serums
          </Link>
          <Link
            href="/shop?category=moisturizers"
            className="transition hover:text-ink"
          >
            Moisturizers
          </Link>
          <Link
            href="/shop?category=spf-treatments"
            className="transition hover:text-ink"
          >
            SPF & Treatments
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/shop"
            className="hidden rounded-full p-2 text-ink-muted transition hover:bg-stone-soft hover:text-ink sm:inline-flex"
            aria-label="Search products"
          >
            <Search size={19} />
          </Link>

          {userEmail ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/orders"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-ink-muted transition hover:bg-stone-soft hover:text-ink"
              >
                <Package size={16} />
                Orders
              </Link>
              {profile?.role === "admin" && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full bg-sage-light px-3 py-1.5 text-sm font-medium text-sage transition hover:bg-sage hover:text-white"
                >
                  <ShieldCheck size={16} />
                  Admin
                </Link>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm text-ink-muted transition hover:bg-stone-soft hover:text-ink"
                title={`Sign out (${userEmail})`}
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden items-center gap-1.5 rounded-full border border-hairline px-3.5 py-1.5 text-sm font-medium text-ink transition hover:border-sage hover:bg-stone-soft sm:inline-flex"
            >
              <User size={15} />
              Sign In
            </Link>
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="relative inline-flex items-center gap-2 rounded-full bg-ink px-3.5 py-2 text-sm font-medium text-cream transition hover:bg-sage"
            aria-label="Open shopping bag"
          >
            <ShoppingBag size={17} />
            <span className="hidden sm:inline">Bag</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-champagne px-1 text-xs font-semibold text-ink">
              {itemCount}
            </span>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-hairline bg-cream px-4 py-4 lg:hidden">
          <div className="flex flex-col space-y-2.5 text-sm font-medium">
            <Link
              href="/shop"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-ink"
            >
              Shop All
            </Link>
            <Link
              href="/shop?category=cleansers"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-ink-muted"
            >
              Cleansers
            </Link>
            <Link
              href="/shop?category=serums"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-ink-muted"
            >
              Serums
            </Link>
            <Link
              href="/shop?category=moisturizers"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-ink-muted"
            >
              Moisturizers
            </Link>
            <Link
              href="/shop?category=spf-treatments"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-ink-muted"
            >
              SPF & Treatments
            </Link>
            <div className="my-2 border-t border-hairline pt-2">
              {userEmail ? (
                <>
                  <Link
                    href="/orders"
                    onClick={() => setMobileOpen(false)}
                    className="block py-1.5 text-ink"
                  >
                    My Orders
                  </Link>
                  {profile?.role === "admin" && (
                    <Link
                      href="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="block py-1.5 text-sage"
                    >
                      Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="mt-1 py-1.5 text-left text-ink-muted"
                  >
                    Sign Out ({userEmail})
                  </button>
                </>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="block py-1.5 text-sage"
                >
                  Sign In / Create Account
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
