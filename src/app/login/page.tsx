"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCart } from "@/components/CartContext";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";
  const resetSuccess = searchParams.get("reset") === "success";
  const { refreshCart } = useCart();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authErr) {
        setError(authErr.message);
        return;
      }

      await refreshCart();
      router.push(nextPath.startsWith("/") ? nextPath : "/");
      router.refresh();
    } catch {
      setError("Could not sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-3xl border border-hairline bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-sage">
          Welcome Back
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold text-ink">
          Sign In
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Access your saved bag, order history, and checkout.
        </p>

        {resetSuccess && (
          <div className="mt-5 rounded-xl border border-sage/30 bg-sage/10 px-4 py-2.5 text-xs font-medium text-sage-dark">
            Your password has been updated. Please sign in with your new
            password.
          </div>
        )}

        {error && (
          <div className="mt-5 rounded-xl border border-[#e3baba] bg-[#fff5f5] px-4 py-2.5 text-xs text-[#7f2d2d]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-xl border border-hairline bg-cream px-4 py-2.5 text-sm text-ink focus:border-sage focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-sage hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-xl border border-hairline bg-cream px-4 py-2.5 text-sm text-ink focus:border-sage focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-sage px-6 py-3 text-sm font-semibold text-white transition hover:bg-sage-dark disabled:opacity-60"
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <>
                Sign In
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-muted">
          New to Glowmarket?{" "}
          <Link
            href="/signup"
            className="font-semibold text-sage hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
