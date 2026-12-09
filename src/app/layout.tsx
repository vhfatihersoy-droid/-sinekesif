import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/components/providers/AppProvider";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { buildWebsiteJsonLd, getSiteUrl, serializeJsonLd } from "@/lib/seo";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "SineKeşif — Film Tavsiyeleri, Fragmanlar ve IMDb Sıralamaları",
    template: "%s | SineKeşif",
  },
  description:
    "IMDb puanına göre film sıralayın, fragman izleyin, spoiler korumalı topluluk yorumlarını okuyun ve ruh halinize göre akıllı film tavsiyeleri keşfedin.",
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    title: "SineKeşif — Film Tavsiyeleri ve Keşif Platformu",
    description:
      "Fragmanlar, IMDb sıralamaları, spoiler korumalı yorumlar ve kişiselleştirilmiş film tavsiyeleri.",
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
    <html lang="tr" className="dark">
      <body className="min-h-screen flex flex-col font-sans">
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
        </AppProvider>
      </body>
    </html>
  );
}
