import { Mail, MapPin, Shield } from "lucide-react";

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-sage">
        Get In Touch
      </p>
      <h1 className="mt-1 font-serif text-4xl font-semibold text-ink sm:text-5xl">
        Contact Glowmarket
      </h1>
      <p className="mt-3 max-w-xl text-sm text-ink-muted">
        Have a question about an ingredient, order, or our agentic commerce APIs?
        Reach the team using the details below (placeholder addresses from our{" "}
        <code>agenticweb.md</code> reference manifest).
      </p>

      <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-hairline bg-white p-6">
          <Mail size={20} className="text-sage" />
          <h2 className="mt-3 font-serif text-xl font-semibold text-ink">
            Support
          </h2>
          <p className="mt-1 text-xs text-ink-muted">support@glowmarket.example</p>
        </div>
        <div className="rounded-2xl border border-hairline bg-white p-6">
          <Shield size={20} className="text-sage" />
          <h2 className="mt-3 font-serif text-xl font-semibold text-ink">
            Security &amp; Privacy
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            security@glowmarket.example
            <br />
            privacy@glowmarket.example
          </p>
        </div>
        <div className="rounded-2xl border border-hairline bg-white p-6">
          <MapPin size={20} className="text-sage" />
          <h2 className="mt-3 font-serif text-xl font-semibold text-ink">
            Headquarters
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Glowmarket Commerce, Inc.
            <br />
            100 Commerce Blvd, San Francisco, CA 94105
          </p>
        </div>
      </div>
    </div>
  );
}
