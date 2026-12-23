import Link from "next/link";
import {
  ArrowRight,
  Leaf,
  ShieldCheck,
  Sparkles,
  Truck,
  Code2,
  Database,
} from "lucide-react";
import { getCategories, getProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, products] = await Promise.all([
    getCategories(),
    getProducts({ featuredOnly: true, limit: 6 }),
  ]);

  const fallbackCategories = [
    {
      name: "Cleansers",
      slug: "cleansers",
      description: "Gentle pH-balanced formulas that purify without stripping.",
    },
    {
      name: "Serums",
      slug: "serums",
      description: "Targeted botanical actives for radiant clarity.",
    },
    {
      name: "Moisturizers",
      slug: "moisturizers",
      description: "Barrier-first creams that seal in lasting hydration.",
    },
    {
      name: "SPF & Treatments",
      slug: "spf-treatments",
      description: "Weightless UV shields and overnight renewal care.",
    },
  ];

  const displayCategories =
    categories.length > 0 ? categories : fallbackCategories;

  return (
    <div>
      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8 lg:pt-10">
        <div className="relative overflow-hidden rounded-[2rem] border border-hairline bg-stone-soft">
          <div className="relative grid min-h-[470px] items-center lg:min-h-[540px] lg:grid-cols-12">
            <img
              src="/images/hero-glowmarket.jpg"
              alt="Glowmarket botanical skincare bottles arranged on sunlit travertine stone"
              className="absolute inset-0 h-full w-full object-cover object-right"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-cream/95 via-cream/80 to-cream/10 lg:via-cream/70" />

            <div className="relative z-10 max-w-xl px-7 py-14 sm:px-12 lg:col-span-7 lg:py-20">
              <span className="inline-flex items-center gap-2 rounded-full border border-hairline bg-white/85 px-3.5 py-1 text-xs font-medium tracking-wide text-sage backdrop-blur-sm">
                <Sparkles size={13} className="text-champagne" />
                Clinical Botanical Skincare
              </span>

              <h1 className="mt-5 font-serif text-5xl font-semibold leading-[1.06] tracking-tight text-ink sm:text-6xl">
                Quiet rituals for luminous skin.
              </h1>

              <p className="mt-5 max-w-md text-base leading-relaxed text-ink-muted">
                Thoughtfully formulated essentials powered by ceramides,
                peptides, and calming botanicals. Discover your routine with our
                built-in AI skincare concierge.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 rounded-full bg-sage px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-sage-dark"
                >
                  Shop Collection
                  <ArrowRight size={16} />
                </Link>
                <Link
                  href="/shop?category=serums"
                  className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white/80 px-6 py-3.5 text-sm font-semibold text-ink backdrop-blur-sm transition hover:border-sage hover:bg-white"
                >
                  Explore Serums
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 rounded-2xl border border-hairline bg-white p-6 md:grid-cols-4 md:gap-6">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-sage-light p-2.5 text-sage">
              <Leaf size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Clean Botanicals</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Fragrance-free & barrier safe
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-sage-light p-2.5 text-sage">
              <ShieldCheck size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Confirmed Checkout</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Explicit review before every order
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-sage-light p-2.5 text-sage">
              <Truck size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Free Shipping $75+</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Fast standard US delivery
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-sage-light p-2.5 text-sage">
              <Sparkles size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Lumi AI Concierge</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Live catalog skincare guidance
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-sage">
              Curated Steps
            </p>
            <h2 className="mt-1 font-serif text-4xl font-semibold text-ink">
              Shop by Ritual
            </h2>
          </div>
          <Link
            href="/shop"
            className="hidden items-center gap-1.5 text-sm font-medium text-sage hover:underline sm:inline-flex"
          >
            View all products <ArrowRight size={15} />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {displayCategories.map((cat, idx) => (
            <Link
              key={cat.slug}
              href={`/shop?category=${cat.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-hairline bg-white p-6 transition hover:-translate-y-0.5 hover:border-sage hover:shadow-md"
            >
              <div>
                <span className="font-serif text-sm text-champagne">
                  0{idx + 1}
                </span>
                <h3 className="mt-2 font-serif text-2xl font-semibold text-ink group-hover:text-sage">
                  {cat.name}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  {cat.description}
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-sage">
                Browse {cat.name}
                <ArrowRight
                  size={13}
                  className="transition group-hover:translate-x-0.5"
                />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-sage">
              Bestselling Formulas
            </p>
            <h2 className="mt-1 font-serif text-4xl font-semibold text-ink">
              The Complete Glow Collection
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white px-5 py-2 text-sm font-medium text-ink transition hover:border-sage hover:text-sage"
          >
            Browse Catalog <ArrowRight size={15} />
          </Link>
        </div>

        {products.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-champagne bg-blush/40 p-8 text-center">
            <Database className="mx-auto text-sage" size={28} />
            <h3 className="mt-3 font-serif text-2xl font-semibold text-ink">
              Connect Your Supabase Tables
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-sm text-ink-muted">
              Run <code className="rounded bg-white px-1.5 py-0.5 text-xs">supabase/schema.sql</code>{" "}
              and{" "}
              <code className="rounded bg-white px-1.5 py-0.5 text-xs">supabase/seed.sql</code>{" "}
              in your Supabase SQL Editor to populate the 6 flagship skincare
              products here.
            </p>
          </div>
        )}
      </section>

      {/* AI Concierge + Agentic Web Band */}
      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-3xl bg-sage p-8 text-cream sm:p-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
              <Sparkles size={13} className="text-champagne" />
              OpenRouter AI Assistant
            </span>
            <h3 className="mt-4 font-serif text-3xl font-semibold sm:text-4xl">
              Not sure where to start? Ask Lumi.
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-cream/85">
              Click the <strong>Ask Lumi AI</strong> button in the bottom-right
              corner for routine recommendations tailored to your skin type,
              ingredients, and live inventory pricing.
            </p>
            <div className="mt-6 flex flex-wrap gap-2 text-xs text-cream/90">
              <span className="rounded-full border border-white/25 px-3 py-1">
                “Routine for oily skin?”
              </span>
              <span className="rounded-full border border-white/25 px-3 py-1">
                “Products under $50?”
              </span>
              <span className="rounded-full border border-white/25 px-3 py-1">
                “Sensitive skin cleanser?”
              </span>
            </div>
          </div>

          <div className="rounded-3xl border border-hairline bg-white p-8 sm:p-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-stone-soft px-3 py-1 text-xs font-medium text-sage">
              <Code2 size={13} />
              Agentic Commerce Ready
            </span>
            <h3 className="mt-4 font-serif text-3xl font-semibold text-ink sm:text-4xl">
              Built for humans and AI agents.
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Glowmarket exposes live machine-readable discovery manifests, an
              OpenAPI 3.1 schema, and an HTTP JSON-RPC MCP search endpoint.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 text-xs font-medium">
              <a
                href="/agenticweb.md"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-xl border border-hairline bg-cream px-4 py-3 text-ink transition hover:border-sage hover:text-sage"
              >
                <span>/agenticweb.md</span>
                <ArrowRight size={13} />
              </a>
              <a
                href="/llms.txt"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-xl border border-hairline bg-cream px-4 py-3 text-ink transition hover:border-sage hover:text-sage"
              >
                <span>/llms.txt</span>
                <ArrowRight size={13} />
              </a>
              <a
                href="/api/openapi.json"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-xl border border-hairline bg-cream px-4 py-3 text-ink transition hover:border-sage hover:text-sage"
              >
                <span>/api/openapi.json</span>
                <ArrowRight size={13} />
              </a>
              <a
                href="/api/mcp"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-xl border border-hairline bg-cream px-4 py-3 text-ink transition hover:border-sage hover:text-sage"
              >
                <span>/api/mcp</span>
                <ArrowRight size={13} />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
