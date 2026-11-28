import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Artéria — a cultura que corre pela cidade",
    short_name: "Artéria",
    description: "Agenda cultural da cidade: shows, teatro, exposições, saraus e festas.",
    start_url: "/",
    display: "standalone",
    background_color: "#F4EEE3",
    theme_color: "#F4EEE3",
    lang: "pt-BR",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
