import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/components/providers/AppProvider";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: {
    default: "SineKeşif — Film Tavsiyeleri, Fragmanlar ve IMDb Sıralamaları",
    template: "%s | SineKeşif",
  },
  description:
    "IMDb puanına göre film sıralayın, fragman izleyin, spoiler korumalı topluluk yorumlarını okuyun ve ruh halinize göre akıllı film tavsiyeleri keşfedin.",
  openGraph: {
    title: "SineKeşif — Film Tavsiyeleri ve Keşif Platformu",
    description:
      "Fragmanlar, IMDb sıralamaları, spoiler korumalı yorumlar ve kişiselleştirilmiş film tavsiyeleri.",
    locale: "tr_TR",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className="dark">
      <body className="min-h-screen flex flex-col font-sans">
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
