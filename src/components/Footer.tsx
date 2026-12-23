import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-hairline bg-stone-soft/70">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link
              href="/"
              className="font-serif text-3xl font-semibold tracking-tight text-ink"
            >
              Glowmarket<span className="text-champagne">.</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Calm, clinical-botanical skincare crafted for luminous everyday
              rituals. Built with agentic-web discovery and AI-guided product
              care.
            </p>
            <p className="mt-4 text-xs text-ink-muted">
              Glowmarket Commerce, Inc.
              <br />
              100 Commerce Blvd, San Francisco, CA 94105
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-ink">
              Shop
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
              <li>
                <Link href="/shop" className="hover:text-ink">
                  All Skincare
                </Link>
              </li>
              <li>
                <Link href="/shop?category=cleansers" className="hover:text-ink">
                  Cleansers
                </Link>
              </li>
              <li>
                <Link href="/shop?category=serums" className="hover:text-ink">
                  Serums
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=moisturizers"
                  className="hover:text-ink"
                >
                  Moisturizers
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=spf-treatments"
                  className="hover:text-ink"
                >
                  SPF & Treatments
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-ink">
              Policies & Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
              <li>
                <Link href="/contact" className="hover:text-ink">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-ink">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-ink">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/ai-policy" className="hover:text-ink">
                  AI & Crawler Policy
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-ink">
              Agentic Web APIs
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
              <li>
                <a
                  href="/agenticweb.md"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-sage"
                >
                  /agenticweb.md
                </a>
              </li>
              <li>
                <a
                  href="/llms.txt"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-sage"
                >
                  /llms.txt
                </a>
              </li>
              <li>
                <a
                  href="/api/openapi.json"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-sage"
                >
                  /api/openapi.json
                </a>
              </li>
              <li>
                <a
                  href="/api/mcp"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-sage"
                >
                  /api/mcp (JSON-RPC)
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-hairline pt-6 text-xs text-ink-muted sm:flex-row">
          <p>© {new Date().getFullYear()} Glowmarket Commerce, Inc. University Demo Project.</p>
          <p>Currency: USD · Simulated checkout with explicit user confirmation</p>
        </div>
      </div>
    </footer>
  );
}
