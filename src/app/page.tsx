import Link from "next/link";
import { ProductArt } from "@/components/product-art";
import { ProductGrid } from "@/components/product-card";
import { CATEGORIES, getFeaturedProducts, searchProducts } from "@/lib/catalog";

export default function Home() {
  return (
    <>
      <div className="m-intro">
        <p className="m-label">Pet supplies</p>
        <h1 className="m-display">Everything your pets need</h1>
        <p className="m-lede">Food, beds, toys and tanks for dogs, cats, fish and birds.</p>
        <p className="m-back">
          <Link className="m-btn m-btn--primary" href="/shop">
            Browse all products
          </Link>
        </p>
      </div>

      <section className="m-section" aria-labelledby="categories">
        <h2 id="categories" className="m-heading-2">
          Shop by pet
        </h2>
        <ul className="m-grid">
          {CATEGORIES.map((c) => (
            <li key={c.id}>
              <article className="m-card">
                <ProductArt category={c.id} />
                <h3>
                  <Link className="m-card__link" href={`/shop?category=${c.id}`}>
                    {c.label}
                  </Link>
                </h3>
                <p className="m-label">{searchProducts({ category: c.id }).length} products</p>
              </article>
            </li>
          ))}
        </ul>
      </section>

      <section className="m-section" aria-labelledby="featured">
        <h2 id="featured" className="m-heading-2">
          Popular right now
        </h2>
        <ProductGrid products={getFeaturedProducts()} />
      </section>
    </>
  );
}
