import type { MetadataRoute } from "next";

/** Lets browsers install Watchlane to the home screen with the brand icons. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Watchlane",
    short_name: "Watchlane",
    description: "Email SLA monitoring",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#1E334B",
    theme_color: "#1E334B",
    icons: [
      { src: "/favicon/favicon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/favicon/favicon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/favicon/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
