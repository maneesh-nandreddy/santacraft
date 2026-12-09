import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SantaCraft",
    short_name: "SantaCraft",
    description: "Personalised gift business: orders, stock and profit.",
    start_url: "/admin",
    scope: "/",
    display: "standalone",
    background_color: "#fbf7ef",
    theme_color: "#b3261e",
    shortcuts: [
      { name: "New idea", short_name: "Idea", url: "/admin/ideas" },
      { name: "Orders", short_name: "Orders", url: "/admin/orders" },
    ],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
