import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

// Archivo is a variable font, so no weights are listed: 400–800 all load.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
});

// Only for codes on the checkout and order pages, so other pages don't preload it.
const jetbrainsMono = JetBrains_Mono({
  preload: false,
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

// The Modernist design system is light theme only.
export const viewport: Viewport = {
  colorScheme: "light",
};

export const metadata: Metadata = {
  title: { default: "Pet Store", template: "%s · Pet Store" },
  description: "An example pet supplies store built with Next.js and the Modernist design system",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${archivo.variable} ${jetbrainsMono.variable}`}>
      <body>
        <a className="m-btn m-skip m-visually-hidden" href="#content">
          Skip to content
        </a>
        <div className="m-page">
          <SiteHeader />
          <main className="m-container m-main" id="content" tabIndex={-1}>
            {children}
          </main>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
