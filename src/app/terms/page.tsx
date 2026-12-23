export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-sage">
        Legal &amp; Trust
      </p>
      <h1 className="mt-1 font-serif text-4xl font-semibold text-ink sm:text-5xl">
        Terms of Service
      </h1>
      <div className="mt-8 space-y-5 text-sm leading-relaxed text-ink-muted">
        <p>
          Glowmarket is a botanical skincare storefront built as a university
          full-stack e-commerce assignment. All product prices are listed in
          USD, with complimentary standard shipping on orders of $75 or more.
        </p>
        <p>
          Every purchase requires explicit user confirmation prior to order
          creation. Inventory quantities are verified and decremented
          atomically on the server at checkout time.
        </p>
        <p>
          Lumi AI provides cosmetic product suggestions only and does not
          replace advice from a qualified dermatologist or healthcare
          professional.
        </p>
      </div>
    </div>
  );
}
