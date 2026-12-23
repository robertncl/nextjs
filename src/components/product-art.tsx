import type { CategoryId } from "@/lib/catalog";

// Pictograms drawn on the system's icon grid: 24px, 2px stroke, square caps. A
// name always sits next to them, so they are decorative.
const CATEGORY_SHAPES: Record<CategoryId, React.ReactNode> = {
  dogs: (
    <>
      <path d="M7 7 17 17" />
      <circle cx="4.5" cy="7" r="2" />
      <circle cx="7" cy="4.5" r="2" />
      <circle cx="17" cy="19.5" r="2" />
      <circle cx="19.5" cy="17" r="2" />
    </>
  ),
  cats: (
    <>
      <circle cx="12" cy="11" r="7" />
      <path d="M6.5 7.5c4 1 8 4 9.5 9.5" />
      <path d="M9.5 4.5c2 3 5.5 5.5 9.5 6" />
      <path d="M8 18c-2 2-4 3-6 3" />
    </>
  ),
  fish: (
    <>
      <path d="M2 12c3-5 10-6 14 0-4 6-11 5-14 0z" />
      <path d="M16 12l6-4v8z" />
      <path d="M7 11h1" />
    </>
  ),
  birds: (
    <>
      <path d="M20 3C11 3 5 9 5 18" />
      <path d="M20 3c0 9-6 15-15 15" />
      <path d="M5 18l-3 3" />
      <path d="M9 14h5" />
      <path d="M12 10h5" />
    </>
  ),
};

// One per product, by slug. A product without one gets its category's pictogram.
const PRODUCT_SHAPES: Record<string, React.ReactNode> = {
  "rope-tug-toy": (
    <>
      <circle cx="6" cy="6" r="3" />
      <circle cx="18" cy="18" r="3" />
      <path d="M8.5 8.5l7 7" />
      <path d="M10 14l4-4" />
    </>
  ),
  "orthopedic-dog-bed": (
    <>
      <path d="M2 11h4v4h12v-4h4v9H2z" />
      <path d="M9 11h6" />
    </>
  ),
  "salmon-rice-kibble": (
    <>
      <path d="M6 3h12v4l1 3v11H5V10l1-3z" />
      <path d="M6 7h12" />
      <path d="M8.5 15c2-2.5 5-2.5 7 0-2 2.5-5 2.5-7 0z" />
    </>
  ),
  "reflective-leash": (
    <>
      <circle cx="7" cy="7" r="4" />
      <path d="M7 11v5a5.5 5.5 0 0 0 11 0V8" />
      <path d="M15 3v5h6V3" />
    </>
  ),
  "feather-wand": (
    <>
      <path d="M3 21 17 7" />
      <path d="M12 12c-1-6 3-9 9-9 0 6-3 10-9 9z" />
    </>
  ),
  "sisal-scratching-post": (
    <>
      <path d="M6 3h12v4H6z" />
      <path d="M9 7v14M15 7v14" />
      <path d="M9 11h6M9 15h6" />
      <path d="M4 21h16" />
    </>
  ),
  "clumping-litter": (
    <>
      <path d="M3 13h18l-2 7H5z" />
      <path d="M8 9v.01M12 9v.01M16 9v.01M10 5v.01M14 5v.01" />
    </>
  ),
  "ceramic-water-fountain": (
    <>
      <path d="M3 14h18l-2 7H5z" />
      <path d="M12 14V7" />
      <path d="M12 7c0-4-6-4-6 2M12 7c0-4 6-4 6 2" />
    </>
  ),
  "starter-aquarium": (
    <>
      <path d="M2 4h20v16H2z" />
      <path d="M2 8h20" />
      <path d="M6 14c2-2.5 5-2.5 7 0-2 2.5-5 2.5-7 0z" />
      <path d="M13 14l4-2v4z" />
    </>
  ),
  "tropical-flake-food": (
    <>
      <path d="M4 3h16v5H4z" />
      <path d="M6 8v13h12V8" />
      <path d="M10 12v.01M14 13v.01M10 17v.01M14 17v.01" />
    </>
  ),
  "sponge-filter": (
    <>
      <path d="M5 10h14v11H5z" />
      <path d="M12 10V3h6" />
      <path d="M9 14v.01M12 17v.01M15 14v.01" />
    </>
  ),
  "seed-mix": (
    <>
      <path d="M8 3h8l-2 4c4 2 6 5 6 9 0 3-2 5-5 5H9c-3 0-5-2-5-5 0-4 2-7 6-9z" />
      <path d="M10 7h4" />
      <path d="M9 15v.01M12 12v.01M15 15v.01M12 17v.01" />
    </>
  ),
  "wood-perch-set": (
    <>
      <path d="M4 2v20" />
      <path d="M4 4h16" />
      <path d="M4 8h14v3H4z" />
      <path d="M4 15h16v5H4z" />
    </>
  ),
  "mirror-bell-toy": (
    <>
      <path d="M12 2v2" />
      <circle cx="12" cy="8" r="4" />
      <path d="M12 12v2" />
      <path d="M7 20c2-1 2-6 5-6s3 5 5 6z" />
    </>
  ),
};

export function ProductArt({
  category,
  slug,
  className,
}: {
  category: CategoryId;
  slug?: string;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      {(slug && PRODUCT_SHAPES[slug]) || CATEGORY_SHAPES[category]}
    </svg>
  );
}
