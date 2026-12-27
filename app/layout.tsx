import type { Metadata, Viewport } from "next";
import { Anybody, Sofia_Sans } from "next/font/google";
import "./globals.css";

const display = Anybody({
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
  variable: "--font-display",
});

const text = Sofia_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-text",
});

export const metadata: Metadata = {
  title: "Pickle Hustlers",
  description: "Tournament standings and playoffs.",
};

export const viewport: Viewport = {
  themeColor: "#dce8df",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
