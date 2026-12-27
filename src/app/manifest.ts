import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mini Smart CapBank — Monitoring & Kontrol IoT",
    short_name: "CapBank IoT",
    description:
      "Dashboard monitoring faktor daya dan kontrol relay SSR secara real-time untuk Mini Smart Capacitor Bank berbasis ESP32 dan Firebase Realtime Database.",
    start_url: "/",
    display: "standalone",
    background_color: "#F1F5F9",
    theme_color: "#2563EB",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
