import Link from "next/link";
import { ProductGrid } from "@/components/product-card";
import { ShopByPet } from "@/components/shop-by-pet";
import { formatPrice, getFeaturedProducts, getProducts } from "@/lib/catalog";
import { RETURN_WINDOW_DAYS } from "@/lib/returns";
import { describeDays, FREE_SHIPPING_FROM, getDeliveryOption } from "@/lib/shipping";

const FACTS = [
  {
    title: "Free standard delivery",
    text: `On orders of ${formatPrice(FREE_SHIPPING_FROM)} or more. Arrives in ${describeDays(getDeliveryOption("standard"))}.`,
  },
  {
    title: "Next-day delivery",
    text: `${formatPrice(getDeliveryOption("next-day").price)}, anywhere we ship within the United States.`,
  },
  {
    title: "Free returns",
    text: `${RETURN_WINDOW_DAYS} days from delivery. Refunds go back to your card.`,
  },
];

export default function Home() {
  return (
    <>
      <div className="s-hero">
        <div className="s-stack s-stack--start">
          <h1 className="display">Everything your pets need</h1>
          <p className="s-lede">Food, beds, toys and tanks for dogs, cats, fish and birds.</p>
          <Link className="acme-btn acme-btn--primary acme-btn--lg s-btn-wide" href="/shop">
            Browse all products
          </Link>
        </div>
        <ShopByPet />
      </div>

      <section className="s-stack" aria-labelledby="featured">
        <div className="s-between">
          <h2 id="featured" className="heading-3">
            Popular right now
          </h2>
          <Link className="ui" href="/shop">
            See all {getProducts().length} products
          </Link>
        </div>
        <ProductGrid products={getFeaturedProducts()} rows />
      </section>

      <section className="s-facts" aria-label="Delivery and returns">
        {FACTS.map(({ title, text }) => (
          <div key={title}>
            <h2 className="card-title">{title}</h2>
            <p className="s-muted ui">{text}</p>
          </div>
        ))}
      </section>
    </>
  );
}
