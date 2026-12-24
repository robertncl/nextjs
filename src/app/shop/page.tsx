import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ProductGrid } from "@/components/product-card";
import { CATEGORIES, getCategoryLabel, isCategory, searchProducts, type CategoryId } from "@/lib/catalog";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const MAX_QUERY = 100;

// Query strings are user input: take the first value, trim it and ignore
// categories that aren't in the catalog.
async function readFilters(searchParams: SearchParams) {
  const params = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const rawCategory = first(params.category);
  const category = isCategory(rawCategory) ? rawCategory : undefined;
  const query = first(params.q).trim().slice(0, MAX_QUERY);
  return { category, query };
}

function shopHref(category: CategoryId | undefined, query: string) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (query) params.set("q", query);
  const qs = params.toString();
  return qs ? `/shop?${qs}` : "/shop";
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const { category } = await readFilters(searchParams);
  return { title: category ? getCategoryLabel(category) : "Shop" };
}

export default async function ShopPage({ searchParams }: { searchParams: SearchParams }) {
  const { category, query } = await readFilters(searchParams);
  const products = searchProducts({ category, query });
  const heading = category ? getCategoryLabel(category) : "All products";

  return (
    <>
      <div className="s-shop-head">
        <h1 className="heading-1">{heading}</h1>
        <search>
          <Form action="/shop" className="s-search">
            <div className="acme-field">
              <label className="acme-label" htmlFor="q">
                Search products
              </label>
              <input
                className="acme-input"
                type="search"
                id="q"
                name="q"
                defaultValue={query}
                maxLength={MAX_QUERY}
                autoComplete="off"
                enterKeyHint="search"
              />
            </div>
            {category && <input type="hidden" name="category" value={category} />}
            <button className="acme-btn acme-btn--secondary" type="submit">
              Search
            </button>
          </Form>
        </search>
      </div>

      <nav aria-label="Categories">
        <ul className="acme-tabs s-tabs">
          <li>
            <Link className="acme-tab" href={shopHref(undefined, query)} aria-current={!category ? "page" : undefined}>
              All
              <span className="acme-tab__count">{searchProducts({ query }).length}</span>
            </Link>
          </li>
          {CATEGORIES.map((c) => (
            <li key={c.id}>
              <Link
                className="acme-tab"
                href={shopHref(c.id, query)}
                aria-current={category === c.id ? "page" : undefined}
              >
                {c.label}
                <span className="acme-tab__count">{searchProducts({ category: c.id, query }).length}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section className="s-stack" aria-labelledby="results">
        <h2 id="results" className={query ? "heading-3" : "acme-visually-hidden"}>
          {query ? <>Results for “{query}”</> : heading}
        </h2>
        <p className="s-muted ui" role="status">
          {products.length} {products.length === 1 ? "product" : "products"}
        </p>
        {products.length > 0 ? (
          <ProductGrid products={products} />
        ) : (
          <p className="s-lede">
            Nothing matches that search. Try another word, or{" "}
            <Link href={shopHref(category, "")}>clear the search</Link>.
          </p>
        )}
      </section>
    </>
  );
}
