import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", start_url: "/", scope: "/", lang: "pt-BR",
    name: "Rotina Divertida", short_name: "Rotina",
    description: "Missões diárias e metas da semana com seu personagem favorito.",
    display: "standalone", theme_color: "#f4f1ff", background_color: "#f4f1ff",
    icons: [
      { src: "/rotina-192.png", sizes: "192x192", type: "image/png" },
      { src: "/rotina-512.png", sizes: "512x512", type: "image/png" },
      { src: "/rotina-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
