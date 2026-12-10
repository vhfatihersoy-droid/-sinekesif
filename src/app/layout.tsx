import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/providers/AppProvider";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { BackToTop } from "@/components/layout/BackToTop";
import { buildWebsiteJsonLd, getSiteUrl, serializeJsonLd } from "@/lib/seo";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  themeColor: "#09090B",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "FilmRehberi",
  },
  title: {
    default: "FilmRehberi — Film ve Dizi Önerileri, Fragmanlar ve IMDb Sıralamaları",
    template: "%s | FilmRehberi",
  },
  description:
    "IMDb puanına göre film ve dizileri sıralayın, fragman izleyin, spoiler korumalı Türkçe yorumları okuyun ve ruh halinize göre akıllı öneriler keşfedin.",
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    title: "FilmRehberi — Film & Dizi Keşif Platformu",
    description:
      "Film ve dizi arşivi, fragmanlar, IMDb sıralamaları, spoiler korumalı Türkçe yorumlar ve kişiselleştirilmiş izleme önerileri.",
    locale: "tr_TR",
    type: "website",
    url: siteUrl,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const websiteJsonLd = buildWebsiteJsonLd();
  return (
    <html
      lang="tr"
      className={`dark ${inter.variable} ${plusJakarta.variable}`}
    >
      <body className="min-h-screen flex flex-col font-sans cinema-grain">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(websiteJsonLd) }}
        />
        <AppProvider>
          <Navbar />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
            {children}
          </main>
          <Footer />
          <MobileBottomNav />
          <BackToTop />
        </AppProvider>
      </body>
    </html>
  );
}
