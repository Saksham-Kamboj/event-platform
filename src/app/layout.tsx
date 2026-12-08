import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Gatherly — Event management made simple",
  description:
    "Create events, publish beautiful pages and manage registrations.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
