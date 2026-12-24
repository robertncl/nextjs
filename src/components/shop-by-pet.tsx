import Link from "next/link";
import { ProductArt } from "@/components/product-art";
import { CATEGORIES, searchProducts } from "@/lib/catalog";

export function ShopByPet({ row = false }: { row?: boolean }) {
  return (
    <section className="s-stack" aria-labelledby="categories">
      <h2 id="categories" className="heading-3">
        Shop by pet
      </h2>
      <ul className={row ? "s-pets s-pets--row" : "s-pets"}>
        {CATEGORIES.map((c) => (
          <li key={c.id}>
            <article className="acme-card acme-card--interactive s-card s-pet">
              <ProductArt category={c.id} />
              <div>
                <h3 className="card-title">
                  <Link className="s-card__link" href={`/shop?category=${c.id}`}>
                    {c.label}
                  </Link>
                </h3>
                <p className="s-muted ui">{searchProducts({ category: c.id }).length} products</p>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
