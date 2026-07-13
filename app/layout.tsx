import type { Metadata, Viewport } from "next";
import { Fredoka, Inter } from "next/font/google";

import { AppProviders } from "@/app/providers";
import "@/app/globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const brandFont = Fredoka({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-brand",
});

export const metadata: Metadata = {
  title: {
    default: "Amothi",
    template: "%s | Amothi",
  },
  description: "Gestión simple y profesional para Amothi.",
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.png",
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Amothi",
  },
};

export const viewport: Viewport = {
  themeColor: "#62BBAE",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-AR">
      <body className={`${inter.variable} ${brandFont.variable} antialiased`}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
