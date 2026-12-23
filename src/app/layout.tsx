import type { Metadata, Viewport } from "next";
import "@fontsource/shrikhand";
import "@fontsource-variable/albert-sans";
import "./globals.css";
import { nomeFesta } from "@/lib/festa";

export const metadata: Metadata = {
  title: nomeFesta,
  description: "Envie suas fotos e veja as de todo mundo.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#d42f46" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="antialiased">{children}</body>
    </html>
  );
}
