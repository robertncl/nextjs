import { ProductGrid } from "@/components/product-card";
import { getProducts } from "@/lib/catalog";

export default function Home() {
  return (
    <>
      <div className="m-intro">
        <p className="m-label">Pet supplies</p>
        <h1 className="m-display">Everything your pets need</h1>
        <p className="m-lede">Food, beds, toys and tanks for dogs, cats, fish and birds.</p>
      </div>

      <section className="m-section" aria-labelledby="all-products">
        <h2 id="all-products" className="m-heading-2">
          All products
        </h2>
        <ProductGrid products={getProducts()} />
      </section>
    </>
  );
}
