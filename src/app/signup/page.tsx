"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCart } from "@/components/CartContext";

export default function SignupPage() {
  const router = useRouter();
  const { refreshCart } = useCart();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { data, error: authErr } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
        },
      });

      if (authErr) {
        setError(authErr.message);
        return;
      }

      if (data.session) {
        await refreshCart();
        router.push("/");
        router.refresh();
      } else {
        setNeedsConfirmation(true);
      }
    } catch {
      setError("Could not create account. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (needsConfirmation) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-3xl border border-hairline bg-white p-8 text-center">
          <CheckCircle2 className="mx-auto text-sage" size={38} />
          <h1 className="mt-4 font-serif text-3xl font-semibold text-ink">
            Check your inbox
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            We sent a confirmation link to <strong>{email}</strong>. Click it to
            activate your Glowmarket account, then sign in.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-sage px-6 py-2.5 text-sm font-semibold text-white hover:bg-sage-dark"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-3xl border border-hairline bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-sage">
          Join Glowmarket
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold text-ink">
          Create Account
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Save your skincare bag and track every order seamlessly.
        </p>

        {error && (
          <div className="mt-5 rounded-xl border border-[#e3baba] bg-[#fff5f5] px-4 py-2.5 text-xs text-[#7f2d2d]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Full Name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Maya Lin"
              className="mt-1.5 w-full rounded-xl border border-hairline bg-cream px-4 py-2.5 text-sm text-ink focus:border-sage focus:outline-none"
            />
          </div>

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
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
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
                Create Account
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-muted">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-sage hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
