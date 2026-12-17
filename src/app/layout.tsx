import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bacana — Shared Group & Personal Calendar",
  description:
    "Aplikasi kalender bersama untuk individu dan multi-grup dengan kontrol privasi, polling jadwal, dan dual-layer chat.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
