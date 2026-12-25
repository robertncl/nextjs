import Link from "next/link";
import { ProductArt } from "@/components/product-art";
import { formatPrice, getCategoryLabel, type Product } from "@/lib/catalog";

// The heading link stretches over the whole card.
export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="acme-card acme-card--interactive s-card">
      <div className="acme-card__media">
        <ProductArt category={product.category} slug={product.slug} />
      </div>
      <div className="acme-card__body">
        <h3 className="acme-card__title">
          <Link className="s-card__link" href={`/products/${product.slug}`}>
            {product.name}
          </Link>
        </h3>
        <p className="s-card__summary s-muted ui">{product.summary}</p>
      </div>
      <div className="acme-card__footer ui">
        <span className="s-card__category s-muted">{getCategoryLabel(product.category)}</span>
        <span className="s-card__price">{formatPrice(product.price)}</span>
      </div>
    </article>
  );
}

// `rows` shows a short set as a list on phones instead of two cards across.
export function ProductGrid({ products, rows = false }: { products: Product[]; rows?: boolean }) {
  return (
    <ul className={rows ? "s-grid s-grid--rows" : "s-grid"}>
      {products.map((p) => (
        <li key={p.slug}>
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}
