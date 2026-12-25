import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SiteTabbar } from "@/components/site-tabbar";
import "./globals.css";

// Inter is a variable font, so no weights are listed: 400–700 all load.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Only for codes on the checkout and order pages, so other pages don't preload it.
const jetbrainsMono = JetBrains_Mono({
  preload: false,
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

// The ACME design system is light theme only. "cover" lets its bars pad
// themselves around a phone's notch and home indicator.
export const viewport: Viewport = {
  colorScheme: "light",
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: { default: "Pet Store", template: "%s · Pet Store" },
  description: "An example pet supplies store built with Next.js and the ACME design system",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body>
        <a className="acme-btn acme-btn--secondary s-skip" href="#content">
          Skip to content
        </a>
        <div className="s-page">
          <SiteHeader />
          <main className="s-main s-bar" id="content" tabIndex={-1}>
            {children}
          </main>
          <SiteFooter />
          <SiteTabbar />
        </div>
      </body>
    </html>
  );
}
