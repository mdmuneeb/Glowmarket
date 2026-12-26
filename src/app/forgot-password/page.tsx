"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const RESEND_COOLDOWN_SECONDS = 60;

function ForgotPasswordForm() {
  const searchParams = useSearchParams();
  const hasInvalidLink = searchParams.get("error") === "invalid_link";

  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(
    hasInvalidLink
      ? "That reset link is invalid or has expired. Please request a new one."
      : null
  );
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const sendResetLink = async (targetEmail: string) => {
    const supabase = createClient();
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
      targetEmail,
      {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      }
    );

    if (resetErr) {
      if (resetErr.status === 429) {
        throw new Error(
          "Too many reset requests. Please wait a minute and try again."
        );
      }
      throw new Error(resetErr.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return;

    setLoading(true);
    setError(null);
    setNotice(null);

    try {
      await sendResetLink(normalizedEmail);
      setEmail(normalizedEmail);
      setSent(true);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not send reset link. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;

    setResending(true);
    setError(null);
    setNotice(null);

    try {
      await sendResetLink(email);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setNotice("A new reset link has been sent to your email.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not resend reset link. Please try again."
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-3xl border border-hairline bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-sage">
          Account Recovery
        </p>

        {!sent ? (
          <>
            <h1 className="mt-1 font-serif text-4xl font-semibold text-ink">
              Forgot Password
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              Enter your account email and we&apos;ll send you a secure link to
              reset your password.
            </p>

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

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-sage px-6 py-3 text-sm font-semibold text-white transition hover:bg-sage-dark disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <>
                    Send Reset Link
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>
          </>
        ) : (
          <div className="text-center">
            <MailCheck className="mx-auto mt-3 text-sage" size={38} />
            <h1 className="mt-4 font-serif text-3xl font-semibold text-ink">
              Check your inbox
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              If an account exists for{" "}
              <strong className="text-ink">{email}</strong>, we sent a password
              reset link. Open the link in your email to choose a new password.
            </p>

            {notice && (
              <div className="mt-5 rounded-xl border border-sage/30 bg-sage/10 px-4 py-2.5 text-xs font-medium text-sage-dark">
                {notice}
              </div>
            )}

            {error && (
              <div className="mt-5 rounded-xl border border-[#e3baba] bg-[#fff5f5] px-4 py-2.5 text-xs text-[#7f2d2d]">
                {error}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setError(null);
                  setNotice(null);
                }}
                className="inline-flex items-center gap-1 font-medium text-ink-muted hover:text-ink"
              >
                <ArrowLeft size={13} />
                Use a different email
              </button>

              <button
                type="button"
                onClick={handleResend}
                disabled={cooldown > 0 || resending}
                className="font-semibold text-sage hover:underline disabled:cursor-not-allowed disabled:text-ink-muted disabled:no-underline"
              >
                {resending
                  ? "Sending..."
                  : cooldown > 0
                    ? `Resend in ${cooldown}s`
                    : "Resend link"}
              </button>
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-ink-muted">
          Remembered your password?{" "}
          <Link
            href="/login"
            className="font-semibold text-sage hover:underline"
          >
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ForgotPasswordForm />
    </Suspense>
  );
}
