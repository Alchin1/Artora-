import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { Suspense } from "react";
import { Navbar, NavbarWithPath } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MotionProvider } from "@/components/layout/MotionProvider";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Artora — Virtual Art Gallery",
    template: "%s · Artora",
  },
  description:
    "Artora is an immersive virtual art gallery. Walk through curated 3D rooms of public-domain masterpieces, meet the artists and explore exhibitions from anywhere.",
  openGraph: { type: "website", siteName: "Artora", images: [{ url: "/art/a-sunday-on-la-grande-jatte.jpg", alt: "A Sunday on La Grande Jatte by Georges Seurat" }] },
  keywords: ["virtual gallery", "3D art gallery", "public domain art", "exhibitions", "online museum"],
};

export const viewport: Viewport = {
  themeColor: "#f7f4ee",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${cormorant.variable} antialiased`}>
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
        >
          Skip to content
        </a>
        <MotionProvider>
          <Suspense fallback={<Navbar pathname="" />}>
            <NavbarWithPath />
          </Suspense>
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
        </MotionProvider>
      </body>
    </html>
  );
}
