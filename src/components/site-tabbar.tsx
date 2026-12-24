import { CartTab } from "@/components/cart-link";
import { NavLink } from "@/components/nav-link";

function TabIcon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

// The header's destinations at the bottom edge on phones. The design system
// shows this below 640px and the header's links from there up, never both.
export function SiteTabbar() {
  return (
    <nav className="acme-tabbar" aria-label="Primary">
      <NavLink href="/" className="acme-tabbar__item">
        <TabIcon>
          <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />
        </TabIcon>
        <span>Home</span>
      </NavLink>
      <NavLink href="/shop" className="acme-tabbar__item">
        <TabIcon>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </TabIcon>
        <span>Shop</span>
      </NavLink>
      <CartTab
        icon={
          <TabIcon>
            <path d="M2 3h3l2.6 12.4a1 1 0 0 0 1 .8h9.6a1 1 0 0 0 1-.8L21 7H6" />
            <circle cx="9" cy="21" r="1" />
            <circle cx="18" cy="21" r="1" />
          </TabIcon>
        }
      />
    </nav>
  );
}
