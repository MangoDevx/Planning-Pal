// app/layout.tsx
import type { Metadata } from "next";
import Template from "./template";
import "./globals.css";

export const metadata: Metadata = {
  title: "Planning Pal",
  description: "Your schedule planning pal!",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="antialiased min-h-screen relative bg-background">
        {children}
      </body>
    </html>
  );
}