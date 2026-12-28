import type { Metadata } from "next";
import "../globals.css";

// The moderation page has its own bare root layout: no marketing header or footer, never indexed.
export const metadata: Metadata = {
  title: "Moderation · Squad Six",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-background text-foreground">{children}</body>
    </html>
  );
}
