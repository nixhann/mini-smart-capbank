import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mini Smart CapBank — Monitoring & Kontrol IoT",
  description:
    "Dashboard monitoring faktor daya dan kontrol relay SSR secara real-time untuk Mini Smart Capacitor Bank berbasis ESP32 dan Firebase Realtime Database.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "CapBank IoT",
  },
};

export const viewport: Viewport = {
  themeColor: "#27496D",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-[#AEBAC8] font-sans text-[#0F172A] selection:bg-[#27496D]/25 selection:text-[#0F172A]">
        {children}
      </body>
    </html>
  );
}
