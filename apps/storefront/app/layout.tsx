import "./globals.css";

import type { Metadata } from "next";
import { Archivo, Manrope } from "next/font/google";
import type { ReactNode } from "react";

const displayFont = Archivo({
  subsets: ["latin"],
  variable: "--font-display",
});

const bodyFont = Manrope({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "Yaansetu Storefront",
  description: "Storefront for Yaansetu",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className={`${displayFont.variable} ${bodyFont.variable}`}>{children}</body>
    </html>
  );
}
