import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Droplets,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import { getProductBySlug, getProducts } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { AddToCartButton } from "@/components/AddToCartButton";
import { ProductCard } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const allProducts = await getProducts({ limit: 8 });
  const related = allProducts
    .filter((p) => p.id !== product.id)
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/shop"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition hover:text-sage"
      >
        <ArrowLeft size={15} />
        Back to Shop
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-3xl border border-hairline bg-stone-soft">
            <img
              src={product.image_url || "/images/products/cleanser-gel.jpg"}
              alt={product.name}
              className="aspect-square w-full object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col justify-center lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            {product.category && (
              <Link
                href={`/shop?category=${product.category.slug}`}
                className="rounded-full bg-sage-light px-3 py-1 text-sage hover:underline"
              >
                {product.category.name}
              </Link>
            )}
            <span className="rounded-full bg-stone-soft px-3 py-1 text-ink-muted">
              {product.skin_type}
            </span>
            {product.volume_ml && (
              <span className="rounded-full bg-stone-soft px-3 py-1 text-ink-muted">
                {product.volume_ml}
              </span>
            )}
          </div>

          <h1 className="mt-4 font-serif text-4xl font-semibold leading-tight text-ink sm:text-5xl">
            {product.name}
          </h1>

          {product.subtitle && (
            <p className="mt-2 text-base text-ink-muted">{product.subtitle}</p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <span className="text-2xl font-semibold text-ink">
              {formatPrice(product.price_cents)}
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-medium text-ink">
              <Star size={15} className="fill-champagne text-champagne" />
              {Number(product.rating).toFixed(1)}
              <span className="text-ink-muted">
                ({product.review_count} reviews)
              </span>
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                product.stock > 5
                  ? "bg-sage-light text-sage"
                  : product.stock > 0
                  ? "bg-blush text-[#7c4d2d]"
                  : "bg-[#fbe9e9] text-[#7f2d2d]"
              }`}
            >
              <CheckCircle2 size={13} />
              {product.stock > 0
                ? `${product.stock} in stock`
                : "Currently sold out"}
            </span>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-ink-muted">
            {product.description}
          </p>

          <div className="mt-8">
            <AddToCartButton productId={product.id} stock={product.stock} />
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 rounded-2xl border border-hairline bg-white p-5 sm:grid-cols-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink">
                <Droplets size={14} className="text-sage" />
                Key Ingredients
              </h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(product.key_ingredients ?? []).map((ing) => (
                  <span
                    key={ing}
                    className="rounded-full border border-hairline bg-cream px-2.5 py-1 text-xs text-ink"
                  >
                    {ing}
                  </span>
                ))}
              </div>
            </div>

            {product.how_to_use && (
              <div>
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink">
                  <Sparkles size={14} className="text-sage" />
                  How to Use
                </h2>
                <p className="mt-2.5 text-xs leading-relaxed text-ink-muted">
                  {product.how_to_use}
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-6 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Truck size={14} className="text-sage" />
              Free shipping over $75
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-sage" />
              User-confirmed checkout
            </span>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-24 border-t border-hairline pt-14">
          <h2 className="font-serif text-3xl font-semibold text-ink">
            Complete Your Ritual
          </h2>
          <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
