import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mini Smart CapBank — Monitoring & Kontrol IoT",
    short_name: "CapBank IoT",
    description:
      "Dashboard monitoring faktor daya dan kontrol relay SSR secara real-time untuk Mini Smart Capacitor Bank berbasis ESP32 dan Firebase Realtime Database.",
    start_url: "/",
    display: "standalone",
    background_color: "#CBD5E1",
    theme_color: "#1D4ED8",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
