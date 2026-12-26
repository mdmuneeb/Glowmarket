"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCart } from "@/components/CartContext";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { refreshCart } = useCart();

  const [checkingSession, setCheckingSession] = useState(true);
  const [hasSession, setHasSession] = useState(false);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      try {
        const supabase = createClient();

        // Fallback if Supabase redirects directly to /reset-password?code=...
        const url = new URL(window.location.href);
        const code = url.searchParams.get("code");
        if (code) {
          const { error: exchangeErr } =
            await supabase.auth.exchangeCodeForSession(code);
          url.searchParams.delete("code");
          window.history.replaceState({}, "", url.pathname + url.search);
          if (exchangeErr) {
            if (active) setHasSession(false);
            return;
          }
        }

        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (active) {
          setHasSession(Boolean(user));
        }
      } catch {
        if (active) {
          setHasSession(false);
        }
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    }

    verifySession();
    return () => {
      active = false;
    };
  }, []);

  const hasMinLength = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const isFormValid =
    hasMinLength && hasLetter && hasNumber && passwordsMatch;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!hasMinLength || !hasLetter || !hasNumber) {
      setError(
        "Password must be at least 8 characters and include both letters and numbers."
      );
      return;
    }

    if (!passwordsMatch) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateErr } = await supabase.auth.updateUser({
        password,
      });

      if (updateErr) {
        setError(updateErr.message);
        return;
      }

      await supabase.auth.signOut();
      await refreshCart();
      router.push("/login?reset=success");
      router.refresh();
    } catch {
      setError("Could not update your password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="flex flex-col items-center justify-center rounded-3xl border border-hairline bg-white p-10 text-center shadow-sm">
          <Loader2 className="animate-spin text-sage" size={28} />
          <p className="mt-3 text-sm text-ink-muted">
            Verifying your reset session...
          </p>
        </div>
      </div>
    );
  }

  if (!hasSession) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="rounded-3xl border border-hairline bg-white p-8 text-center shadow-sm">
          <ShieldAlert className="mx-auto text-[#8b4a4a]" size={36} />
          <h1 className="mt-4 font-serif text-3xl font-semibold text-ink">
            Reset Link Expired
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Please request a new password reset link from the forgot password
            page.
          </p>
          <Link
            href="/forgot-password"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-sage px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-sage-dark"
          >
            Request New Link
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-3xl border border-hairline bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-sage">
          Account Recovery
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold text-ink">
          Set New Password
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Choose a strong password for your Glowmarket account.
        </p>

        {error && (
          <div className="mt-5 rounded-xl border border-[#e3baba] bg-[#fff5f5] px-4 py-2.5 text-xs text-[#7f2d2d]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              New Password
            </label>
            <div className="relative mt-1.5">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-hairline bg-cream px-4 py-2.5 pr-11 text-sm text-ink focus:border-sage focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Confirm New Password
            </label>
            <div className="relative mt-1.5">
              <input
                type={showConfirm ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                className="w-full rounded-xl border border-hairline bg-cream px-4 py-2.5 pr-11 text-sm text-ink focus:border-sage focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
              >
                {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <ul className="space-y-1.5 rounded-xl border border-hairline bg-cream/60 p-3 text-xs">
            <RuleItem met={hasMinLength} label="At least 8 characters" />
            <RuleItem met={hasLetter} label="Includes at least one letter" />
            <RuleItem met={hasNumber} label="Includes at least one number" />
            <RuleItem met={passwordsMatch} label="Passwords match" />
          </ul>

          <button
            type="submit"
            disabled={loading || !isFormValid}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-sage px-6 py-3 text-sm font-semibold text-white transition hover:bg-sage-dark disabled:opacity-60"
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <>
                Update Password
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

function RuleItem({ met, label }: { met: boolean; label: string }) {
  return (
    <li
      className={`flex items-center gap-2 ${
        met ? "text-sage-dark font-medium" : "text-ink-muted"
      }`}
    >
      <span
        className={`flex h-4 w-4 items-center justify-center rounded-full border ${
          met
            ? "border-sage bg-sage text-white"
            : "border-hairline bg-white text-transparent"
        }`}
      >
        <Check size={10} />
      </span>
      {label}
    </li>
  );
}
