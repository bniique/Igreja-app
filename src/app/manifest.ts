import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/app",
    name: "AD Belém Jardim Monte Alegre - Setor 06",
    short_name: "AD Belém JMA",
    description: "Mural, recepção, mídia, louvores e projeção da igreja.",
    lang: "pt-BR",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ececed",
    theme_color: "#004aad",
    categories: ["lifestyle", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Recepção de Visitantes", url: "/app/recepcao" },
      { name: "Mural", url: "/app/mural" },
    ],
  };
}
