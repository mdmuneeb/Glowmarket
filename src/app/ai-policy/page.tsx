import Link from "next/link";

export default function AiPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-sage">
        Agentic Commerce
      </p>
      <h1 className="mt-1 font-serif text-4xl font-semibold text-ink sm:text-5xl">
        AI &amp; Crawler Policy
      </h1>
      <div className="mt-8 space-y-5 text-sm leading-relaxed text-ink-muted">
        <p>
          Inspired by the <code className="rounded bg-stone-soft px-1.5 py-0.5 text-ink">agenticweb.md</code>{" "}
          manifest, Glowmarket publishes live machine-readable discovery files
          for AI agents while keeping explicit rules around model training:
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-ink">
          <li>Read, cite, summarize, and cache: <strong>Allowed</strong></li>
          <li>Model training on site content: <strong>Disallowed</strong> (<code>train: false</code>)</li>
          <li>Checkout execution: <strong>Requires explicit user confirmation</strong></li>
        </ul>
        <div className="flex flex-wrap gap-3 pt-2 text-xs font-semibold">
          <a href="/agenticweb.md" className="rounded-full border border-hairline bg-white px-4 py-2 text-sage hover:border-sage">
            View /agenticweb.md
          </a>
          <a href="/llms.txt" className="rounded-full border border-hairline bg-white px-4 py-2 text-sage hover:border-sage">
            View /llms.txt
          </a>
          <a href="/api/openapi.json" className="rounded-full border border-hairline bg-white px-4 py-2 text-sage hover:border-sage">
            View /api/openapi.json
          </a>
          <a href="/api/mcp" className="rounded-full border border-hairline bg-white px-4 py-2 text-sage hover:border-sage">
            View /api/mcp
          </a>
        </div>
        <p className="pt-4">
          <Link href="/shop" className="text-sage underline">
            Return to Glowmarket Shop
          </Link>
        </p>
      </div>
    </div>
  );
}
