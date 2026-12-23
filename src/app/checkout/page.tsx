"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  ShoppingBag,
  ArrowRight,
} from "lucide-react";
import { useCart } from "@/components/CartContext";
import { createClient } from "@/lib/supabase/client";
import { formatPrice } from "@/lib/format";

interface ConfirmedOrder {
  id: string;
  order_number: string;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  status: string;
  payment_status: string;
}

export default function CheckoutPage() {
  const { items, subtotalCents, shippingCents, totalCents, refreshCart } =
    useCart();

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingPostalCode, setShippingPostalCode] = useState("");
  const [shippingCountry, setShippingCountry] = useState("United States");
  const [paymentMethod, setPaymentMethod] = useState("Simulated Card");
  const [userConfirmed, setUserConfirmed] = useState(false);

  const [step, setStep] = useState<"details" | "review" | "success">("details");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(
    null
  );

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setCustomerEmail((prev) => prev || data.user?.email || "");
        const metaName = data.user.user_metadata?.full_name;
        if (typeof metaName === "string") {
          setCustomerName((prev) => prev || metaName);
        }
      }
    });
  }, []);

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (
      !customerName.trim() ||
      !customerEmail.trim() ||
      !shippingAddress.trim() ||
      !shippingCity.trim() ||
      !shippingPostalCode.trim()
    ) {
      setError("Please fill in all shipping fields.");
      return;
    }
    setStep("review");
  };

  const handleConfirmAndPay = async () => {
    setError(null);
    if (!userConfirmed) {
      setError("Please check the confirmation box before completing payment.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          shippingAddress,
          shippingCity,
          shippingPostalCode,
          shippingCountry,
          paymentMethod,
          userConfirmed: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to complete payment.");
        return;
      }

      setConfirmedOrder(data.order);
      setStep("success");
      await refreshCart();
    } catch {
      setError("Network error while completing checkout.");
    } finally {
      setSubmitting(false);
    }
  };

  if (step === "success" && confirmedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl border border-hairline bg-white p-8 text-center sm:p-12">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sage-light text-sage">
            <CheckCircle2 size={34} />
          </div>

          <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-sage">
            Payment Confirmed
          </p>
          <h1 className="mt-1 font-serif text-4xl font-semibold text-ink">
            Thank you for your order!
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Your simulated payment succeeded and your order has been saved to
            Supabase with inventory automatically updated.
          </p>

          <div className="mt-8 rounded-2xl border border-hairline bg-cream p-5 text-left text-sm">
            <div className="flex justify-between py-1">
              <span className="text-ink-muted">Order Number</span>
              <span className="font-mono font-semibold text-ink">
                {confirmedOrder.order_number}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-ink-muted">Payment Status</span>
              <span className="rounded-full bg-sage-light px-2.5 py-0.5 text-xs font-semibold capitalize text-sage">
                {confirmedOrder.payment_status}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-ink-muted">Subtotal</span>
              <span>{formatPrice(confirmedOrder.subtotal_cents)}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-ink-muted">Shipping</span>
              <span>
                {confirmedOrder.shipping_cents === 0
                  ? "Free"
                  : formatPrice(confirmedOrder.shipping_cents)}
              </span>
            </div>
            <div className="mt-2 flex justify-between border-t border-hairline pt-2 text-base font-semibold text-ink">
              <span>Total Paid (USD)</span>
              <span>{formatPrice(confirmedOrder.total_cents)}</span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/orders"
              className="inline-flex items-center gap-2 rounded-full bg-sage px-7 py-3 text-sm font-semibold text-white transition hover:bg-sage-dark"
            >
              View Order History
              <ArrowRight size={15} />
            </Link>
            <Link
              href="/shop"
              className="inline-flex items-center justify-center rounded-full border border-hairline px-6 py-3 text-sm font-medium text-ink hover:bg-stone-soft"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-hairline bg-white p-12">
          <ShoppingBag className="mx-auto text-sage" size={32} />
          <h1 className="mt-4 font-serif text-3xl font-semibold text-ink">
            Nothing to check out yet
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Your bag is empty. Add products before proceeding to checkout.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-sage px-7 py-3 text-sm font-semibold text-white hover:bg-sage-dark"
          >
            Browse Skincare
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-sage">
          Simulated Checkout · User Confirmation Required
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold text-ink sm:text-5xl">
          {step === "details" ? "Shipping & Payment Details" : "Review & Confirm Order"}
        </h1>
      </div>

      {/* Stepper */}
      <div className="mb-8 flex items-center gap-3 text-xs font-semibold">
        <span
          className={`rounded-full px-3.5 py-1.5 ${
            step === "details"
              ? "bg-sage text-white"
              : "bg-sage-light text-sage"
          }`}
        >
          1. Shipping Details
        </span>
        <span className="h-px w-8 bg-hairline" />
        <span
          className={`rounded-full px-3.5 py-1.5 ${
            step === "review"
              ? "bg-sage text-white"
              : "bg-stone-soft text-ink-muted"
          }`}
        >
          2. Confirm & Pay
        </span>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-[#e3baba] bg-[#fff5f5] px-4 py-3 text-sm text-[#7f2d2d]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {step === "details" ? (
            <form
              onSubmit={handleReview}
              className="space-y-5 rounded-3xl border border-hairline bg-white p-6 sm:p-8"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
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
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="maya@example.com"
                    className="mt-1.5 w-full rounded-xl border border-hairline bg-cream px-4 py-2.5 text-sm text-ink focus:border-sage focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Street Address
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="100 Commerce Blvd, Apt 4B"
                  className="mt-1.5 w-full rounded-xl border border-hairline bg-cream px-4 py-2.5 text-sm text-ink focus:border-sage focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                    placeholder="San Francisco"
                    className="mt-1.5 w-full rounded-xl border border-hairline bg-cream px-4 py-2.5 text-sm text-ink focus:border-sage focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingPostalCode}
                    onChange={(e) => setShippingPostalCode(e.target.value)}
                    placeholder="94105"
                    className="mt-1.5 w-full rounded-xl border border-hairline bg-cream px-4 py-2.5 text-sm text-ink focus:border-sage focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Country
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingCountry}
                    onChange={(e) => setShippingCountry(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-hairline bg-cream px-4 py-2.5 text-sm text-ink focus:border-sage focus:outline-none"
                  />
                </div>
              </div>

              <div className="border-t border-hairline pt-5">
                <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  <CreditCard size={14} className="text-sage" />
                  Payment Method (Simulated — No Real Charge)
                </label>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {["Simulated Card", "Simulated Wallet Pay"].map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                        paymentMethod === method
                          ? "border-sage bg-sage-light/70 text-sage"
                          : "border-hairline bg-cream text-ink-muted hover:border-ink/30"
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-sage px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-sage-dark"
              >
                Review Final Order
                <ArrowRight size={16} />
              </button>
            </form>
          ) : (
            <div className="space-y-6 rounded-3xl border border-hairline bg-white p-6 sm:p-8">
              <div className="flex items-start gap-3 rounded-2xl bg-sage-light/70 p-4">
                <ShieldCheck size={20} className="mt-0.5 shrink-0 text-sage" />
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Final Purchase Confirmation
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    No real card is charged. Clicking{" "}
                    <strong>Confirm &amp; Pay</strong> records your order in
                    Supabase, clears your bag, and decrements live product stock.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-2xl border border-hairline bg-cream p-5 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Deliver To
                  </p>
                  <p className="mt-1 font-medium text-ink">{customerName}</p>
                  <p className="text-ink-muted">{customerEmail}</p>
                  <p className="mt-1 text-ink-muted">
                    {shippingAddress}, {shippingCity} {shippingPostalCode},{" "}
                    {shippingCountry}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Payment Summary
                  </p>
                  <p className="mt-1 font-medium text-ink">{paymentMethod}</p>
                  <p className="mt-1 text-2xl font-semibold text-sage">
                    {formatPrice(totalCents)}
                  </p>
                  <p className="text-xs text-ink-muted">Demo / simulated USD total</p>
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-hairline bg-cream/60 p-4">
                <input
                  type="checkbox"
                  checked={userConfirmed}
                  onChange={(e) => setUserConfirmed(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded accent-sage"
                />
                <span className="text-sm text-ink">
                  I have reviewed my items, shipping address, and final amount of{" "}
                  <strong>{formatPrice(totalCents)}</strong> and confirm this
                  order.
                </span>
              </label>

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setStep("details")}
                  disabled={submitting}
                  className="rounded-full border border-hairline px-6 py-3.5 text-sm font-medium text-ink hover:bg-stone-soft"
                >
                  Back to Edit
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAndPay}
                  disabled={!userConfirmed || submitting}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-sage px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Processing Order…
                    </>
                  ) : (
                    <>
                      <Lock size={15} />
                      Confirm &amp; Pay {formatPrice(totalCents)}
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Order Summary Sidebar */}
        <aside className="lg:col-span-5">
          <div className="rounded-3xl border border-hairline bg-white p-6">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Order Summary
            </h2>
            <ul className="mt-4 divide-y divide-hairline">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-3">
                  <img
                    src={
                      item.product.image_url ||
                      "/images/products/cleanser-gel.jpg"
                    }
                    alt={item.product.name}
                    className="h-14 w-14 rounded-xl border border-hairline object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      {item.product.name}
                    </p>
                    <p className="text-xs text-ink-muted">
                      Qty {item.quantity} ×{" "}
                      {formatPrice(item.product.price_cents)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-ink">
                    {formatPrice(item.product.price_cents * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-2 border-t border-hairline pt-4 text-sm">
              <div className="flex justify-between text-ink-muted">
                <span>Subtotal</span>
                <span>{formatPrice(subtotalCents)}</span>
              </div>
              <div className="flex justify-between text-ink-muted">
                <span>Shipping</span>
                <span>
                  {shippingCents === 0 ? "Free" : formatPrice(shippingCents)}
                </span>
              </div>
              <div className="flex justify-between border-t border-hairline pt-2.5 text-lg font-semibold text-ink">
                <span>Total (USD)</span>
                <span>{formatPrice(totalCents)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
