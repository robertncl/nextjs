import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/add-to-cart";
import { ProductArt } from "@/components/product-art";
import { formatPrice, getCategoryLabel, getProduct, getProducts } from "@/lib/catalog";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getProducts().map((p) => ({ slug: p.slug }));
}

// Only the slugs above exist; anything else is a 404 without rendering on demand.
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = getProduct((await params).slug);
  return product ? { title: product.name, description: product.summary } : {};
}

export default async function ProductPage({ params }: Props) {
  const product = getProduct((await params).slug);
  if (!product) notFound();

  return (
    <div className="m-stack">
      <p className="m-back">
        <Link href={`/shop?category=${product.category}`}>← {getCategoryLabel(product.category)}</Link>
      </p>

      <div className="m-split">
        <ProductArt category={product.category} slug={product.slug} className="m-art" />

        <div className="m-stack">
          <p className="m-label">{getCategoryLabel(product.category)}</p>
          <h1 className="m-heading-1">{product.name}</h1>
          <p className="m-price m-price--large">{formatPrice(product.price)}</p>
          <p className="m-lede">{product.summary}</p>
          <AddToCart slug={product.slug} name={product.name} />

          <section className="m-section" aria-labelledby="details">
            <h2 id="details" className="m-label">
              Details
            </h2>
            <ul className="m-specs">
              {product.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
