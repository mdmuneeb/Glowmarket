export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-sage">
        Legal &amp; Trust
      </p>
      <h1 className="mt-1 font-serif text-4xl font-semibold text-ink sm:text-5xl">
        Privacy Policy
      </h1>
      <div className="mt-8 space-y-5 text-sm leading-relaxed text-ink-muted">
        <p>
          Glowmarket Commerce, Inc. collects only the information needed to
          authenticate your account, save your shopping bag, and record your
          simulated orders in Supabase PostgreSQL.
        </p>
        <p>
          Row Level Security (RLS) ensures customers can only read and modify
          their own carts and orders. Payment information is simulated for this
          university demonstration — no real credit cards are collected or
          processed.
        </p>
        <p>
          Messages sent to Lumi AI are forwarded securely from our server to
          OpenRouter solely to generate skincare guidance grounded in our live
          product catalog.
        </p>
        <p>
          Privacy inquiries: <span className="text-ink">privacy@glowmarket.example</span>
        </p>
      </div>
    </div>
  );
}
