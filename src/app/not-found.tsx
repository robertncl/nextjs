import Link from "next/link";
import { ShopByPet } from "@/components/shop-by-pet";

export default function NotFound() {
  return (
    <>
      <div className="s-stack s-stack--start">
        <p className="code s-muted">404</p>
        <h1 className="heading-1">Page not found</h1>
        <p className="s-lede">
          That page doesn&apos;t exist, or the product is no longer in the catalog. We checked under the sofa.
        </p>
        <Link className="acme-btn acme-btn--primary" href="/">
          Back to the store
        </Link>
      </div>
      <ShopByPet row />
    </>
  );
}
