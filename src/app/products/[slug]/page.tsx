import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/add-to-cart";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductArt } from "@/components/product-art";
import { formatPrice, getCategoryLabel, getProduct, getProducts } from "@/lib/catalog";
import { RETURN_WINDOW_DAYS } from "@/lib/returns";
import { describeDays, FREE_SHIPPING_FROM, getDeliveryOption } from "@/lib/shipping";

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
    <>
      <Breadcrumbs
        parents={[
          { label: "Shop", href: "/shop" },
          { label: getCategoryLabel(product.category), href: `/shop?category=${product.category}` },
        ]}
        current={product.name}
      />

      <div className="s-product">
        <div className="s-well s-well--hero">
          <ProductArt category={product.category} slug={product.slug} />
        </div>

        <div className="s-product__buy s-stack">
          <h1 className="heading-1">{product.name}</h1>
          <p className="heading-3 s-num">{formatPrice(product.price)}</p>
          <p className="s-muted">{product.summary}</p>
          <AddToCart slug={product.slug} name={product.name} />
        </div>

        <div className="s-columns">
          <section className="s-stack" aria-labelledby="details">
            <h2 id="details" className="heading-3">
              Details
            </h2>
            <ul className="s-specs ui">
              {product.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </section>

          <section className="s-stack" aria-labelledby="delivery">
            <h2 id="delivery" className="heading-3">
              Delivery and returns
            </h2>
            <ul className="s-specs ui">
              <li>
                {product.price >= FREE_SHIPPING_FROM
                  ? "Standard delivery is free on this one"
                  : `Standard delivery is free on orders of ${formatPrice(FREE_SHIPPING_FROM)} or more`}
              </li>
              <li>Arrives in {describeDays(getDeliveryOption("standard"))}</li>
              <li>Free returns for {RETURN_WINDOW_DAYS} days</li>
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
