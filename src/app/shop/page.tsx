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
      <div className="m-intro">
        <p className="m-label">Shop</p>
        <h1 className="m-display">{heading}</h1>
      </div>

      <div className="m-filters">
        <search>
          <Form action="/shop" className="m-search">
            <label className="m-label" htmlFor="q">
              Search products
            </label>
            <div className="m-search__row">
              <input
                className="m-input"
                type="search"
                id="q"
                name="q"
                defaultValue={query}
                maxLength={MAX_QUERY}
                autoComplete="off"
                enterKeyHint="search"
              />
              {category && <input type="hidden" name="category" value={category} />}
              <button className="m-btn" type="submit">
                Search
              </button>
            </div>
          </Form>
        </search>

        <nav aria-label="Categories">
          <ul className="m-chips">
            <li>
              <Link className="m-chip" href={shopHref(undefined, query)} aria-current={!category ? "page" : undefined}>
                All
              </Link>
            </li>
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                <Link
                  className="m-chip"
                  href={shopHref(c.id, query)}
                  aria-current={category === c.id ? "page" : undefined}
                >
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <section className="m-section" aria-labelledby="results">
        <h2 id="results" className="m-heading-2">
          {query ? <>Results for “{query}”</> : heading}
        </h2>
        <p className="m-label" role="status">
          {products.length} {products.length === 1 ? "product" : "products"}
        </p>
        {products.length > 0 ? (
          <ProductGrid products={products} />
        ) : (
          <p className="m-lede">
            Nothing matches that search. Try another word, or{" "}
            <Link href={shopHref(category, "")}>clear the search</Link>.
          </p>
        )}
      </section>
    </>
  );
}
