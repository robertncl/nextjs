import type { CategoryId } from "@/lib/catalog";

// One pictogram per category, drawn on the system's icon grid: 24px, 2px stroke,
// square caps. The product name always sits next to it, so it is decorative.
const SHAPES: Record<CategoryId, React.ReactNode> = {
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

export function ProductArt({ category, className }: { category: CategoryId; className?: string }) {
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
      {SHAPES[category]}
    </svg>
  );
}
