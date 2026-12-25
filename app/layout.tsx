import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "samson.gg | Knowledge Constellation",
  description:
    "An anonymous constellation of a personal knowledge base: nodes, edges, and islands under a winter sky. Every node stays opaque.",
  openGraph: {
    title: "samson.gg | Knowledge Constellation",
    description:
      "An anonymous constellation of a personal knowledge base, seen under a winter night sky.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#05070f",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
