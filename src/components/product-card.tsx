import Link from "next/link";
import { ProductArt } from "@/components/product-art";
import { formatPrice, type Product } from "@/lib/catalog";

// Media, heading, price: regions sit directly in the card so the grid's subgrid
// can line them up across a row. The heading link stretches over the whole card.
export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="m-card">
      <ProductArt category={product.category} slug={product.slug} />
      <h3>
        <Link className="m-card__link" href={`/products/${product.slug}`}>
          {product.name}
        </Link>
      </h3>
      <p className="m-price">{formatPrice(product.price)}</p>
    </article>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <ul className="m-grid">
      {products.map((p) => (
        <li key={p.slug}>
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}
