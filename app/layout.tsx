import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

// The same typeface as the arena, which carries only the letters it needs.
const text = Poppins({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "700"],
  display: "swap",
  variable: "--font-text",
});

export const metadata: Metadata = {
  title: "Pickle Hustlers",
  description: "Tournament standings and playoffs.",
};

export const viewport: Viewport = {
  themeColor: "#8a000c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${text.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
