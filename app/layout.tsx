import "./globals.css";
import PosApp from "./PosApp";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Spill The Tea POS",
  description: "Spill The Tea staff point of sale",
  manifest: "/manifest.webmanifest",
  icons: { apple: "/stt-180.png", icon: "/stt-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#500c29",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body><PosApp />{children}</body>
    </html>
  );
}