import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cafe Pager",
    short_name: "Cafe Pager",
    description:
      "Digital QR-based customer order tracker and ready notifications for specialty coffee shops.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF7F2",
    theme_color: "#221B17",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
