// app/layout.tsx
import type { Metadata } from "next";
import Template from "./template";
import "./globals.css";

export const metadata: Metadata = {
  title: "Planning Pal | Your schedule planning pal",
  description: "Stay organized and take control of your time with Planning Pal your smart calendar companion",
  openGraph: {
    title: "Planning Pal | Your schedule planning pal",
    description: "Stay organized and take control of your time with Planning Pal your smart calendar companion",
    url: "https://planning.keithrm.com/",
    siteName: "Planning Pal",
    images: [
      {
        url: "https://planning.keithrm.com/assets/logo.svg",
        width: 1200,
        height: 630,
        alt: "Planning Pal logo banner",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Planning Pal | Your schedule planning pal",
    description: "Stay organized and take control of your time with Planning Pal your smart calendar companion",
    images: ["https://planning.keithrm.com/assets/logo.svg"],
  },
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