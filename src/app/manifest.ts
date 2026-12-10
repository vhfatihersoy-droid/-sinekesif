import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FilmRehberi — Film ve Dizi Önerileri, Fragmanlar ve IMDb Sıralamaları",
    short_name: "FilmRehberi",
    description:
      "25.000+ film ve 1.200+ dizi arşivi, fragmanlar, spoiler korumalı Türkçe yorumlar ve akıllı izleme tavsiyeleri.",
    start_url: "/",
    display: "standalone",
    background_color: "#09090B",
    theme_color: "#09090B",
    lang: "tr",
    categories: ["entertainment", "movies"],
    icons: [
      {
        src: "/icon",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
    shortcuts: [
      {
        name: "Diziler & Mini Diziler",
        short_name: "Diziler",
        url: "/diziler",
      },
      {
        name: "Bugün Ne İzlesem?",
        short_name: "Ne İzlesem",
        url: "/ne-izlesem",
      },
      {
        name: "Yıllara Göre Filmler",
        short_name: "Yıllar",
        url: "/yillar",
      },
      {
        name: "Editör Koleksiyonları",
        short_name: "Koleksiyonlar",
        url: "/koleksiyonlar",
      },
      {
        name: "Listelerim",
        short_name: "Listeler",
        url: "/listelerim",
      },
    ],
  };
}
